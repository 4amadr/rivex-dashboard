import { Pool } from "pg";
import type {
  DashboardPayload,
  DesempenhoPipelineRow,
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
      "DATABASE_URL não configurada. Defina a variável de ambiente com a string do Supabase Session Pooler."
    );
  }

  if (!global.__rivexPgPool) {
    global.__rivexPgPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 5,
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
WITH historico_tech_counts AS (
  SELECT
    LOWER(btrim(cliente_nome)) AS nome_norm,
    tech_cliente AS tech,
    COUNT(*) AS freq
  FROM resumo.vw_resumo_clientes
  WHERE tech_cliente IS NOT NULL
    AND tech_cliente <> 0
    AND cliente_nome IS NOT NULL
    AND btrim(cliente_nome) <> ''
  GROUP BY LOWER(btrim(cliente_nome)), tech_cliente
),
historico_tech_map AS (
  SELECT DISTINCT ON (nome_norm)
    nome_norm,
    tech
  FROM historico_tech_counts
  ORDER BY nome_norm, freq DESC, tech ASC
),
clientes_com_tech AS (
  SELECT
    COALESCE(
      NULLIF(c.tech_cliente, 0),
      m.tech,
      CASE
        WHEN btrim(c.cliente_nome) ~ '^[0-9]+#[0-9]+'
        THEN (regexp_replace(substring(btrim(c.cliente_nome) FROM '^([0-9]+#[0-9]+)'), '#', '', 'g'))::integer
        ELSE 0
      END
    ) AS effective_tech,
    btrim(c.cliente_nome) AS cliente_nome,
    c.data,
    MAX(COALESCE(c.chamadas, 0))::integer AS chamadas,
    MAX(COALESCE(c.completas, 0))::integer AS completas,
    MAX(COALESCE(c.abandonadas, 0))::integer AS abandonadas,
    MAX(COALESCE(c.agressividade, 0::double precision)) AS agressividade
  FROM resumo.vw_resumo_clientes c
  LEFT JOIN historico_tech_map m
    ON LOWER(btrim(c.cliente_nome)) = m.nome_norm
  WHERE c.cliente_nome IS NOT NULL AND btrim(c.cliente_nome) <> ''
  GROUP BY 1, 2, 3
),
clientes_summary AS (
  SELECT
    effective_tech AS tech,
    data,
    SUM(chamadas)::integer AS chamadas,
    SUM(completas)::integer AS completas,
    SUM(abandonadas)::integer AS abandonadas,
    AVG(NULLIF(agressividade, 0::double precision)) AS agressividade
  FROM clientes_com_tech
  WHERE effective_tech IS NOT NULL AND effective_tech <> 0
  GROUP BY effective_tech, data
),
tech_label_ativos AS (
  SELECT
    effective_tech AS tech,
    string_agg(DISTINCT cliente_nome, ', ' ORDER BY cliente_nome) AS cliente_nome
  FROM clientes_com_tech
  WHERE effective_tech IS NOT NULL
    AND effective_tech <> 0
    AND chamadas > 0
  GROUP BY effective_tech
),
tech_label_todos AS (
  SELECT
    effective_tech AS tech,
    string_agg(DISTINCT cliente_nome, ', ' ORDER BY cliente_nome) AS cliente_nome
  FROM clientes_com_tech
  WHERE effective_tech IS NOT NULL AND effective_tech <> 0
  GROUP BY effective_tech
),
tech_label_canonico AS (
  SELECT
    t.tech,
    COALESCE(a.cliente_nome, t.cliente_nome) AS cliente_nome
  FROM tech_label_todos t
  LEFT JOIN tech_label_ativos a ON a.tech = t.tech
),
agentes_summary AS (
  SELECT
    COALESCE(
      NULLIF(a.tech, 0),
      m.tech,
      CASE
        WHEN btrim(a.cliente_nome) ~ '^[0-9]+#[0-9]+'
        THEN (regexp_replace(substring(btrim(a.cliente_nome) FROM '^([0-9]+#[0-9]+)'), '#', '', 'g'))::integer
        ELSE 0
      END
    ) AS tech,
    a.data,
    COUNT(DISTINCT a.nome_agente)::bigint AS agentes_validos
  FROM resumo.vw_resumo_agentes a
  LEFT JOIN historico_tech_map m
    ON LOWER(btrim(a.cliente_nome)) = m.nome_norm
  WHERE a.nome_agente NOT LIKE '%Gestor%'
    AND a.chamadas_agente > 4
  GROUP BY 1, 2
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
  lc.cliente_nome,
  (lc.cliente_nome IS NOT NULL) AS is_mapped,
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
    WHEN lc.cliente_nome IS NOT NULL
     AND COALESCE(a.agentes_validos, 0::bigint) > 0
    THEN ROUND(o.custo * 1.0 / a.agentes_validos::numeric, 2)
    ELSE NULL
  END AS custo_pa,
  ROUND(o.custo * 1.0 / NULLIF(c.chamadas, 0)::numeric * COALESCE(c.abandonadas, 0)::numeric, 2) AS custo_desperdicado_abandono
FROM operadoras_raw o
LEFT JOIN clientes_summary c
  ON o.tech = c.tech AND o.data = c.data AND o.tech <> 0
LEFT JOIN tech_label_canonico lc
  ON o.tech = lc.tech AND o.tech <> 0
LEFT JOIN agentes_summary a
  ON o.tech = a.tech AND o.data = a.data AND o.tech <> 0
WHERE LOWER(COALESCE(lc.cliente_nome, '')) NOT LIKE '%cifraconsultoria%'
ORDER BY o.data ASC, o.operadora ASC, o.tech ASC;
`;

export async function loadDashboardData(): Promise<DashboardPayload> {
  const pool = getPool();

  const [opRes, discRes, pipRes] = await Promise.all([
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
  ]);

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
    carregadoEm: new Date().toISOString(),
  };
}
