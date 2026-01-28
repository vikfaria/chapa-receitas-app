import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';
import { useSubscription, PLANS } from './subscription';

interface UsageStats {
    vehicles: { current: number; limit: number; percentage: number };
    drivers: { current: number; limit: number; percentage: number };
    users: { current: number; limit: number; percentage: number };
}

interface LimitCheckResult {
    allowed: boolean;
    current: number;
    limit: number;
    upgradeMessage?: string;
}

export function usePlanLimits() {
    const { organizationId } = useOrganization();
    const { getCurrentPlan, getPlanLimits, isBlocked } = useSubscription();
    const [usage, setUsage] = useState<UsageStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!organizationId) return;
        fetchUsage();
    }, [organizationId]);

    const fetchUsage = async () => {
        if (!organizationId) return;

        setLoading(true);

        // Count vehicles
        const { count: vehicleCount } = await supabase
            .from('vehicles')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', organizationId);

        // Count drivers
        const { count: driverCount } = await supabase
            .from('drivers')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', organizationId);

        // Count users (organization members)
        const { count: userCount } = await supabase
            .from('organization_members')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', organizationId);

        const limits = getPlanLimits();

        const calcPercentage = (current: number, limit: number) => {
            if (limit === -1) return 0; // Unlimited
            if (limit === 0) return 100;
            return Math.round((current / limit) * 100);
        };

        setUsage({
            vehicles: {
                current: vehicleCount || 0,
                limit: limits.vehicles,
                percentage: calcPercentage(vehicleCount || 0, limits.vehicles),
            },
            drivers: {
                current: driverCount || 0,
                limit: limits.drivers,
                percentage: calcPercentage(driverCount || 0, limits.drivers),
            },
            users: {
                current: userCount || 0,
                limit: limits.users,
                percentage: calcPercentage(userCount || 0, limits.users),
            },
        });

        setLoading(false);
    };

    const canAddVehicle = (): LimitCheckResult => {
        const limits = getPlanLimits();
        const current = usage?.vehicles.current || 0;

        if (limits.vehicles === -1) {
            return { allowed: true, current, limit: -1 };
        }

        const allowed = current < limits.vehicles;
        return {
            allowed,
            current,
            limit: limits.vehicles,
            upgradeMessage: allowed ? undefined : `Limite de ${limits.vehicles} viatura(s) atingido. Faça upgrade para adicionar mais.`,
        };
    };

    const canAddDriver = (): LimitCheckResult => {
        const limits = getPlanLimits();
        const current = usage?.drivers.current || 0;

        if (limits.drivers === -1) {
            return { allowed: true, current, limit: -1 };
        }

        const allowed = current < limits.drivers;
        return {
            allowed,
            current,
            limit: limits.drivers,
            upgradeMessage: allowed ? undefined : `Limite de ${limits.drivers} motorista(s) atingido. Faça upgrade para adicionar mais.`,
        };
    };

    const canAddUser = (): LimitCheckResult => {
        const limits = getPlanLimits();
        const current = usage?.users.current || 0;

        if (limits.users === -1) {
            return { allowed: true, current, limit: -1 };
        }

        const allowed = current < limits.users;
        return {
            allowed,
            current,
            limit: limits.users,
            upgradeMessage: allowed ? undefined : `Limite de ${limits.users} utilizador(es) atingido. Faça upgrade para adicionar mais.`,
        };
    };

    const shouldShowUpgradePrompt = (): boolean => {
        if (!usage) return false;
        // Show upgrade prompt if any resource is at 80%+ usage
        return (
            usage.vehicles.percentage >= 80 ||
            usage.drivers.percentage >= 80 ||
            usage.users.percentage >= 80
        );
    };

    const getNextPlan = (): string | null => {
        const currentPlan = getCurrentPlan();
        const currentIndex = PLANS.findIndex(p => p.id === currentPlan.id);
        if (currentIndex < PLANS.length - 1) {
            return PLANS[currentIndex + 1].name;
        }
        return null;
    };

    return {
        usage,
        loading,
        fetchUsage,
        canAddVehicle,
        canAddDriver,
        canAddUser,
        shouldShowUpgradePrompt,
        getNextPlan,
        isBlocked,
    };
}
