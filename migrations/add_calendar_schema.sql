-- ============================================
-- CALENDÁRIO DE OPERAÇÕES - SCHEMA
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- PASSO 1: Adicionar campos de escala aos contratos
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS schedule_type TEXT DEFAULT 'daily';
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS work_days_n INTEGER DEFAULT 6;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS rest_days_m INTEGER DEFAULT 1;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS weekdays INTEGER[] DEFAULT '{1,2,3,4,5,6}';
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS sunday_discount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE;

-- schedule_type: 'daily', 'n_work_m_rest', 'weekdays', 'custom'
-- work_days_n: Número de dias de trabalho no ciclo (para n_work_m_rest)
-- rest_days_m: Número de dias de folga no ciclo (para n_work_m_rest)
-- weekdays: Array de dias da semana (0=Dom, 1=Seg, ..., 6=Sáb)
-- sunday_discount: Desconto no valor diário aos domingos
-- start_date: Data de início do contrato (para cálculo de ciclos)

-- PASSO 2: Criar tabela de excepções de escala
CREATE TABLE IF NOT EXISTS schedule_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    exception_date DATE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('work', 'rest', 'settlement')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(contract_id, exception_date)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_schedule_exceptions_contract ON schedule_exceptions(contract_id);
CREATE INDEX IF NOT EXISTS idx_schedule_exceptions_date ON schedule_exceptions(exception_date);

-- Activar RLS
ALTER TABLE schedule_exceptions ENABLE ROW LEVEL SECURITY;

-- Política RLS
CREATE POLICY "Users access own org exceptions" ON schedule_exceptions
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================
-- FIM DO SCHEMA
-- ============================================
