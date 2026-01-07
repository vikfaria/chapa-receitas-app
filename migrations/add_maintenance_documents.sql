-- ============================================
-- ADICIONAR TABELAS PARA MANUTENÇÃO E DOCUMENTOS
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- TABELA: Registos de Manutenção
CREATE TABLE IF NOT EXISTS maintenance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    maintenance_type TEXT NOT NULL DEFAULT 'preventive', -- 'preventive', 'corrective'
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    next_due_date DATE,
    description TEXT,
    cost_parts NUMERIC(12,2) DEFAULT 0,
    cost_labor NUMERIC(12,2) DEFAULT 0,
    cost_total NUMERIC(12,2) NOT NULL DEFAULT 0,
    workshop TEXT,
    downtime_days INTEGER,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- TABELA: Documentos de Viaturas
CREATE TABLE IF NOT EXISTS vehicle_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL, -- 'Seguro', 'Inspeção', 'Licença', 'TIP', 'Outro'
    document_name TEXT NOT NULL,
    document_number TEXT,
    issue_date DATE,
    expiry_date DATE NOT NULL,
    issuing_entity TEXT,
    cost NUMERIC(12,2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Activar RLS
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_documents ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Users access own org maintenance" ON maintenance_records
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

CREATE POLICY "Users access own org documents" ON vehicle_documents
    FOR ALL USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================
-- FIM DA MIGRAÇÃO
-- ============================================
