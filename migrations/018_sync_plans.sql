-- Migration 018: Sync Subscription Plans
-- Sincroniza os planos na base de dados com a especificação do projecto

-- ============================================
-- ATUALIZAR/INSERIR PLANOS CORRECTOS
-- ============================================

-- Apagar planos antigos que não fazem parte da nova estrutura
DELETE FROM subscription_plans WHERE name NOT IN ('trial', 'basico', 'profissional', 'frota', 'empresa');

-- Inserir/Atualizar os 5 planos correctos
INSERT INTO subscription_plans (name, display_name, price_monthly, price_yearly, max_vehicles, max_drivers, max_users, features, sort_order, active) VALUES
    -- Teste Grátis: 7 dias, 1/1/1
    ('trial', 'Teste Grátis', 0, 0, 1, 1, 1, 
     '["1 viatura", "1 motorista", "1 utilizador", "Registo de entregas", "Escala simples", "Relatórios básicos", "Modo offline"]', 
     0, true),
    
    -- Básico: 599 MZN, 1/1/1
    ('basico', 'Básico', 599, 5999, 1, 1, 1, 
     '["1 viatura", "1 motorista", "1 utilizador", "Rotas ilimitadas", "Contratos ilimitados", "Carteira + custos", "Suporte WhatsApp"]', 
     1, true),
    
    -- Profissional: 1199 MZN, 3/3/3
    ('profissional', 'Profissional', 1199, 11999, 3, 3, 3, 
     '["Até 3 viaturas", "Até 3 motoristas", "Até 3 utilizadores", "Relatórios avançados", "Gestão de dívidas", "Manutenção", "Documentos", "Exportação CSV"]', 
     2, true),
    
    -- Frota: 2499 MZN, 10/10/10
    ('frota', 'Frota', 2499, 24999, 10, 10, 10, 
     '["Até 10 viaturas", "Até 10 motoristas", "Até 10 utilizadores", "Relatório anual", "Carteira avançada", "Dashboard Web", "Suporte premium"]', 
     3, true),
    
    -- Empresa: Preço por viatura, ilimitado
    ('empresa', 'Empresa', 0, 0, 999, 999, 999, 
     '["Viaturas ilimitadas", "Motoristas ilimitados", "Multi-admin", "Dashboard Web prioritário", "Exportação Excel/PDF", "SLA suporte", "Customizações"]', 
     4, true)

ON CONFLICT (name) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    price_monthly = EXCLUDED.price_monthly,
    price_yearly = EXCLUDED.price_yearly,
    max_vehicles = EXCLUDED.max_vehicles,
    max_drivers = EXCLUDED.max_drivers,
    max_users = EXCLUDED.max_users,
    features = EXCLUDED.features,
    sort_order = EXCLUDED.sort_order,
    active = EXCLUDED.active;

-- ============================================
-- ATUALIZAR FUNÇÃO DE CRIAÇÃO DE TRIAL (7 dias)
-- ============================================

CREATE OR REPLACE FUNCTION create_trial_subscription()
RETURNS TRIGGER AS $$
DECLARE
    trial_plan_id UUID;
BEGIN
    SELECT id INTO trial_plan_id FROM subscription_plans WHERE name = 'trial' LIMIT 1;
    
    IF trial_plan_id IS NOT NULL THEN
        INSERT INTO subscriptions (organization_id, plan_id, status, trial_ends_at)
        VALUES (NEW.id, trial_plan_id, 'trial', CURRENT_DATE + INTERVAL '7 days');
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- ATUALIZAR DEFAULT DA COLUNA trial_ends_at
-- ============================================

ALTER TABLE subscriptions ALTER COLUMN trial_ends_at SET DEFAULT (CURRENT_DATE + INTERVAL '7 days');

-- ============================================
-- VERIFICAÇÃO (execute manualmente para confirmar)
-- ============================================
-- SELECT name, display_name, max_vehicles, max_drivers, max_users FROM subscription_plans ORDER BY sort_order;

-- ============================================
-- CORRIGIR SUBSCRIÇÕES EXISTENTES (14 dias -> 7 dias)
-- ============================================
-- Esta query ajusta as subscrições trial existentes para 7 dias desde a criação

UPDATE subscriptions 
SET trial_ends_at = created_at::date + INTERVAL '7 days'
WHERE status = 'trial' 
AND trial_ends_at IS NOT NULL;

-- Verificar resultado:
-- SELECT id, status, created_at, trial_ends_at FROM subscriptions WHERE status = 'trial';
