/**
 * Organization Members Hook
 * Manage team members, invites, and roles
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';
import { useAuth } from './auth';

export type MemberRole = 'admin' | 'member';
export type MemberStatus = 'pending' | 'active' | 'removed';

export interface OrganizationMember {
    id: string;
    organization_id: string;
    user_id: string | null;
    role: MemberRole;
    status: MemberStatus;
    invited_email: string | null;
    invited_by: string | null;
    invited_at: string;
    created_at: string;
    // Joined data
    user_email?: string;
    user_name?: string;
    inviter_name?: string;
}

export function useMembers() {
    const { organizationId } = useOrganization();
    const { user } = useAuth();
    const [members, setMembers] = useState<OrganizationMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUserRole, setCurrentUserRole] = useState<MemberRole>('member');

    const fetchMembers = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('organization_members')
                .select(`
                    *,
                    user:auth.users(email, raw_user_meta_data)
                `)
                .eq('organization_id', organizationId)
                .neq('status', 'removed')
                .order('created_at', { ascending: true });

            if (error) {
                console.error('[members] Fetch error:', error);
                // Fallback without join
                const { data: fallbackData } = await supabase
                    .from('organization_members')
                    .select('*')
                    .eq('organization_id', organizationId)
                    .neq('status', 'removed')
                    .order('created_at', { ascending: true });

                if (fallbackData) {
                    setMembers(fallbackData);
                    // Find current user's role
                    const currentMember = fallbackData.find(m => m.user_id === user?.id);
                    setCurrentUserRole(currentMember?.role || 'member');
                }
            } else if (data) {
                const enriched = data.map((m: any) => ({
                    ...m,
                    user_email: m.user?.email || m.invited_email,
                    user_name: m.user?.raw_user_meta_data?.name || m.invited_email?.split('@')[0],
                }));
                setMembers(enriched);

                // Find current user's role
                const currentMember = enriched.find(m => m.user_id === user?.id);
                setCurrentUserRole(currentMember?.role || 'member');
            }
        } catch (err) {
            console.error('[members] Error:', err);
        }
        setLoading(false);
    }, [organizationId, user?.id]);

    useEffect(() => {
        fetchMembers();
    }, [fetchMembers]);

    /**
     * Invite a new member by email
     */
    const inviteMember = async (email: string, role: MemberRole = 'member'): Promise<{ error?: string }> => {
        if (!organizationId || !user) return { error: 'Não autenticado' };

        if (currentUserRole !== 'admin') {
            return { error: 'Apenas administradores podem convidar membros' };
        }

        // Check if already invited/member
        const existing = members.find(m =>
            m.invited_email?.toLowerCase() === email.toLowerCase() ||
            m.user_email?.toLowerCase() === email.toLowerCase()
        );
        if (existing) {
            return { error: 'Este email já foi convidado' };
        }

        try {
            const { error } = await supabase
                .from('organization_members')
                .insert({
                    organization_id: organizationId,
                    invited_email: email.toLowerCase(),
                    role,
                    status: 'pending',
                    invited_by: user.id,
                    invited_at: new Date().toISOString(),
                });

            if (error) {
                console.error('[members] Invite error:', error);
                return { error: 'Erro ao convidar membro' };
            }

            await fetchMembers();
            return {};
        } catch (err: any) {
            return { error: err.message };
        }
    };

    /**
     * Remove a member from the organization
     */
    const removeMember = async (memberId: string): Promise<{ error?: string }> => {
        if (!organizationId) return { error: 'Organização não encontrada' };

        if (currentUserRole !== 'admin') {
            return { error: 'Apenas administradores podem remover membros' };
        }

        // Prevent removing self
        const member = members.find(m => m.id === memberId);
        if (member?.user_id === user?.id) {
            return { error: 'Não pode remover-se a si mesmo' };
        }

        try {
            const { error } = await supabase
                .from('organization_members')
                .update({ status: 'removed' })
                .eq('id', memberId);

            if (error) {
                return { error: 'Erro ao remover membro' };
            }

            await fetchMembers();
            return {};
        } catch (err: any) {
            return { error: err.message };
        }
    };

    /**
     * Update a member's role
     */
    const updateRole = async (memberId: string, newRole: MemberRole): Promise<{ error?: string }> => {
        if (!organizationId) return { error: 'Organização não encontrada' };

        if (currentUserRole !== 'admin') {
            return { error: 'Apenas administradores podem alterar funções' };
        }

        // Prevent demoting self
        const member = members.find(m => m.id === memberId);
        if (member?.user_id === user?.id && newRole !== 'admin') {
            return { error: 'Não pode remover a si mesmo como admin' };
        }

        try {
            const { error } = await supabase
                .from('organization_members')
                .update({ role: newRole })
                .eq('id', memberId);

            if (error) {
                return { error: 'Erro ao alterar função' };
            }

            await fetchMembers();
            return {};
        } catch (err: any) {
            return { error: err.message };
        }
    };

    /**
     * Check if current user is admin
     */
    const isAdmin = () => currentUserRole === 'admin';

    /**
     * Get member counts
     */
    const getMemberStats = () => ({
        total: members.length,
        active: members.filter(m => m.status === 'active').length,
        pending: members.filter(m => m.status === 'pending').length,
        admins: members.filter(m => m.role === 'admin').length,
    });

    return {
        members,
        loading,
        currentUserRole,
        isAdmin,
        getMemberStats,
        inviteMember,
        removeMember,
        updateRole,
        refresh: fetchMembers,
    };
}
