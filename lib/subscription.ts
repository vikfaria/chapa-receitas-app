import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';

interface Subscription {
    id: string;
    organization_id: string;
    plan: 'free' | 'starter' | 'pro' | 'enterprise';
    status: 'trial' | 'active' | 'cancelled' | 'expired';
    trial_ends_at?: string;
    current_period_start: string;
    current_period_end: string;
    amount: number;
    created_at: string;
}

interface Payment {
    id: string;
    subscription_id: string;
    amount: number;
    status: 'pending' | 'completed' | 'failed';
    payment_method: string;
    payment_date: string;
    reference?: string;
}

interface Plan {
    id: 'free' | 'starter' | 'pro' | 'enterprise';
    name: string;
    price: number;
    period: string;
    features: string[];
    vehicleLimit: number;
    recommended?: boolean;
}

export const PLANS: Plan[] = [
    {
        id: 'free',
        name: 'Grátis',
        price: 0,
        period: 'para sempre',
        vehicleLimit: 1,
        features: [
            '1 viatura',
            '1 motorista',
            'Histórico 30 dias',
            'Suporte por email',
        ],
    },
    {
        id: 'starter',
        name: 'Starter',
        price: 500,
        period: '/mês',
        vehicleLimit: 3,
        recommended: true,
        features: [
            'Até 3 viaturas',
            'Motoristas ilimitados',
            'Histórico completo',
            'Relatórios básicos',
            'Suporte prioritário',
        ],
    },
    {
        id: 'pro',
        name: 'Pro',
        price: 1500,
        period: '/mês',
        vehicleLimit: 10,
        features: [
            'Até 10 viaturas',
            'Motoristas ilimitados',
            'Relatórios avançados',
            'Exportação de dados',
            'Suporte 24/7',
            'Multi-utilizador',
        ],
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        price: 3500,
        period: '/mês',
        vehicleLimit: -1, // unlimited
        features: [
            'Viaturas ilimitadas',
            'Funcionalidades personalizadas',
            'API access',
            'Gestor de conta dedicado',
            'Formação incluída',
        ],
    },
];

export function useSubscription() {
    const { organizationId } = useOrganization();
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSubscription = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        // Fetch subscription
        const { data: subData, error: subError } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('organization_id', organizationId)
            .single();

        if (subError && subError.code !== 'PGRST116') {
            setError(subError.message);
        } else {
            setSubscription(subData);
        }

        // Fetch payments
        if (subData) {
            const { data: payData } = await supabase
                .from('payments')
                .select('*')
                .eq('subscription_id', subData.id)
                .order('payment_date', { ascending: false })
                .limit(10);

            setPayments(payData || []);
        }

        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchSubscription();
    }, [fetchSubscription]);

    // Get current plan details
    const getCurrentPlan = () => {
        return PLANS.find(p => p.id === subscription?.plan) || PLANS[0];
    };

    // Check if trial is active
    const isTrialActive = () => {
        if (!subscription?.trial_ends_at) return false;
        return new Date(subscription.trial_ends_at) > new Date();
    };

    // Get days remaining in trial
    const getTrialDaysRemaining = () => {
        if (!subscription?.trial_ends_at) return 0;
        const diff = new Date(subscription.trial_ends_at).getTime() - new Date().getTime();
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    };

    // Get days until renewal
    const getDaysUntilRenewal = () => {
        if (!subscription?.current_period_end) return 0;
        const diff = new Date(subscription.current_period_end).getTime() - new Date().getTime();
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    };

    // Check subscription status
    const isActive = () => {
        return subscription?.status === 'active' || isTrialActive();
    };

    // Create/Update subscription (in production this would integrate with payment provider)
    const selectPlan = async (planId: string) => {
        if (!organizationId) return { error: 'No organization' };

        const plan = PLANS.find(p => p.id === planId);
        if (!plan) return { error: 'Invalid plan' };

        const now = new Date();
        const periodEnd = new Date();
        periodEnd.setMonth(periodEnd.getMonth() + 1);

        const subscriptionData = {
            organization_id: organizationId,
            plan: planId,
            status: plan.price === 0 ? 'active' : 'trial',
            trial_ends_at: plan.price > 0 ? new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString() : null,
            current_period_start: now.toISOString(),
            current_period_end: periodEnd.toISOString(),
            amount: plan.price,
        };

        let result;
        if (subscription) {
            result = await supabase
                .from('subscriptions')
                .update(subscriptionData)
                .eq('id', subscription.id)
                .select()
                .single();
        } else {
            result = await supabase
                .from('subscriptions')
                .insert(subscriptionData)
                .select()
                .single();
        }

        if (!result.error && result.data) {
            setSubscription(result.data);
        }

        return result;
    };

    return {
        subscription,
        payments,
        loading,
        error,
        fetchSubscription,
        getCurrentPlan,
        isTrialActive,
        getTrialDaysRemaining,
        getDaysUntilRenewal,
        isActive,
        selectPlan,
        PLANS,
    };
}
