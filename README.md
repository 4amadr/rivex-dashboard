# Rivex Dashboard (Next.js + Supabase + Vercel)

Dashboard web conectado ao banco **Supabase** (`resumo.view_op_venditore`, `resumo.vw_resumo_operadora`, `resumo.vw_indicadores_desempenho` e `indicadores.desempenho_pipeline`), exibindo:

- **Venditore:** consumo por `tech` e cliente, chamadas tarifadas, minutagem, custo por minuto e deduplicação automática por `(data, tech)`.
- **Operadoras:** visão consolidada de consumo e eficiência de operadoras (`tech <> 0`).
- **Discadores:** indicadores diários por cliente (`chamadas`, `completas`, `recusadas`, `abandonadas`, taxa de completamento/abandono e agentes válidos).
- **Pipelines:** status e duração das execuções diárias (`callix`, `ipbox`, `vonix`, `venditore`).

## Desenvolvimento Local

1. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL` com a string do **Session Pooler** do Supabase:
   ```env
   DATABASE_URL=postgresql://postgres.oodsvuquyfsgjttdfusy:[SENHA]@aws-2-us-east-1.pooler.supabase.com:5432/postgres
   ```
2. Instale e execute:
   ```bash
   npm install
   npm run dev
   ```

## Deploy na Vercel

1. Suba este diretório para um novo repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Em **Environment Variables**, adicione apenas:
   - `DATABASE_URL` = string de conexão do **Session Pooler** do Supabase.
4. Clique em **Deploy**.
