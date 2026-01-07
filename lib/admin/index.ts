import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../auth';

// ============================================
// TYPES
// ============================================

export type AdminRole = 'super_admin' | 'admin' | 'support';

export interface AdminUser {
    id: string;
    user_id: string;
    role: AdminRole;
    permissions: Record<string, boolean>;
    created_at: string;
    user?: {
        email: string;
        user_metadata?: {
            name?: string;
        };
    };
}

export interface SubscriptionPlan {
    id: string;
    name: string;
    display_name: string;
    price_monthly: number;
    price_yearly: number;
    max_vehicles: number;
    max_drivers: number;
    max_users: number;
    features: string[];
    active: boolean;
    sort_order: number;
    created_at: string;
}

export interface Subscription {
    id: string;
    organization_id: string;
    plan_id: string;
    status: 'active' | 'past_due' | 'canceled' | 'trial';
    billing_cycle: 'monthly' | 'yearly';
    current_period_start: string;
    current_period_end: string;
    trial_ends_at?: string;
    canceled_at?: string;
    created_at: string;
    plan?: SubscriptionPlan;
    organization?: {
        id: string;
        name: string;
        email?: string;
        status: string;
    };
}

export interface Payment {
    id: string;
    organization_id: string;
    subscription_id?: string;
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    payment_method?: 'mpesa' | 'bank_transfer' | 'card';
    payment_reference?: string;
    phone_number?: string;
    notes?: string;
    paid_at?: string;
    created_by?: string;
    created_at: string;
    organization?: {
        name: string;
    };
}

export interface SystemLog {
    id: string;
    admin_user_id?: string;
    user_id?: string;
    action: string;
    entity_type: string;
    entity_id?: string;
    details?: Record<string, any>;
    ip_address?: string;
    created_at: string;
    admin_user?: AdminUser;
}

export interface OrganizationWithDetails {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    status: string;
    notes?: string;
    created_at: string;
    subscription?: Subscription;
    members_count?: number;
    vehicles_count?: number;
    drivers_count?: number;
}

// ============================================
// ADMIN AUTH HOOK
// ============================================

export function useAdmin() {
    const { user, session } = useAuth();
    const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    const checkAdminStatus = useCallback(async () => {
        if (!user) {
            console.log('[useAdmin] No user, skipping admin check');
            setAdminUser(null);
            setIsAdmin(false);
            setIsSuperAdmin(false);
            setLoading(false);
            return;
        }

        console.log('[useAdmin] Checking admin status for user:', user.id, user.email);

        try {
            const { data, error } = await supabase
                .from('admin_users')
                .select('*')
                .eq('user_id', user.id)
                .single();

            console.log('[useAdmin] Query result:', { data, error: error?.message });

            if (error || !data) {
                console.log('[useAdmin] Not an admin');
                setAdminUser(null);
                setIsAdmin(false);
                setIsSuperAdmin(false);
            } else {
                console.log('[useAdmin] IS ADMIN! Role:', data.role);
                setAdminUser(data);
                setIsAdmin(true);
                setIsSuperAdmin(data.role === 'super_admin');
            }
        } catch (err: any) {
            console.error('[useAdmin] Error checking admin status:', err);
            setAdminUser(null);
            setIsAdmin(false);
            setIsSuperAdmin(false);
        }

        setLoading(false);
    }, [user]);

    useEffect(() => {
        checkAdminStatus();
    }, [checkAdminStatus]);

    // Log admin action
    const logAction = async (
        action: string,
        entityType: string,
        entityId?: string,
        details?: Record<string, any>
    ) => {
        if (!adminUser) return;

        try {
            await supabase.from('system_logs').insert({
                admin_user_id: adminUser.id,
                user_id: user?.id,
                action,
                entity_type: entityType,
                entity_id: entityId,
                details,
            });
        } catch (err) {
            console.error('[useAdmin] Error logging action:', err);
        }
    };

    // Check specific permission
    const hasPermission = (permission: string): boolean => {
        if (!adminUser) return false;
        if (isSuperAdmin) return true;
        return adminUser.permissions?.[permission] === true;
    };

    return {
        adminUser,
        isAdmin,
        isSuperAdmin,
        loading,
        logAction,
        hasPermission,
        checkAdminStatus,
    };
}

// ============================================
// ORGANIZATIONS MANAGEMENT HOOK
// ============================================

export function useAdminOrganizations() {
    const { isAdmin, logAction } = useAdmin();
    const [organizations, setOrganizations] = useState<OrganizationWithDetails[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchOrganizations = useCallback(async () => {
        if (!isAdmin) return;

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('organizations')
                .select(`
                    *,
                    subscription:subscriptions(*, plan:subscription_plans(*))
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Get counts for each organization
            const orgsWithCounts = await Promise.all(
                (data || []).map(async (org) => {
                    const [membersRes, vehiclesRes, driversRes] = await Promise.all([
                        supabase.from('organization_members').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
                        supabase.from('vehicles').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
                        supabase.from('drivers').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
                    ]);

                    return {
                        ...org,
                        members_count: membersRes.count || 0,
                        vehicles_count: vehiclesRes.count || 0,
                        drivers_count: driversRes.count || 0,
                    };
                })
            );

            setOrganizations(orgsWithCounts);
        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    }, [isAdmin]);

    useEffect(() => {
        if (isAdmin) {
            fetchOrganizations();
        }
    }, [isAdmin, fetchOrganizations]);

    const updateOrganization = async (id: string, updates: Partial<OrganizationWithDetails>) => {
        const { data, error } = await supabase
            .from('organizations')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (!error && data) {
            setOrganizations(prev => prev.map(o => o.id === id ? { ...o, ...data } : o));
            await logAction('update', 'organization', id, updates);
        }

        return { data, error };
    };

    const suspendOrganization = async (id: string, reason?: string) => {
        const result = await updateOrganization(id, { status: 'suspended', notes: reason });
        if (!result.error) {
            await logAction('suspend', 'organization', id, { reason });
        }
        return result;
    };

    const activateOrganization = async (id: string) => {
        const result = await updateOrganization(id, { status: 'active' });
        if (!result.error) {
            await logAction('activate', 'organization', id);
        }
        return result;
    };

    return {
        organizations,
        loading,
        error,
        fetchOrganizations,
        updateOrganization,
        suspendOrganization,
        activateOrganization,
    };
}

// ============================================
// SUBSCRIPTION PLANS HOOK
// ============================================

export function useAdminPlans() {
    const { isAdmin, logAction } = useAdmin();
    const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchPlans = useCallback(async () => {
        const { data, error } = await supabase
            .from('subscription_plans')
            .select('*')
            .order('sort_order', { ascending: true });

        if (!error && data) {
            setPlans(data);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchPlans();
    }, [fetchPlans]);

    const createPlan = async (plan: Omit<SubscriptionPlan, 'id' | 'created_at'>) => {
        const { data, error } = await supabase
            .from('subscription_plans')
            .insert(plan)
            .select()
            .single();

        if (!error && data) {
            setPlans(prev => [...prev, data]);
            await logAction('create', 'subscription_plan', data.id, plan);
        }

        return { data, error };
    };

    const updatePlan = async (id: string, updates: Partial<SubscriptionPlan>) => {
        const { data, error } = await supabase
            .from('subscription_plans')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (!error && data) {
            setPlans(prev => prev.map(p => p.id === id ? data : p));
            await logAction('update', 'subscription_plan', id, updates);
        }

        return { data, error };
    };

    const deletePlan = async (id: string) => {
        const { error } = await supabase
            .from('subscription_plans')
            .delete()
            .eq('id', id);

        if (!error) {
            setPlans(prev => prev.filter(p => p.id !== id));
            await logAction('delete', 'subscription_plan', id);
        }

        return { error };
    };

    return {
        plans,
        loading,
        fetchPlans,
        createPlan,
        updatePlan,
        deletePlan,
    };
}

// ============================================
// PAYMENTS HOOK
// ============================================

export function useAdminPayments() {
    const { isAdmin, logAction } = useAdmin();
    const [payments, setPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchPayments = useCallback(async (limit = 100) => {
        if (!isAdmin) return;

        setLoading(true);
        const { data, error } = await supabase
            .from('payments')
            .select(`
                *,
                organization:organizations(name)
            `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (!error && data) {
            setPayments(data);
        }
        setLoading(false);
    }, [isAdmin]);

    useEffect(() => {
        if (isAdmin) {
            fetchPayments();
        }
    }, [isAdmin, fetchPayments]);

    const recordPayment = async (payment: {
        organization_id: string;
        subscription_id?: string;
        amount: number;
        payment_method: 'mpesa' | 'bank_transfer' | 'card';
        payment_reference?: string;
        phone_number?: string;
        notes?: string;
    }) => {
        const { data, error } = await supabase
            .from('payments')
            .insert({
                ...payment,
                status: 'completed',
                paid_at: new Date().toISOString(),
            })
            .select(`*, organization:organizations(name)`)
            .single();

        if (!error && data) {
            setPayments(prev => [data, ...prev]);
            await logAction('create', 'payment', data.id, payment);
        }

        return { data, error };
    };

    const updatePaymentStatus = async (id: string, status: Payment['status']) => {
        const updates: Partial<Payment> = { status };
        if (status === 'completed') {
            updates.paid_at = new Date().toISOString();
        }

        const { data, error } = await supabase
            .from('payments')
            .update(updates)
            .eq('id', id)
            .select(`*, organization:organizations(name)`)
            .single();

        if (!error && data) {
            setPayments(prev => prev.map(p => p.id === id ? data : p));
            await logAction('update', 'payment', id, { status });
        }

        return { data, error };
    };

    return {
        payments,
        loading,
        fetchPayments,
        recordPayment,
        updatePaymentStatus,
    };
}

// ============================================
// SYSTEM LOGS HOOK
// ============================================

export function useAdminLogs() {
    const { isAdmin } = useAdmin();
    const [logs, setLogs] = useState<SystemLog[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchLogs = useCallback(async (limit = 200) => {
        if (!isAdmin) return;

        setLoading(true);
        const { data, error } = await supabase
            .from('system_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (!error && data) {
            setLogs(data);
        }
        setLoading(false);
    }, [isAdmin]);

    useEffect(() => {
        if (isAdmin) {
            fetchLogs();
        }
    }, [isAdmin, fetchLogs]);

    return {
        logs,
        loading,
        fetchLogs,
    };
}

// ============================================
// ALL USERS HOOK
// ============================================

export function useAdminUsers() {
    const { isAdmin, logAction } = useAdmin();
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchUsers = useCallback(async () => {
        if (!isAdmin) return;

        setLoading(true);
        const { data, error } = await supabase
            .from('organization_members')
            .select(`
                *,
                organization:organizations(id, name, status)
            `)
            .order('created_at', { ascending: false });

        if (!error && data) {
            setUsers(data);
        }
        setLoading(false);
    }, [isAdmin]);

    useEffect(() => {
        if (isAdmin) {
            fetchUsers();
        }
    }, [isAdmin, fetchUsers]);

    return {
        users,
        loading,
        fetchUsers,
    };
}
