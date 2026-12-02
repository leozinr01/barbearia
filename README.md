# Barbearia — Sistema de Gestão

Plataforma completa de gestão de barbearia: agendamento pelo cliente, agenda para a secretaria
e administração completa (filiais, profissionais, serviços, preços, clientes, planos e faturamento).

**Stack:** React + TypeScript + Vite · Tailwind CSS · Supabase (PostgreSQL + Auth + RLS) ·
React Router · TanStack Query · React Hook Form + Zod · Lucide React · Framer Motion.

---

## 1. Pré-requisitos

- Node.js 20+ (testado com 22)
- Uma conta/projeto Supabase

## 2. Configuração

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o arquivo de ambiente e preencha:
   ```bash
   cp .env.example .env
   ```
   | Variável | Descrição |
   |---|---|
   | `VITE_SUPABASE_URL` | URL do projeto (ex.: `https://xxxx.supabase.co`) |
   | `VITE_SUPABASE_ANON_KEY` | Chave **publishable/anon** (pode ir no frontend — protegida por RLS) |
   | `VITE_SUPABASE_PROJECT_ID` | ID do projeto (apenas para `npm run gen:types`) |

   > ⚠️ A **service_role / secret key nunca** vai no `.env` do frontend nem no repositório.
   > Ela é usada apenas como *secret* de Edge Functions, no painel do Supabase.

## 3. Banco de dados (migrations)

As migrations versionadas ficam em `supabase/migrations/` e já estão aplicadas no projeto.
Para um projeto novo, aplique-as em ordem (via Supabase CLI ou o editor SQL):

| Migration | Conteúdo |
|---|---|
| `0001_foundation` | Extensões, enums, trigger de `updated_at` |
| `0002_identity_and_org` | `profiles`, `branches`, `staff_branches`, funções de RBAC, RLS |
| `0003_ensure_profile` | RPC `ensure_profile()` (cria perfil pós-login) |
| `0004_clients` | Clientes + RLS + busca |
| `0005_services` | Serviços, disponibilidade e preço por filial |
| `0006_professionals` | Profissionais, filiais e serviços que realizam |
| `0007_scheduling` | Horários, jornada, bloqueios e **agendamentos** (trava anti-conflito) |
| `0008_plans_subscriptions` | Planos, benefícios, assinaturas, `consume_benefit()` |
| `0009_payments_settings` | Pagamentos e configurações |
| `0010_seed` | Dados iniciais (filial, serviços, planos, horários) |
| `0011_hardening` | Ajustes de segurança (search_path, revogações do anon) |
| `0012_public_read` | Leitura pública (anon) de dados de marketing |
| `0013_grants` | GRANTs de tabela para anon/authenticated |

Gerar os tipos TypeScript a partir do schema:
```bash
npm run gen:types   # requer Supabase CLI logado
```

## 4. Rodando

```bash
npm run dev        # ambiente de desenvolvimento (http://localhost:5173)
npm run build      # build de produção (tsc -b + vite build)
npm run preview    # pré-visualiza o build
npm test           # testes (Vitest)
npm run typecheck  # checagem de tipos
```

## 5. Papéis de acesso (RBAC)

| Papel | Acesso |
|---|---|
| **admin** | Tudo: indicadores, filiais, profissionais, serviços, preços, planos, clientes, config |
| **secretaria** | Agenda e operação diária das filiais autorizadas (`staff_branches`) |
| **cliente** | Autoatendimento: agendar, histórico, plano, perfil |

O papel vive em `profiles.role` e é imposto no banco por **RLS** (não apenas no frontend).
Novos usuários nascem como `cliente`; admin promove secretárias/admins.

### Primeiro administrador

Como a promoção é protegida, defina o primeiro admin direto no banco (uma vez):
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'SEU_EMAIL');
```

## 6. Segurança — princípios

- **RLS em todas as tabelas**; autorização validada no banco, não no botão.
- Isolamento por filial para a secretaria; cliente só acessa os próprios dados.
- **Sem sobreposição de agendamentos**: constraint `EXCLUDE` por profissional + intervalo.
- **Controle de créditos de plano**: `consume_benefit()` valida uso por período de forma atômica.
- Nenhuma chave secreta no frontend; apenas a chave publishable (anon).

## 7. Estrutura

```
src/
├─ app/            # router + guards de rota (RBAC)
├─ components/     # brand/ layout/ ui/
├─ features/       # auth, catalog, dashboard, ... (api/hooks/schemas por domínio)
├─ lib/            # supabase client, query client, utils
├─ pages/          # telas por perfil (admin/ auth/ ...)
└─ types/          # database.types.ts (gerado) + models.ts
supabase/migrations/
```
