export interface OperadoraRow {
  operadora: string;
  tech: number;
  cliente_nome: string | null;
  is_mapped: boolean;
  data: string;
  custo_total: number;
  minutagem_total: number;
  chamadas_tarifadas: number;
  chamadas_totais: number;
  chamadas_completas: number;
  chamadas_abandonadas: number;
  agressividade_configurada: number;
  agentes_validos: number;
  custo_por_minuto: number | null;
  custo_por_completada: number | null;
  custo_pa: number | null;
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

export interface EquipeTechParticular {
  tech: number;
  nome_exibicao: string;
}

export interface DashboardPayload {
  operadoras: OperadoraRow[];
  operadorasDisponiveis: string[];
  discadores: IndicadoresDesempenhoRow[];
  pipelines: DesempenhoPipelineRow[];
  equipeTechParticular: Record<string, EquipeTechParticular>;
  carregadoEm: string;
}
