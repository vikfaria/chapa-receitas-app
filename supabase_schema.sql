-- ============================================
-- CHAPA & RECEITAS MZ - Database Schema
-- Versão limpa para novo projecto Supabase
-- ============================================

-- 1. ORGANIZAÇÕES
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. MEMBROS DA ORGANIZAÇÃO (liga users às organizations)
CREATE TABLE organization_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'member',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(organization_id, user_id)
);

-- 3. VIATURAS
CREATE TABLE vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plate TEXT NOT NULL,
    model TEXT,
    status TEXT DEFAULT 'active', -- 'active', 'inactive', 'maintenance'
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. MOTORISTAS
CREATE TABLE drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    license_number TEXT,
    status TEXT DEFAULT 'active', -- 'active', 'inactive'
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. CONTRATOS (acordos entre viatura/motorista)
CREATE TABLE contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
    daily_value NUMERIC(12,2) NOT NULL DEFAULT 0,
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. ENTREGAS (receitas diárias)
CREATE TABLE deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
    driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_value NUMERIC(12,2) NOT NULL DEFAULT 0,
    delivered_value NUMERIC(12,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'full', -- 'full', 'partial', 'missed'
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. ACERTOS/PAGAMENTOS (quando o motorista paga dívidas)
CREATE TABLE settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. CUSTOS FIXOS (seguros, licenças, impostos)
CREATE TABLE fixed_costs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
    cost_type TEXT NOT NULL, -- 'insurance', 'inspection', 'license', 'tax', 'salary', 'other'
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 9. TRANSAÇÕES DA CARTEIRA (geradas automaticamente)
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    type TEXT NOT NULL, -- 'delivery', 'settlement', 'maintenance', 'fixed_cost', 'deposit'
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    description TEXT,
    reference_id UUID, -- ID da entidade que gerou esta transação
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. EXCEPÇÕES DE CALENDÁRIO (folgas, feriados)
CREATE TABLE schedule_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE CASCADE,
    exception_date DATE NOT NULL,
    exception_type TEXT NOT NULL DEFAULT 'rest', -- 'work', 'rest', 'holiday', 'sick', 'other'
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- TRIGGERS: Criar transações automáticas
-- ============================================

-- Trigger para criar wallet_transaction quando uma entrega é registada
CREATE OR REPLACE FUNCTION create_delivery_transaction()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO wallet_transactions (organization_id, type, amount, description, reference_id, date)
    VALUES (
        NEW.organization_id,
        'delivery',
        NEW.delivered_value,
        'Entrega registada',
        NEW.id,
        NEW.date
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_delivery_transaction
AFTER INSERT ON deliveries
FOR EACH ROW
EXECUTE FUNCTION create_delivery_transaction();

-- Trigger para criar wallet_transaction quando um acerto é registado
CREATE OR REPLACE FUNCTION create_settlement_transaction()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO wallet_transactions (organization_id, type, amount, description, reference_id, date)
    VALUES (
        NEW.organization_id,
        'settlement',
        NEW.amount_paid,
        'Acerto registado',
        NEW.id,
        NEW.date
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_settlement_transaction
AFTER INSERT ON settlements
FOR EACH ROW
EXECUTE FUNCTION create_settlement_transaction();

-- Trigger para criar wallet_transaction quando um custo é registado
CREATE OR REPLACE FUNCTION create_cost_transaction()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO wallet_transactions (organization_id, type, amount, description, reference_id, date)
    VALUES (
        NEW.organization_id,
        'fixed_cost',
        -NEW.amount, -- Negativo porque é uma saída
        CONCAT('Custo: ', NEW.cost_type),
        NEW.id,
        NEW.date
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_cost_transaction
AFTER INSERT ON fixed_costs
FOR EACH ROW
EXECUTE FUNCTION create_cost_transaction();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Activar RLS em todas as tabelas
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixed_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_exceptions ENABLE ROW LEVEL SECURITY;

-- Política: Utilizadores só vêem dados da sua organização
CREATE POLICY "Users can view own org members" ON organization_members
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can view own org" ON organizations
    FOR ALL USING (id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org vehicles" ON vehicles
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org drivers" ON drivers
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org contracts" ON contracts
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org deliveries" ON deliveries
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org settlements" ON settlements
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org costs" ON fixed_costs
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org wallet" ON wallet_transactions
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org schedule" ON schedule_exceptions
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================
-- TRIGGER: Auto-criar organização no signup
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    new_org_id UUID;
BEGIN
    -- Criar nova organização para o utilizador
    INSERT INTO organizations (name)
    VALUES (COALESCE(NEW.raw_user_meta_data->>'name', NEW.email))
    RETURNING id INTO new_org_id;
    
    -- Adicionar utilizador como membro/owner
    INSERT INTO organization_members (organization_id, user_id, role)
    VALUES (new_org_id, NEW.id, 'owner');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION handle_new_user();

-- ============================================
-- FIM DO SCHEMA
-- ============================================
