-- Diagnóstico: Verificar estado do pagamento e subscrição
-- Execute este script no Supabase SQL Editor

-- 1. Encontrar o utilizador e sua organização
SELECT 
    u.id as user_id,
    u.email,
    om.organization_id,
    om.role
FROM auth.users u
JOIN organization_members om ON om.user_id = u.id
WHERE u.email = 'teste2@gmail.com';

-- 2. Verificar o estado da subscrição
SELECT 
    s.id as subscription_id,
    s.organization_id,
    s.status,
    s.trial_ends_at,
    s.current_period_start,
    s.current_period_end,
    s.plan_id,
    sp.name as plan_name
FROM subscriptions s
LEFT JOIN subscription_plans sp ON sp.id = s.plan_id
WHERE s.organization_id = (
    SELECT om.organization_id 
    FROM auth.users u
    JOIN organization_members om ON om.user_id = u.id
    WHERE u.email = 'teste2@gmail.com'
    LIMIT 1
);

-- 3. Verificar os pagamentos recentes
SELECT 
    p.id as payment_id,
    p.amount,
    p.status,
    p.payment_method,
    p.reference,
    p.paysuite_id,
    p.created_at,
    p.paid_at
FROM payments p
WHERE p.organization_id = (
    SELECT om.organization_id 
    FROM auth.users u
    JOIN organization_members om ON om.user_id = u.id
    WHERE u.email = 'teste2@gmail.com'
    LIMIT 1
)
ORDER BY p.created_at DESC
LIMIT 5;

-- 4. Verificar logs do sistema (se existir tabela)
SELECT 
    sl.action,
    sl.entity_type,
    sl.entity_id,
    sl.details,
    sl.created_at
FROM system_logs sl
WHERE sl.entity_type = 'payment'
ORDER BY sl.created_at DESC
LIMIT 10;
