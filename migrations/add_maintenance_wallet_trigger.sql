-- ============================================
-- CORRECÇÃO: Actualizar valores negativos de manutenção para positivos
-- E criar trigger para custos de documentos
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- PASSO 1: Corrigir valores negativos existentes de manutenção
UPDATE wallet_transactions 
SET amount = ABS(amount) 
WHERE type = 'maintenance' AND amount < 0;

-- PASSO 2: Trigger para manutenção (re-executar para garantir versão correcta)
CREATE OR REPLACE FUNCTION create_maintenance_transaction()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO wallet_transactions (organization_id, type, amount, description, reference_id, date)
    VALUES (
        NEW.organization_id,
        'maintenance',
        NEW.cost_total, -- POSITIVO: o wallet.ts subtrai amounts de tipo 'maintenance'
        CONCAT('Manutenção: ', COALESCE(NEW.description, NEW.maintenance_type)),
        NEW.id,
        NEW.date
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_maintenance_transaction ON maintenance_records;

CREATE TRIGGER trigger_maintenance_transaction
AFTER INSERT ON maintenance_records
FOR EACH ROW
EXECUTE FUNCTION create_maintenance_transaction();

-- ============================================
-- FIM DA CORRECÇÃO
-- ============================================
