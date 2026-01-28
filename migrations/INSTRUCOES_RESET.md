# Como Executar o Reset Completo dos Dados

## ⚠️ ATENÇÃO - OPERAÇÃO DESTRUTIVA

Este script irá **permanentemente deletar** todos os utilizadores e dados da aplicação, exceto o administrador **victor.jfaria@gmail.com**.

## Pré-requisitos

- Acesso ao painel do Supabase com permissões de administrador
- **Backup da base de dados** (caso necessário recuperar dados)
- Confirmação de que victor.jfaria@gmail.com existe na base de dados

## Passos para Executar

### 1. Aceder ao Supabase SQL Editor

1. Abra o painel do Supabase: https://app.supabase.com
2. Selecione o projeto **Chapa & Receitas MZ** (frsjyejykmucfoxqwozc)
3. No menu lateral, vá para **SQL Editor**

### 2. Executar o Script

1. Crie uma nova query no SQL Editor
2. Abra o ficheiro: [complete_data_reset.sql](file:///c:/GitRepository/chapa-receitas-app/migrations/complete_data_reset.sql)
3. Copie **todo o conteúdo** do ficheiro
4. Cole no SQL Editor do Supabase
5. Clique em **Run** (F5)

### 3. Verificar os Resultados

O script irá exibir mensagens detalhadas durante a execução:

```
══════════════════════════════════════════════════════════
STARTING COMPLETE DATA RESET
Admin email: victor.jfaria@gmail.com
══════════════════════════════════════════════════════════
✓ Step 1: Found admin user_id: [UUID]
✓ Step 2: Found admin organization_id: [UUID]
--- Deleting data from other organizations ---
✓ Deleted wallet_transactions from other orgs
✓ Deleted deliveries from other orgs
...
--- Deleting other users from auth.users ---
✓ Deleted X users from auth.users
...
══════════════════════════════════════════════════════════
RESET COMPLETE! ✅
══════════════════════════════════════════════════════════
```

### 4. Confirmar a Limpeza

Após a execução, verifique:

**Verificar utilizadores restantes:**
```sql
SELECT email, created_at FROM auth.users;
```
Deve retornar apenas: `victor.jfaria@gmail.com`

**Verificar organizações restantes:**
```sql
SELECT id, name, email FROM organizations;
```
Deve retornar apenas 1 organização

**Verificar role de admin:**
```sql
SELECT u.email, a.role 
FROM admin_users a 
JOIN auth.users u ON a.user_id = u.id;
```
Deve mostrar `victor.jfaria@gmail.com` com role `super_admin`

## O Que o Script Faz

1. ✅ Encontra o utilizador victor.jfaria@gmail.com
2. ✅ Identifica a organização do administrador
3. ✅ Deleta todos os dados de outras organizações:
   - Transações da carteira
   - Entregas
   - Contratos
   - Motoristas
   - Viaturas  
   - Custos fixos
   - Exceções de calendário
   - Pagamentos e subscrições
4. ✅ Remove todos os membros de outras organizações
5. ✅ Deleta todas as outras organizações
6. ✅ **Remove todos os outros utilizadores de auth.users**
7. ✅ Garante que victor.jfaria@gmail.com é super_admin
8. ✅ Cria/atualiza subscrição trial para o admin

## Dados que Serão Preservados

- ✅ Utilizador: victor.jfaria@gmail.com
- ✅ Organização do victor.jfaria@gmail.com
- ✅ Role de super_admin
- ✅ Subscrição trial (1 ano)
- ✅ Planos de subscrição (trial, starter, pro, enterprise)

## Em Caso de Erro

Se o script falhar:

1. Verifique se victor.jfaria@gmail.com existe em `auth.users`
2. Verifique as permissões do utilizador que está a executar o script
3. Reveja as mensagens de erro para identificar o problema
4. Se necessário, restaure o backup da base de dados

## Arquivo do Script

📄 **Localização:** [complete_data_reset.sql](file:///c:/GitRepository/chapa-receitas-app/migrations/complete_data_reset.sql)
