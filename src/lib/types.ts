export interface VenditoreRow {
  tech: number;
  cliente_nome: string | null;
  data: string;
  custo_total: number;
  minutagem_total: number;
  chamadas_totais: number;
  chamadas_completas: number;
  chamadas_abandonadas: number;
  agressividade_configurada: number;
  agentes_validos: number;
  custo_por_minuto: number | null;
  custo_por_completada: number | null;
  custo_por_agente_valido: number | null;
  duracao_media_por_chamada: number | null;
  agressividade_por_agente_valido: number | null;
  custo_por_agressividade: number | null;
  custo_desperdicado_abandono: number | null;
  chamadas_tarifadas: number;
}

export interface ResumoOperadoraRow {
  tech: number;
  cliente_nome: string | null;
  data: string;
  custo_total: number;
  minutagem_total: number;
  chamadas_totais: number;
  chamadas_completas: number;
  chamadas_abandonadas: number;
  agressividade_configurada: number;
  agentes_validos: number;
  custo_por_minuto: number | null;
  custo_por_completada: number | null;
  custo_por_agente_valido: number | null;
  duracao_media_por_chamada: number | null;
  agressividade_por_agente_valido: number | null;
  custo_por_agressividade: number | null;
  custo_desperdicado_abandono: number | null;
}

export interface IndicadoresDesempenhoRow {
  tech_cliente: number;
  cliente_nome: string;
  data: string;
  chamadas: number;
  completas: number;
  recusadas: number;
  abandonadas: number;
  agressividade: number;
  agentes_validos: number;
  tentativas_por_completada: number | null;
  tentativas_por_recusa: number | null;
  tentativas_por_abandono: number | null;
  taxa_completamento: number | null;
  taxa_de_recusadas: number | null;
  taxa_de_abandono: number | null;
  media_completadas_por_agente: number | null;
  media_abandonadas_por_agente: number | null;
}

export interface DesempenhoPipelineRow {
  data: string;
  pipeline_nome: string;
  duracao_segundos: number;
  status: string;
  criado_em: string;
}

export interface DashboardPayload {
  venditore: VenditoreRow[];
  operadoras: ResumoOperadoraRow[];
  discadores: IndicadoresDesempenhoRow[];
  pipelines: DesempenhoPipelineRow[];
  carregadoEm: string;
}
