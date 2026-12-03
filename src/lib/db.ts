import { Pool } from "pg";
import type {
  DashboardPayload,
  DesempenhoPipelineRow,
  EquipeTechParticular,
  IndicadoresDesempenhoRow,
  OperadoraRow,
} from "./types";

declare global {
  // eslint-disable-next-line no-var
  var __rivexPgPool: Pool | undefined;
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL não configurada. Defina a variável de ambiente com a string de conexão PostgreSQL."
    );
  }

  if (!global.__rivexPgPool) {
    const useSsl =
      !/sslmode=disable/i.test(connectionString) &&
      /sslmode=require|supabase/i.test(connectionString);

    global.__rivexPgPool = new Pool({
      connectionString,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: 3,
      idleTimeoutMillis: 10000,
    });
  }
  return global.__rivexPgPool;
}

function toNum(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toNullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toIsoDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string") return v.slice(0, 10);
  return "";
}

function toIsoTimestamp(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return v;
  return "";
}

const OPERADORAS_UNIFIED_SQL = `
WITH de_para_equipes AS (
  SELECT
    dp.tech,
    LOWER(btrim(eq)) AS equipe_norm
  FROM clientes.de_para_tech dp
  CROSS JOIN LATERAL unnest(dp.equipes_discador) AS eq
  WHERE dp.tipo = 'particular'
),
clientes_dedup AS (
  SELECT
    e.tech,
    e.equipe_norm,
    c.data,
    MAX(COALESCE(c.chamadas, 0))::integer AS chamadas,
    MAX(COALESCE(c.completas, 0))::integer AS completas,
    MAX(COALESCE(c.abandonadas, 0))::integer AS abandonadas,
    MAX(COALESCE(c.agressividade, 0::double precision)) AS agressividade
  FROM resumo.vw_resumo_clientes c
  INNER JOIN de_para_equipes e
    ON LOWER(btrim(c.cliente_nome)) = e.equipe_norm
  GROUP BY e.tech, e.equipe_norm, c.data
),
clientes_summary AS (
  SELECT
    tech,
    data,
    SUM(chamadas)::integer AS chamadas,
    SUM(completas)::integer AS completas,
    SUM(abandonadas)::integer AS abandonadas,
    AVG(NULLIF(agressividade, 0::double precision)) AS agressividade
  FROM clientes_dedup
  GROUP BY tech, data
),
agentes_summary AS (
  SELECT
    e.tech,
    a.data,
    COUNT(DISTINCT a.nome_agente)::bigint AS agentes_validos
  FROM resumo.vw_resumo_agentes a
  INNER JOIN de_para_equipes e
    ON LOWER(btrim(a.cliente_nome)) = e.equipe_norm
  WHERE a.nome_agente NOT LIKE '%Gestor%'
    AND a.chamadas_agente > 4
  GROUP BY e.tech, a.data
),
operadoras_raw AS (
  SELECT
    'Venditore'::text AS operadora,
    tech,
    data,
    COALESCE(custo, 0::numeric) AS custo,
    COALESCE(minutagem, 0::numeric) AS minutagem,
    COALESCE(chamadas_tarifadas, 0)::integer AS chamadas_tarifadas
  FROM dados_operadora.venditore
  WHERE COALESCE(custo, 0::numeric) > 0::numeric
     OR COALESCE(minutagem, 0::numeric) > 0::numeric

  UNION ALL

  SELECT
    'Agitel'::text AS operadora,
    tech,
    data,
    COALESCE(custo, 0::numeric) AS custo,
    COALESCE(minutagem, 0::numeric) AS minutagem,
    0::integer AS chamadas_tarifadas
  FROM dados_operadora.dados_operadora_agitel
  WHERE COALESCE(custo, 0::numeric) > 0::numeric
     OR COALESCE(minutagem, 0::numeric) > 0::numeric
)
SELECT
  o.operadora,
  o.tech,
  COALESCE(dp.nome_exibicao, 'Uso geral') AS cliente_nome,
  (COALESCE(dp.tipo, 'geral') = 'particular') AS is_mapped,
  o.data,
  o.custo AS custo_total,
  o.minutagem AS minutagem_total,
  o.chamadas_tarifadas,
  COALESCE(c.chamadas, 0)::integer AS chamadas_totais,
  COALESCE(c.completas, 0)::integer AS chamadas_completas,
  COALESCE(c.abandonadas, 0)::integer AS chamadas_abandonadas,
  COALESCE(c.agressividade, 0::double precision) AS agressividade_configurada,
  COALESCE(a.agentes_validos, 0::bigint) AS agentes_validos,
  ROUND(o.custo * 1.0 / NULLIF(o.minutagem, 0::numeric), 4) AS custo_por_minuto,
  ROUND(o.custo * 1.0 / NULLIF(c.completas, 0)::numeric, 2) AS custo_por_completada,
  CASE
    WHEN COALESCE(dp.tipo, 'geral') = 'particular'
     AND COALESCE(a.agentes_validos, 0::bigint) > 0
    THEN ROUND(o.custo * 1.0 / a.agentes_validos::numeric, 2)
    ELSE NULL
  END AS custo_pa,
  ROUND(o.custo * 1.0 / NULLIF(c.chamadas, 0)::numeric * COALESCE(c.abandonadas, 0)::numeric, 2) AS custo_desperdicado_abandono
FROM operadoras_raw o
LEFT JOIN clientes.de_para_tech dp
  ON dp.tech = o.tech
LEFT JOIN clientes_summary c
  ON c.tech = o.tech AND c.data = o.data
LEFT JOIN agentes_summary a
  ON a.tech = o.tech AND a.data = o.data
ORDER BY o.data ASC, o.operadora ASC, o.tech ASC;
`;

export async function loadDashboardData(): Promise<DashboardPayload> {
  const pool = getPool();

  const [opRes, discRes, pipRes, deParaRes] = await Promise.all([
    pool.query(OPERADORAS_UNIFIED_SQL),
    pool.query(
      `SELECT
        tech_cliente, cliente_nome, data, chamadas, completas, recusadas,
        abandonadas, agressividade, agentes_validos,
        tentativas_por_completada, tentativas_por_recusa, tentativas_por_abandono,
        taxa_completamento, taxa_de_recusadas, taxa_de_abandono,
        media_completadas_por_agente, media_abandonadas_por_agente
      FROM resumo.vw_indicadores_desempenho
      WHERE LOWER(btrim(COALESCE(cliente_nome, ''))) NOT LIKE '%cifraconsultoria%'
      ORDER BY data ASC, cliente_nome ASC`
    ),
    pool.query(
      `SELECT
        data, pipeline_nome, duracao_segundos, status, criado_em
      FROM indicadores.desempenho_pipeline
      ORDER BY data DESC, criado_em DESC, pipeline_nome ASC`
    ),
    pool.query(
      `SELECT
        dp.tech,
        dp.nome_exibicao,
        LOWER(btrim(eq)) AS equipe_norm
      FROM clientes.de_para_tech dp
      CROSS JOIN LATERAL unnest(dp.equipes_discador) AS eq
      WHERE dp.tipo = 'particular'`
    ),
  ]);

  const equipeTechParticular: Record<string, EquipeTechParticular> = {};
  for (const r of deParaRes.rows) {
    const eq = String(r.equipe_norm ?? "").trim().toLowerCase();
    if (eq) {
      equipeTechParticular[eq] = {
        tech: toNum(r.tech),
        nome_exibicao: String(r.nome_exibicao ?? ""),
      };
    }
  }

  const operadoras: OperadoraRow[] = opRes.rows.map((r) => ({
    operadora: String(r.operadora ?? ""),
    tech: toNum(r.tech),
    cliente_nome: r.cliente_nome ?? null,
    is_mapped: Boolean(r.is_mapped),
    data: toIsoDate(r.data),
    custo_total: toNum(r.custo_total),
    minutagem_total: toNum(r.minutagem_total),
    chamadas_tarifadas: toNum(r.chamadas_tarifadas),
    chamadas_totais: toNum(r.chamadas_totais),
    chamadas_completas: toNum(r.chamadas_completas),
    chamadas_abandonadas: toNum(r.chamadas_abandonadas),
    agressividade_configurada: toNum(r.agressividade_configurada),
    agentes_validos: toNum(r.agentes_validos),
    custo_por_minuto: toNullableNum(r.custo_por_minuto),
    custo_por_completada: toNullableNum(r.custo_por_completada),
    custo_pa: toNullableNum(r.custo_pa),
    custo_desperdicado_abandono: toNullableNum(r.custo_desperdicado_abandono),
  }));

  const operadorasDisponiveis = [...new Set(operadoras.map((r) => r.operadora))].sort();

  const discadores: IndicadoresDesempenhoRow[] = discRes.rows.map((r) => ({
    tech_cliente: toNum(r.tech_cliente),
    cliente_nome: String(r.cliente_nome ?? ""),
    data: toIsoDate(r.data),
    chamadas: toNum(r.chamadas),
    completas: toNum(r.completas),
    recusadas: toNum(r.recusadas),
    abandonadas: toNum(r.abandonadas),
    agressividade: toNum(r.agressividade),
    agentes_validos: toNum(r.agentes_validos),
    tentativas_por_completada: toNullableNum(r.tentativas_por_completada),
    tentativas_por_recusa: toNullableNum(r.tentativas_por_recusa),
    tentativas_por_abandono: toNullableNum(r.tentativas_por_abandono),
    taxa_completamento: toNullableNum(r.taxa_completamento),
    taxa_de_recusadas: toNullableNum(r.taxa_de_recusadas),
    taxa_de_abandono: toNullableNum(r.taxa_de_abandono),
    media_completadas_por_agente: toNullableNum(r.media_completadas_por_agente),
    media_abandonadas_por_agente: toNullableNum(r.media_abandonadas_por_agente),
  }));

  const pipelines: DesempenhoPipelineRow[] = pipRes.rows.map((r) => ({
    data: toIsoDate(r.data),
    pipeline_nome: String(r.pipeline_nome ?? ""),
    duracao_segundos: toNum(r.duracao_segundos),
    status: String(r.status ?? ""),
    criado_em: toIsoTimestamp(r.criado_em),
  }));

  return {
    operadoras,
    operadorasDisponiveis,
    discadores,
    pipelines,
    equipeTechParticular,
    carregadoEm: new Date().toISOString(),
  };
}
