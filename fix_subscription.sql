-- Script para corrigir a subscrição do teste2@gmail.com manualmente
-- Execute no Supabase SQL Editor

-- 1. Atualizar a subscrição para o plano pago
UPDATE subscriptions
SET 
    status = 'active',
    plan_id = (SELECT id FROM subscription_plans WHERE name = 'basico' LIMIT 1),
    current_period_start = NOW(),
    current_period_end = NOW() + INTERVAL '30 days',
    trial_ends_at = NULL
WHERE organization_id = '1cf94d19-60e5-4039-a706-9d95408be2e1';

-- 2. Atualizar o pagamento mais recente para completado
UPDATE payments
SET 
    status = 'completed',
    paid_at = NOW()
WHERE id = (
    SELECT id FROM payments 
    WHERE organization_id = '1cf94d19-60e5-4039-a706-9d95408be2e1'
    AND status = 'pending'
    ORDER BY created_at DESC
    LIMIT 1
);

-- 3. Verificar resultado
SELECT 
    s.status,
    s.plan_id,
    sp.name as plan_name,
    s.current_period_start,
    s.current_period_end,
    s.trial_ends_at
FROM subscriptions s
LEFT JOIN subscription_plans sp ON sp.id = s.plan_id
WHERE s.organization_id = '1cf94d19-60e5-4039-a706-9d95408be2e1';
