-- ============================================
-- SISTEMA DE GERAÇÃO DE ESCALAS
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- TABELA: schedule_events
-- Armazena eventos gerados (trabalho/folga) com distribuição de receita
CREATE TABLE IF NOT EXISTS schedule_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    day_type TEXT NOT NULL CHECK (day_type IN ('work', 'rest')),
    revenue_to TEXT CHECK (revenue_to IN ('owner', 'driver', 'none')),
    driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
    source TEXT NOT NULL DEFAULT 'auto' CHECK (source IN ('auto', 'manual')),
    manual_override BOOLEAN DEFAULT false,
    meta JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(vehicle_id, date)
);

-- TABELA: schedule_rules
-- Armazena configuração da escala por veículo
CREATE TABLE IF NOT EXISTS schedule_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    scale_mode TEXT NOT NULL CHECK (scale_mode IN ('weekly_fixed', 'cyclic_2_1', 'custom', 'manual')),
    config JSONB NOT NULL DEFAULT '{}',
    start_date DATE NOT NULL,
    driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_schedule_events_vehicle_date ON schedule_events(vehicle_id, date);
CREATE INDEX IF NOT EXISTS idx_schedule_events_org_date ON schedule_events(organization_id, date);
CREATE INDEX IF NOT EXISTS idx_schedule_events_contract ON schedule_events(contract_id);
CREATE INDEX IF NOT EXISTS idx_schedule_events_source ON schedule_events(source, manual_override);

CREATE INDEX IF NOT EXISTS idx_schedule_rules_vehicle ON schedule_rules(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_schedule_rules_org ON schedule_rules(organization_id);
CREATE INDEX IF NOT EXISTS idx_schedule_rules_active ON schedule_rules(active);

-- Activar RLS
ALTER TABLE schedule_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_rules ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Users access own org schedule events" ON schedule_events
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org schedule rules" ON schedule_rules
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_schedule_events_updated_at BEFORE UPDATE ON schedule_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_schedule_rules_updated_at BEFORE UPDATE ON schedule_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FIM DO SCHEMA
-- ============================================
