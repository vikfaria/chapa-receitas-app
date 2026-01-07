import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';

// Interface para wallet_transactions baseada no schema real
interface WalletTransaction {
    id: string;
    organization_id: string;
    type: string; // 'delivery' | 'settlement' | 'maintenance' | 'fixed_cost'
    amount: number;
    description?: string;
    reference_type?: string;
    reference_id?: string;
    created_by?: string;
    created_at: string;
}

// Tipos que representam ENTRADA de dinheiro (recebimentos)
const INCOME_TYPES = ['delivery', 'settlement', 'deposit'];

// Tipos que representam SAÍDA de dinheiro (despesas)
const EXPENSE_TYPES = ['maintenance', 'fixed_cost', 'withdrawal'];

// Configuração visual por tipo de transação
const TRANSACTION_TYPE_CONFIG: { [key: string]: { label: string; icon: string; isIncome: boolean } } = {
    delivery: { label: 'Entrega', icon: 'truck', isIncome: true },
    settlement: { label: 'Acerto', icon: 'handshake-o', isIncome: true },
    deposit: { label: 'Depósito', icon: 'arrow-down', isIncome: true },
    maintenance: { label: 'Manutenção', icon: 'wrench', isIncome: false },
    fixed_cost: { label: 'Custo Fixo', icon: 'calendar', isIncome: false },
    withdrawal: { label: 'Levantamento', icon: 'arrow-up', isIncome: false },
};

export { TRANSACTION_TYPE_CONFIG };

export function useWallet() {
    const { organizationId } = useOrganization();
    const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Helper function to check if a transaction is income
    const checkIsIncome = (t: WalletTransaction) => {
        return INCOME_TYPES.includes(t.type);
    };

    const fetchTransactions = useCallback(async (limit = 50) => {
        if (!organizationId) {
            setLoading(false);
            return;
        }

        setLoading(true);

        // Carregar do cache primeiro
        try {
            const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
            const cacheKey = `@chapa_wallet_${organizationId}`;
            const cached = await AsyncStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed.data && parsed.data.length > 0) {
                    setTransactions(parsed.data);
                }
            }
        } catch (e) {
            // Ignore cache errors
        }

        // Verificar se está online
        try {
            const { checkIsOnline } = await import('./network');
            const online = await checkIsOnline();
            if (!online) {
                setLoading(false);
                return;
            }
        } catch (e) {
            // If network check fails, try to fetch anyway
        }

        const { data, error } = await supabase
            .from('wallet_transactions')
            .select('*')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            if (__DEV__) {
                console.error('[wallet] Fetch error:', error);
            }
            setError(error.message);
        } else {
            setTransactions(data || []);
            // Salvar no cache
            try {
                const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
                const cacheKey = `@chapa_wallet_${organizationId}`;
                await AsyncStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
            } catch (e) {
                // Ignore cache errors
            }
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    // Add manual transaction (deposit or withdrawal)
    const addTransaction = async (transaction: {
        type: string;
        amount: number;
        description?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        try {
            const { checkIsOnline } = await import('./network');
            const online = await checkIsOnline();
            if (!online) {
                return { error: 'Sem conexão. Tente novamente quando estiver online.' };
            }

            const { data, error } = await supabase
                .from('wallet_transactions')
                .insert({
                    organization_id: organizationId,
                    type: transaction.type,
                    amount: transaction.amount,
                    description: transaction.description,
                    date: new Date().toISOString().split('T')[0],
                })
                .select()
                .single();

            if (!error && data) {
                // Refresh transactions to show the new one
                await fetchTransactions();
            }
            return { data, error };
        } catch (err: any) {
            console.error('[wallet] Add error:', err);
            return { error: err.message || 'Erro ao adicionar transação' };
        }
    };

    const deleteTransaction = async (id: string) => {
        try {
            const { checkIsOnline } = await import('./network');
            const online = await checkIsOnline();
            if (!online) {
                return { error: 'Sem conexão. Tente novamente quando estiver online.' };
            }

            const { error } = await supabase
                .from('wallet_transactions')
                .delete()
                .eq('id', id);

            if (!error) {
                setTransactions(prev => prev.filter(t => t.id !== id));
            }
            return { error };
        } catch (err: any) {
            console.error('[wallet] Delete error:', err);
            return { error: err.message || 'Erro ao eliminar transação' };
        }
    };

    // Calculate balance and totals
    const getBalanceSummary = () => {
        // delivery e settlement são entradas (income) - valores positivos
        // maintenance e fixed_cost são saídas (expense) - usar Math.abs para garantir subtração correcta
        // (alguns triggers inserem valores negativos, outros positivos)

        const totalIncome = transactions
            .filter(t => INCOME_TYPES.includes(t.type))
            .reduce((acc, t) => acc + Math.abs(Number(t.amount) || 0), 0);

        const totalExpense = transactions
            .filter(t => EXPENSE_TYPES.includes(t.type))
            .reduce((acc, t) => acc + Math.abs(Number(t.amount) || 0), 0);

        const balance = totalIncome - totalExpense;

        // This month
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfMonthStr = startOfMonth.toISOString().split('T')[0];

        const monthlyIncome = transactions
            .filter(t => INCOME_TYPES.includes(t.type) && t.created_at >= startOfMonthStr)
            .reduce((acc, t) => acc + Math.abs(Number(t.amount) || 0), 0);

        const monthlyExpense = transactions
            .filter(t => EXPENSE_TYPES.includes(t.type) && t.created_at >= startOfMonthStr)
            .reduce((acc, t) => acc + Math.abs(Number(t.amount) || 0), 0);

        return {
            balance,
            totalIncome,
            totalExpense,
            monthlyIncome,
            monthlyExpense,
            monthlyBalance: monthlyIncome - monthlyExpense,
        };
    };

    // Group transactions by date (using created_at)
    const getGroupedTransactions = () => {
        const groups: { [key: string]: WalletTransaction[] } = {};

        transactions.forEach(t => {
            // Extract date from created_at
            const dateKey = t.created_at?.split('T')[0] || 'unknown';
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(t);
        });

        return Object.entries(groups)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([date, items]) => ({
                date,
                transactions: items,
                total: items.reduce((acc, t) => {
                    const isIncome = INCOME_TYPES.includes(t.type);
                    const absAmount = Math.abs(Number(t.amount) || 0);
                    return acc + (isIncome ? absAmount : -absAmount);
                }, 0),
            }));
    };

    // Pre-compute balance for easy access
    const balanceSummary = getBalanceSummary();

    return {
        transactions,
        loading,
        error,
        fetchTransactions,
        addTransaction,
        deleteTransaction,
        getBalanceSummary,
        getGroupedTransactions,
        checkIsIncome,
        TRANSACTION_TYPE_CONFIG,
        balance: balanceSummary.balance,
        monthlyIncome: balanceSummary.monthlyIncome,
        monthlyExpense: balanceSummary.monthlyExpense,
    };
}
