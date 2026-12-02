import { Pool } from "pg";
import type {
  DashboardPayload,
  DesempenhoPipelineRow,
  IndicadoresDesempenhoRow,
  ResumoOperadoraRow,
  VenditoreRow,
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

export async function loadDashboardData(): Promise<DashboardPayload> {
  const pool = getPool();

  const [vendRes, opRes, discRes, pipRes] = await Promise.all([
    pool.query(
      `SELECT
        tech, cliente_nome, data, custo_total, minutagem_total,
        chamadas_totais, chamadas_completas, chamadas_abandonadas,
        agressividade_configurada, agentes_validos, custo_por_minuto,
        custo_por_completada, custo_por_agente_valido,
        duracao_media_por_chamada, agressividade_por_agente_valido,
        custo_por_agressividade, custo_desperdicado_abandono, chamadas_tarifadas
      FROM resumo.view_op_venditore
      ORDER BY data ASC, tech ASC, cliente_nome ASC`
    ),
    pool.query(
      `SELECT
        tech, cliente_nome, data, custo_total, minutagem_total,
        chamadas_totais, chamadas_completas, chamadas_abandonadas,
        agressividade_configurada, agentes_validos, custo_por_minuto,
        custo_por_completada, custo_por_agente_valido,
        duracao_media_por_chamada, agressividade_por_agente_valido,
        custo_por_agressividade, custo_desperdicado_abandono
      FROM resumo.vw_resumo_operadora
      ORDER BY data ASC, tech ASC, cliente_nome ASC`
    ),
    pool.query(
      `SELECT
        tech_cliente, cliente_nome, data, chamadas, completas, recusadas,
        abandonadas, agressividade, agentes_validos,
        tentativas_por_completada, tentativas_por_recusa, tentativas_por_abandono,
        taxa_completamento, taxa_de_recusadas, taxa_de_abandono,
        media_completadas_por_agente, media_abandonadas_por_agente
      FROM resumo.vw_indicadores_desempenho
      ORDER BY data ASC, cliente_nome ASC`
    ),
    pool.query(
      `SELECT
        data, pipeline_nome, duracao_segundos, status, criado_em
      FROM indicadores.desempenho_pipeline
      ORDER BY data DESC, criado_em DESC, pipeline_nome ASC`
    ),
  ]);

  const venditore: VenditoreRow[] = vendRes.rows.map((r) => ({
    tech: toNum(r.tech),
    cliente_nome: r.cliente_nome ?? null,
    data: toIsoDate(r.data),
    custo_total: toNum(r.custo_total),
    minutagem_total: toNum(r.minutagem_total),
    chamadas_totais: toNum(r.chamadas_totais),
    chamadas_completas: toNum(r.chamadas_completas),
    chamadas_abandonadas: toNum(r.chamadas_abandonadas),
    agressividade_configurada: toNum(r.agressividade_configurada),
    agentes_validos: toNum(r.agentes_validos),
    custo_por_minuto: toNullableNum(r.custo_por_minuto),
    custo_por_completada: toNullableNum(r.custo_por_completada),
    custo_por_agente_valido: toNullableNum(r.custo_por_agente_valido),
    duracao_media_por_chamada: toNullableNum(r.duracao_media_por_chamada),
    agressividade_por_agente_valido: toNullableNum(r.agressividade_por_agente_valido),
    custo_por_agressividade: toNullableNum(r.custo_por_agressividade),
    custo_desperdicado_abandono: toNullableNum(r.custo_desperdicado_abandono),
    chamadas_tarifadas: toNum(r.chamadas_tarifadas),
  }));

  const operadoras: ResumoOperadoraRow[] = opRes.rows.map((r) => ({
    tech: toNum(r.tech),
    cliente_nome: r.cliente_nome ?? null,
    data: toIsoDate(r.data),
    custo_total: toNum(r.custo_total),
    minutagem_total: toNum(r.minutagem_total),
    chamadas_totais: toNum(r.chamadas_totais),
    chamadas_completas: toNum(r.chamadas_completas),
    chamadas_abandonadas: toNum(r.chamadas_abandonadas),
    agressividade_configurada: toNum(r.agressividade_configurada),
    agentes_validos: toNum(r.agentes_validos),
    custo_por_minuto: toNullableNum(r.custo_por_minuto),
    custo_por_completada: toNullableNum(r.custo_por_completada),
    custo_por_agente_valido: toNullableNum(r.custo_por_agente_valido),
    duracao_media_por_chamada: toNullableNum(r.duracao_media_por_chamada),
    agressividade_por_agente_valido: toNullableNum(r.agressividade_por_agente_valido),
    custo_por_agressividade: toNullableNum(r.custo_por_agressividade),
    custo_desperdicado_abandono: toNullableNum(r.custo_desperdicado_abandono),
  }));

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
    venditore,
    operadoras,
    discadores,
    pipelines,
    carregadoEm: new Date().toISOString(),
  };
}
