# 📱 Chapa & Receitas - Manual de Utilizador

## Bem-vindo ao Chapa & Receitas!

A aplicação **Chapa & Receitas** foi desenvolvida para ajudar proprietários de viaturas de transporte (chapas) em Moçambique a gerir as suas operações diárias, controlar receitas, motoristas e manutenção.

---

## 📋 Índice

1. [Primeiros Passos](#1-primeiros-passos)
2. [Dashboard (Início)](#2-dashboard-início)
3. [Entregas](#3-entregas)
4. [Viaturas e Motoristas](#4-viaturas-e-motoristas)
5. [Calendário e Escalas](#5-calendário-e-escalas)
6. [Carteira](#6-carteira)
7. [Dívidas e Acertos](#7-dívidas-e-acertos)
8. [Custos Fixos](#8-custos-fixos)
9. [Relatórios](#9-relatórios)
10. [Configurações](#10-configurações)

---

## 1. Primeiros Passos

### 1.1 Criar Conta

1. Abra a aplicação e toque em **"Criar conta"**
2. Preencha os dados:
   - **Nome completo** - O seu nome
   - **Email** - Para login
   - **Senha** - Mínimo 6 caracteres
3. Toque em **"Continuar"**

### 1.2 Adicionar Primeira Viatura

Na segunda etapa do registo:
1. **Matrícula** - Placa da viatura (ex: ABC-123M)
2. **Nome do motorista** - O motorista principal
3. **Valor diário (MZN)** - Quanto espera receber por dia
4. **Rota / Percurso** - A rota que a viatura faz
   - Nome da rota (ex: "Maputo - Matola")
   - Origem (ex: "Maputo")
   - Destino (ex: "Matola")
5. Toque em **"Criar Conta"**

> 💡 **Dica:** Pode saltar este passo e adicionar viaturas depois.

### 1.3 Login

Se já tem conta:
1. Insira o **email** e **senha**
2. Toque em **"Entrar"**

---

## 2. Dashboard (Início)

O Dashboard é a página principal da aplicação. Mostra um resumo do seu negócio.

### 2.1 Elementos do Dashboard

#### 🎯 Cartão de Contexto (Topo)
Mostra o estado do dia:
- **Sem Escala Definida** - Configure o calendário
- **Dia de Folga** - Não há entregas hoje
- **Dia do Motorista** - Receita vai para o motorista
- **Entregas Pendentes** - Quantas entregas faltam registar

#### 📊 Resumo Financeiro
- **Saldo da Carteira** - Dinheiro disponível
- **Esperado vs Recebido** - Comparação do dia

#### 📋 Atalhos Rápidos
- **Entregas** - Ir para registo de entregas
- **Calendário** - Ver escala de trabalho
- **Carteira** - Ver transações
- **Relatórios** - Ver estatísticas

#### ⚠️ Alertas
- Documentos a expirar
- Manutenções pendentes
- Dívidas dos motoristas

---

## 3. Entregas

### 3.1 Registar Entrega

1. Vá a **Entregas** (ícone 📋 na barra inferior)
2. Verá os contratos activos do dia
3. Para cada contrato, toque no cartão
4. Preencha:
   - **Valor entregue** - Quanto o motorista entregou
   - **Estado** - Completo, Parcial ou Não entregue
   - **Notas** (opcional) - Observações
5. Toque em **"Guardar"**

### 3.2 Estados de Entrega

| Estado | Descrição |
|--------|-----------|
| ✅ **Completo** | Valor igual ou superior ao esperado |
| ⚠️ **Parcial** | Valor inferior ao esperado |
| ❌ **Não entregue** | Motorista não entregou |
| 🔧 **Manutenção** | Viatura em manutenção |
| ⏸️ **Pausa** | Dia de folga/pausa |

### 3.3 Ver Histórico

- Use o calendário no topo para mudar de data
- Veja entregas anteriores por dia

---

## 4. Viaturas e Motoristas

### 4.1 Acesso

1. Toque em **Viaturas** (ícone 🚗 na barra inferior)
2. Use os separadores: **Viaturas**, **Motoristas**, **Acordos**, **Rotas**

### 4.2 Adicionar Viatura

1. No separador **Viaturas**, toque em **"+ Adicionar"**
2. Preencha:
   - **Matrícula** (obrigatório)
   - **Modelo** (opcional)
   - **Notas** (opcional)
3. Toque em **"Guardar"**

### 4.3 Adicionar Motorista

1. No separador **Motoristas**, toque em **"+ Adicionar"**
2. Preencha:
   - **Nome** (obrigatório)
   - **Telefone** (opcional)
   - **Número da carta** (opcional)
3. Toque em **"Guardar"**

### 4.4 Criar Contrato/Acordo

Um contrato liga uma viatura a um motorista.

1. No separador **Acordos**, toque em **"+ Novo Acordo"**
2. Seleccione:
   - **Viatura**
   - **Motorista**
   - **Rota** (opcional)
   - **Valor diário**
3. Toque em **"Criar Acordo"**

### 4.5 Adicionar Rota

1. No separador **Rotas**, toque em **"+ Adicionar"**
2. Preencha:
   - **Nome da rota** (ex: "Maputo - Matola")
   - **Origem**
   - **Destino**
   - **Distância (km)** (opcional)
   - **Valor diário padrão** (opcional)
3. Toque em **"Guardar"**

---

## 5. Calendário e Escalas

### 5.1 Acesso

1. Vá ao Dashboard
2. Toque em **"Calendário"** ou no cartão de contexto

### 5.2 Visualização do Calendário

O calendário mostra:
- 🟢 **Verde** - Dia do dono (receita para si)
- 🔵 **Azul** - Dia do motorista (receita para ele)
- ⚪ **Cinza** - Dia de folga

### 5.3 Configurar Escala

1. Toque no ícone ⚙️ (configurações) no calendário
2. Seleccione o contrato
3. Escolha o modo de escala:

#### Modo: Semanal Fixo
- Define dias fixos de folga e motorista
- Ex: Domingo folga, Sábado motorista

#### Modo: Personalizado (Cíclico)
- **Dias de trabalho** - Quantos dias trabalhados seguidos
- **Dias de pausa** - Quantos dias de folga
- **Dias do dono** - No ciclo de receita
- **Dias do motorista** - No ciclo de receita
- **Data de início** - Quando a escala começa

4. Toque em **"Gerar Escala"**

### 5.4 Alterar Dia Específico

1. Toque no dia no calendário
2. Seleccione a excepção:
   - Mudar para folga
   - Mudar para trabalho
   - Mudar receita para dono/motorista
3. Toque em **"Guardar"**

---

## 6. Carteira

### 6.1 Acesso

1. Dashboard → **"Carteira"**
2. Ou: Mais → **"Carteira"**

### 6.2 Visualização

A carteira mostra:
- **Saldo actual** - Dinheiro disponível
- **Receitas do mês** - Total de entradas
- **Despesas do mês** - Total de saídas
- **Lista de transações** - Histórico

### 6.3 Tipos de Transação

| Tipo | Descrição |
|------|-----------|
| 📥 **Entrega** | Dinheiro do motorista |
| 📥 **Depósito** | Entrada manual |
| 📤 **Manutenção** | Custo de reparação |
| 📤 **Combustível** | Custo de abastecimento |
| 📤 **Custo fixo** | Despesas mensais |
| 📤 **Levantamento** | Saída manual |

### 6.4 Adicionar Depósito/Levantamento

1. Toque em **"Depositar"** ou **"Levantar"**
2. Insira o **valor**
3. Adicione uma **descrição** (opcional)
4. Toque em **"Confirmar"**

---

## 7. Dívidas e Acertos

### 7.1 Acesso

Dashboard → **"Mais"** → **"Dívidas"**

### 7.2 Visualização

Mostra saldo de cada motorista:
- **Vermelho** - Motorista deve dinheiro
- **Verde** - Motorista tem crédito (pagou a mais)

### 7.3 Registar Acerto

1. Toque no motorista
2. Toque em **"Registar Acerto"**
3. Insira:
   - **Valor pago**
   - **Data**
   - **Notas** (opcional)
4. Toque em **"Guardar"**

---

## 8. Custos Fixos

### 8.1 Acesso

Dashboard → **"Mais"** → **"Custos Fixos"**

### 8.2 O que são Custos Fixos?

Despesas mensais recorrentes:
- Seguro
- Licença
- Imposto
- Lavagem
- Outros

### 8.3 Adicionar Custo Fixo

1. Toque em **"+ Adicionar"**
2. Preencha:
   - **Descrição** (ex: "Seguro ABC")
   - **Categoria** (Seguro, Licença, etc.)
   - **Valor mensal**
   - **Viatura** (se aplicável)
3. Toque em **"Guardar"**

> 💡 **Dica:** Custos fixos são automaticamente registados na carteira a cada mês.

---

## 9. Relatórios

### 9.1 Acesso

Dashboard → **"Mais"** → **"Relatórios"**

### 9.2 Tipos de Relatório

#### 📊 Resumo Mensal
- Total de entregas
- Receita do mês
- Despesas do mês
- Lucro líquido

#### 📈 Por Viatura
- Performance de cada viatura
- Comparação de receitas

#### 👤 Por Motorista
- Desempenho de cada motorista
- Taxa de cumprimento

#### 📅 Por Período
- Seleccione datas
- Veja estatísticas do período

---

## 10. Configurações

### 10.1 Acesso

Dashboard → **"Mais"** → **"Configurações"**

### 10.2 Opções Disponíveis

#### 🔔 Notificações
- Lembrete diário de entregas
- Alertas de manutenção
- Alertas de documentos

#### 👤 Perfil
- Alterar nome
- Alterar email
- Alterar senha

#### 🏢 Organização
- Nome da empresa
- Dados de contacto

#### 🚪 Sair
- Terminar sessão

---

## 💡 Dicas e Truques

### Atalhos Rápidos
- **Deslize para a esquerda** num item para ver opções (editar/eliminar)
- **Toque longo** para seleccionar múltiplos itens

### Sincronização
- A app sincroniza automaticamente com a cloud
- Dados não se perdem se mudar de telemóvel

### Backup
- Os seus dados estão seguros nos servidores Supabase
- Pode aceder de qualquer dispositivo com login

---

## ❓ Perguntas Frequentes

### P: A app funciona sem internet?
**R:** Algumas funções funcionam offline, mas é necessário internet para sincronizar dados.

### P: Posso ter mais de uma viatura?
**R:** Sim! Pode adicionar quantas viaturas quiser.

### P: Como mudo o valor diário?
**R:** Vá a Viaturas → Acordos → Toque no acordo → Editar.

### P: Perdi a minha senha, o que faço?
**R:** Na tela de login, toque em "Esqueci a senha" e siga as instruções.

---

## 📞 Suporte

Se tiver dúvidas ou problemas:
- **Email:** suporte@chapaereceitas.co.mz
- **WhatsApp:** +258 XX XXX XXXX

---

**Versão:** 1.0.0  
**Última actualização:** Dezembro 2024

---

*Obrigado por usar o Chapa & Receitas! 🚐💰*
