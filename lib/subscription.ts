import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';
import { createPayment, getPaymentStatus, generatePaymentReference, PaymentMethod, PAYMENT_METHODS } from './paysuite';
import * as Linking from 'expo-linking';

// ==========================================
// INTERFACES
// ==========================================

interface Subscription {
    id: string;
    organization_id: string;
    plan: 'trial' | 'basico' | 'profissional' | 'frota' | 'empresa';
    status: 'trial' | 'active' | 'cancelled' | 'expired';
    billing_cycle?: 'monthly' | 'quarterly' | 'yearly';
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

export interface Plan {
    id: 'trial' | 'basico' | 'profissional' | 'frota' | 'empresa';
    name: string;
    description: string;
    trialDays?: number;
    pricing: {
        monthly: number;
        quarterly: number;
        yearly: number;
    };
    limits: {
        vehicles: number;
        drivers: number;
        users: number;
        routes?: number;
        contracts?: number;
    };
    features: string[];
    recommended?: boolean;
    isEnterprise?: boolean;
}

// ==========================================
// PLANOS DE SUBSCRIÇÃO
// ==========================================

export const PLANS: Plan[] = [
    {
        id: 'trial',
        name: 'Teste Grátis',
        description: '7 dias para provar o valor da app',
        trialDays: 7,
        pricing: {
            monthly: 0,
            quarterly: 0,
            yearly: 0,
        },
        limits: {
            vehicles: 1,
            drivers: 1,
            users: 1,
            routes: 1,
            contracts: 1,
        },
        features: [
            '1 viatura',
            '1 motorista',
            '1 rota activa',
            '1 contrato activo',
            'Registo de entregas',
            'Escala simples',
            'Carteira básica',
            'Relatórios diário/semanal',
            'Modo offline completo',
        ],
    },
    {
        id: 'basico',
        name: 'Básico',
        description: 'Para donos individuais de 1 chapa',
        pricing: {
            monthly: 599,
            quarterly: 1599,
            yearly: 5999,
        },
        limits: {
            vehicles: 1,
            drivers: 1,
            users: 1,
        },
        features: [
            '1 viatura',
            '1 motorista',
            '1 utilizador',
            'Rotas ilimitadas',
            'Contratos ilimitados',
            'Entregas completas',
            'Escalas por contrato',
            'Carteira + custos fixos',
            'Relatórios diário/semanal/mensal',
            'Suporte WhatsApp',
        ],
    },
    {
        id: 'profissional',
        name: 'Profissional',
        description: 'Para pequenas frotas com análise avançada',
        recommended: true,
        pricing: {
            monthly: 1199,
            quarterly: 3299,
            yearly: 11999,
        },
        limits: {
            vehicles: 3,
            drivers: 3,
            users: 3,
        },
        features: [
            'Até 3 viaturas',
            'Até 3 motoristas',
            'Até 3 utilizadores',
            'Relatórios avançados (ranking)',
            'Gestão de dívidas automática',
            'Manutenção preventiva/correctiva',
            'Documentos com alertas',
            'Custos fixos detalhados',
            'Exportação CSV/Excel',
            'Suporte prioritário',
        ],
    },
    {
        id: 'frota',
        name: 'Frota',
        description: 'Para operadores médios com gestão profissional',
        pricing: {
            monthly: 2499,
            quarterly: 6999,
            yearly: 24999,
        },
        limits: {
            vehicles: 10,
            drivers: 10,
            users: 10,
        },
        features: [
            'Até 10 viaturas',
            'Até 10 motoristas',
            'Até 10 utilizadores',
            'Relatório anual + consolidados',
            'Carteira avançada (depósitos/levantamentos)',
            'Notificações avançadas',
            'Offline avançado (fila de sync)',
            'Dashboard Web (em breve)',
            'Onboarding assistido',
            'Suporte premium',
        ],
    },
    {
        id: 'empresa',
        name: 'Empresa',
        description: 'Para grandes operadores e associações',
        isEnterprise: true,
        pricing: {
            monthly: 0, // Preço por viatura
            quarterly: 0,
            yearly: 0,
        },
        limits: {
            vehicles: -1, // Ilimitado
            drivers: -1,
            users: -1,
        },
        features: [
            '11+ viaturas',
            'Motoristas configuráveis',
            'Multi-admin',
            'Dashboard Web prioritário',
            'Exportação Excel/PDF',
            'SLA de suporte',
            'Logs e auditoria',
            'Customizações possíveis',
        ],
    },
];

// Preço por viatura para plano Empresa
export const ENTERPRISE_PRICE_PER_VEHICLE = {
    min: 350,
    max: 350,
    default: 350,
};

// Contacto para plano Empresa (configurável via app.json > extra)
import Constants from 'expo-constants';

const extraConfig = Constants.expoConfig?.extra || {};

export const ENTERPRISE_CONTACT = {
    message: 'Tem mais de 10 carros? Fale connosco.',
    whatsapp: extraConfig.ENTERPRISE_WHATSAPP || '+258847976020',
    email: extraConfig.ENTERPRISE_EMAIL || 'victor.jfaria@gmail.com',
};

// ==========================================
// HOOK: useSubscription
// ==========================================

export function useSubscription() {
    const { organizationId } = useOrganization();
    const [subscription, setSubscription] = useState<Subscription | null>(null);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
    const [loading, setLoading] = useState(true);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch subscription data
    const fetchSubscription = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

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
    const getCurrentPlan = (): Plan => {
        return PLANS.find(p => p.id === subscription?.plan) || PLANS[0];
    };

    // Check if trial is active
    const isTrialActive = (): boolean => {
        if (!subscription?.trial_ends_at) return false;
        return new Date(subscription.trial_ends_at) > new Date();
    };

    // Check if trial has expired
    const isTrialExpired = (): boolean => {
        if (!subscription) return false;
        if (subscription.status !== 'trial') return false;
        if (!subscription.trial_ends_at) return false;
        return new Date(subscription.trial_ends_at) < new Date();
    };

    // Check if subscription is blocked (trial expired or cancelled)
    const isBlocked = (): boolean => {
        if (!subscription) return false;
        if (subscription.status === 'cancelled' || subscription.status === 'expired') {
            return true;
        }
        return isTrialExpired();
    };

    // Get trial days remaining
    const getTrialDaysRemaining = (): number => {
        if (!subscription?.trial_ends_at) return 0;
        const diff = new Date(subscription.trial_ends_at).getTime() - new Date().getTime();
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    };

    // Get days until renewal
    const getDaysUntilRenewal = (): number => {
        if (!subscription?.current_period_end) return 0;
        const diff = new Date(subscription.current_period_end).getTime() - new Date().getTime();
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    };

    // Check subscription status
    const isActive = (): boolean => {
        return subscription?.status === 'active' || isTrialActive();
    };

    // Get plan limits
    const getPlanLimits = () => {
        const plan = getCurrentPlan();
        return plan.limits;
    };

    // Get price for a specific cycle
    const getPriceForCycle = (planId: string, cycle: 'monthly' | 'quarterly' | 'yearly'): number => {
        const plan = PLANS.find(p => p.id === planId);
        if (!plan) return 0;
        return plan.pricing[cycle];
    };

    // Get discount percentage for a cycle
    const getDiscountForCycle = (planId: string, cycle: 'monthly' | 'quarterly' | 'yearly'): number => {
        const plan = PLANS.find(p => p.id === planId);
        if (!plan || cycle === 'monthly') return 0;

        const monthlyTotal = plan.pricing.monthly * (cycle === 'quarterly' ? 3 : 12);
        const cyclePrice = plan.pricing[cycle];

        if (monthlyTotal === 0) return 0;
        return Math.round((1 - cyclePrice / monthlyTotal) * 100);
    };

    // Initiate payment for a plan
    const initiatePayment = async (
        planId: string,
        cycle: 'monthly' | 'quarterly' | 'yearly',
        paymentMethod: PaymentMethod = 'mpesa'
    ): Promise<{ success: boolean; error?: string; checkoutUrl?: string }> => {
        console.log('[Payment] ===== INICIANDO PAGAMENTO =====');
        console.log('[Payment] planId:', planId);
        console.log('[Payment] cycle:', cycle);
        console.log('[Payment] paymentMethod:', paymentMethod);
        console.log('[Payment] organizationId:', organizationId);
        console.log('[Payment] subscription:', subscription?.id);

        if (!organizationId || !subscription) {
            console.log('[Payment] ERRO: Organização ou subscrição não encontrada');
            return { success: false, error: 'Organização não encontrada' };
        }

        const plan = PLANS.find(p => p.id === planId);
        if (!plan) {
            console.log('[Payment] ERRO: Plano não encontrado');
            return { success: false, error: 'Plano não encontrado' };
        }

        const amount = plan.pricing[cycle];
        console.log('[Payment] Montante:', amount);

        if (amount <= 0) {
            console.log('[Payment] ERRO: Plano gratuito');
            return { success: false, error: 'Plano gratuito não requer pagamento' };
        }

        setPaymentLoading(true);

        try {
            // Generate unique reference
            const reference = generatePaymentReference(organizationId, `${planId}-${cycle}`);
            console.log('[Payment] Referência gerada:', reference);

            // Get current user
            const { data: { user } } = await supabase.auth.getUser();
            console.log('[Payment] User ID:', user?.id);

            // Create payment record in database first
            console.log('[Payment] Inserindo registo na BD...');
            const { data: paymentRecord, error: dbError } = await supabase
                .from('payments')
                .insert({
                    organization_id: organizationId,
                    subscription_id: subscription.id,
                    amount,
                    status: 'pending',
                    payment_method: paymentMethod,
                    reference,
                    created_by: user?.id,
                })
                .select()
                .single();

            if (dbError) {
                console.log('[Payment] ERRO BD:', dbError.message);
                console.log('[Payment] ERRO BD detalhes:', JSON.stringify(dbError, null, 2));
                setPaymentLoading(false);
                return { success: false, error: `Erro ao criar pagamento: ${dbError.message}` };
            }

            console.log('[Payment] Registo criado na BD:', paymentRecord?.id);

            // Create PaySuite payment
            console.log('[Payment] Chamando PaySuite API...');
            const paysuiteResult = await createPayment({
                amount,
                reference,
                description: `Subscrição ${plan.name} - ${cycle === 'monthly' ? 'Mensal' : cycle === 'quarterly' ? 'Trimestral' : 'Anual'}`,
                method: paymentMethod,
            });

            console.log('[Payment] PaySuite resposta status:', paysuiteResult.status);
            console.log('[Payment] PaySuite resposta:', JSON.stringify(paysuiteResult, null, 2));

            if (paysuiteResult.status === 'error') {
                console.log('[Payment] ERRO PaySuite:', paysuiteResult.message);
                // Update payment record as failed
                await supabase
                    .from('payments')
                    .update({ status: 'failed' })
                    .eq('id', paymentRecord.id);

                setPaymentLoading(false);
                return { success: false, error: paysuiteResult.message || 'Erro ao criar pagamento PaySuite' };
            }

            console.log('[Payment] PaySuite checkout URL:', paysuiteResult.data?.checkout_url);

            // Update payment record with PaySuite ID
            await supabase
                .from('payments')
                .update({
                    paysuite_id: paysuiteResult.data?.id,
                    paysuite_checkout_url: paysuiteResult.data?.checkout_url,
                })
                .eq('id', paymentRecord.id);

            setPendingPayment(paymentRecord);
            setPaymentLoading(false);

            // Open checkout URL
            if (paysuiteResult.data?.checkout_url) {
                console.log('[Payment] Abrindo URL no browser...');
                try {
                    await Linking.openURL(paysuiteResult.data.checkout_url);
                    console.log('[Payment] URL aberto com sucesso');
                } catch (linkError: any) {
                    console.log('[Payment] ERRO ao abrir URL:', linkError.message);
                }
            } else {
                console.log('[Payment] AVISO: Checkout URL não disponível');
            }

            console.log('[Payment] ===== PAGAMENTO INICIADO COM SUCESSO =====');
            return {
                success: true,
                checkoutUrl: paysuiteResult.data?.checkout_url
            };

        } catch (error: any) {
            console.log('[Payment] ERRO GERAL:', error.message);
            console.log('[Payment] Stack:', error.stack);
            setPaymentLoading(false);
            return { success: false, error: error.message || 'Erro inesperado' };
        }
    };

    // Check pending payment status
    const checkPendingPayment = async (): Promise<'pending' | 'paid' | 'failed' | null> => {
        if (!pendingPayment) return null;

        const { data, error } = await supabase
            .from('payments')
            .select('status')
            .eq('id', pendingPayment.id)
            .single();

        if (error) return null;

        if (data.status === 'completed') {
            setPendingPayment(null);
            fetchSubscription(); // Refresh subscription data
            return 'paid';
        }

        return data.status as 'pending' | 'failed';
    };

    return {
        subscription,
        payments,
        pendingPayment,
        loading,
        paymentLoading,
        error,
        fetchSubscription,
        getCurrentPlan,
        isTrialActive,
        isTrialExpired,
        isBlocked,
        getTrialDaysRemaining,
        getDaysUntilRenewal,
        isActive,
        getPlanLimits,
        getPriceForCycle,
        getDiscountForCycle,
        initiatePayment,
        checkPendingPayment,
        PAYMENT_METHODS: PAYMENT_METHODS,
    };
}
