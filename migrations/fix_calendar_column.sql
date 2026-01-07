-- ============================================
-- FIX: Renomear coluna 'type' para 'exception_type'
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- Opção 1: Se a tabela já existe com a coluna 'type'
ALTER TABLE schedule_exceptions RENAME COLUMN type TO exception_type;

-- OU Opção 2: Se a tabela falhou ao criar, recriar do zero:
-- DROP TABLE IF EXISTS schedule_exceptions;
-- 
-- CREATE TABLE schedule_exceptions (
--     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
--     organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
--     contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
--     exception_date DATE NOT NULL,
--     exception_type TEXT NOT NULL CHECK (exception_type IN ('work', 'rest', 'settlement')),
--     notes TEXT,
--     created_at TIMESTAMPTZ DEFAULT now(),
--     UNIQUE(contract_id, exception_date)
-- );
-- 
-- CREATE INDEX IF NOT EXISTS idx_schedule_exceptions_contract ON schedule_exceptions(contract_id);
-- CREATE INDEX IF NOT EXISTS idx_schedule_exceptions_date ON schedule_exceptions(exception_date);
-- ALTER TABLE schedule_exceptions ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users access own org exceptions" ON schedule_exceptions
--     FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
