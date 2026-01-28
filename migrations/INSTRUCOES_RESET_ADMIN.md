# Como Executar o Reset dos Dados do Administrador

## Objetivo

Este script limpa **todos os dados operacionais** da organização do victor.jfaria@gmail.com, mas **mantém**:
- ✅ O utilizador victor.jfaria@gmail.com
- ✅ A organização
- ✅ O role de super_admin
- ✅ A subscrição

## O Que Será Deletado

O script remove os seguintes dados da organização:
- ❌ Entregas (deliveries)
- ❌ Contratos (contracts)
- ❌ Motoristas (drivers)
- ❌ Viaturas (vehicles)
- ❌ Transações da carteira (wallet_transactions)
- ❌ Custos fixos (fixed_costs)
- ❌ Exceções de calendário (schedule_exceptions)
- ❌ Rotas (routes)
- ❌ Manutenções (maintenance_records)
- ❌ Documentos de viaturas (vehicle_documents)
- ❌ Acertos/Pagamentos (settlements, payments)

## Como Executar

### 1. Aceder ao Supabase SQL Editor

1. Abra https://app.supabase.com
2. Selecione o projeto **Chapa & Receitas MZ**
3. Vá para **SQL Editor**

### 2. Executar o Script

1. Copie todo o conteúdo do ficheiro: [reset_admin_data.sql](file:///c:/GitRepository/chapa-receitas-app/migrations/reset_admin_data.sql)
2. Cole no SQL Editor
3. Clique em **Run** (F5)

### 3. Verificar os Resultados

O script mostrará mensagens como:

```
══════════════════════════════════════════════════════════
STARTING ADMIN DATA RESET
Admin email: victor.jfaria@gmail.com
══════════════════════════════════════════════════════════
✓ Step 1: Found admin user_id: [UUID]
✓ Step 2: Found admin organization_id: [UUID]
--- Deleting all data from admin organization ---
✓ Deleted wallet_transactions
✓ Deleted deliveries
✓ Deleted contracts
...
══════════════════════════════════════════════════════════
ADMIN DATA RESET COMPLETE! ✅
══════════════════════════════════════════════════════════
```

## Verificação

Após executar, pode confirmar com estas queries:

**Verificar que o utilizador ainda existe:**
```sql
SELECT email FROM auth.users WHERE email = 'victor.jfaria@gmail.com';
```

**Verificar que a organização ainda existe:**
```sql
SELECT * FROM organizations 
WHERE id IN (SELECT organization_id FROM organization_members 
             WHERE user_id IN (SELECT id FROM auth.users 
                               WHERE email = 'victor.jfaria@gmail.com'));
```

**Verificar que os dados foram limpos:**
```sql
-- Deve retornar 0 para todas estas queries
SELECT COUNT(*) FROM deliveries WHERE organization_id = 'UUID_DA_ORG';
SELECT COUNT(*) FROM contracts WHERE organization_id = 'UUID_DA_ORG';
SELECT COUNT(*) FROM drivers WHERE organization_id = 'UUID_DA_ORG';
SELECT COUNT(*) FROM vehicles WHERE organization_id = 'UUID_DA_ORG';
```

## Diferença Entre os Scripts

| Script | Utilizador | Organização | Dados |
|--------|------------|-------------|-------|
| `complete_data_reset.sql` | Remove todos exceto admin | Remove todas exceto admin | Remove tudo exceto admin |
| `reset_admin_data.sql` | **Mantém** admin | **Mantém** admin org | Remove da admin org |

---

**Ficheiro:** [reset_admin_data.sql](file:///c:/GitRepository/chapa-receitas-app/migrations/reset_admin_data.sql)
