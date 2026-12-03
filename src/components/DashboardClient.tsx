"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  PhoneCall,
  RefreshCw,
  Server,
  Users,
} from "lucide-react";
import type {
  DashboardPayload,
  EquipeTechParticular,
  IndicadoresDesempenhoRow,
  OperadoraRow,
} from "@/lib/types";

type TabId = "operadoras" | "discador" | "operadores";

interface Props {
  initialData: DashboardPayload;
}

const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const fmtBRL4 = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })}`;

const fmtNum = (v: number, digits = 0) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

const fmtPct = (v: number) =>
  `${(v * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;

const fmtDateBR = (iso: string) => {
  if (!iso || iso.length < 10) return iso;
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

const fmtDateShort = (iso: string) => {
  if (!iso || iso.length < 10) return iso;
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}`;
};

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function fmtMonthLabel(ym: string): string {
  if (!ym || ym === "ALL" || ym.length < 7) return "Todos os meses";
  const [y, m] = ym.split("-");
  const idx = Number(m) - 1;
  const nome = MESES_PT[idx] ?? m;
  return `${nome}/${y}`;
}

function getMonthKey(isoDate: string): string {
  return isoDate && isoDate.length >= 7 ? isoDate.slice(0, 7) : "";
}

function extractMonths(dates: string[]): string[] {
  const set = new Set<string>();
  for (const d of dates) {
    const mk = getMonthKey(d);
    if (mk) set.add(mk);
  }
  return [...set].sort().reverse();
}

function getTechDescription(
  _tech: number | string,
  fallback?: string | null
): string {
  if (fallback && fallback.trim()) {
    return fallback.trim();
  }
  return "Uso geral";
}

function formatTechWithLabel(
  tech: number | string,
  fallback?: string | null,
  isMapped?: boolean
): string {
  const tipoTag =
    isMapped === true ? "Particular" : isMapped === false ? "Geral" : "";
  const desc = getTechDescription(tech, fallback);
  return tipoTag ? `tech ${tech} (${desc} · ${tipoTag})` : `tech ${tech} (${desc})`;
}

function KpiCard({
  label,
  value,
  sub,
  dotColor,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: string;
  dotColor: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 flex flex-col justify-between min-w-0 ${
        highlight
          ? "border-amber-500/40 bg-amber-950/20"
          : "border-slate-800 bg-slate-900/90"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-400 truncate">
          {label}
        </span>
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
      </div>
      <div className="text-lg sm:text-xl font-semibold text-slate-100 tabular-nums mt-1.5 truncate">
        {value}
      </div>
      <div className="text-xs text-slate-400 tabular-nums mt-1 truncate">
        {sub}
      </div>
    </div>
  );
}

interface GenericChartPoint {
  data: string;
  value: number;
  tooltipLines: { label: string; value: string; accent?: string }[];
}

function InteractiveBarChart({
  title,
  subtitle,
  monthTotalLabel,
  monthTotalValue,
  points,
  color,
  formatY,
  formatValue,
  metricSelector,
}: {
  title: string;
  subtitle: string;
  monthTotalLabel: string;
  monthTotalValue: string;
  points: GenericChartPoint[];
  color: string;
  formatY: (v: number) => string;
  formatValue: (v: number) => string;
  metricSelector?: React.ReactNode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 text-center text-xs text-slate-400">
        Nenhum dado com consumo/movimento disponível para o filtro selecionado.
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const maxVal = Math.max(...values, 0.0001);
  const nonZero = values.filter((v) => v > 0);
  const avgVal =
    nonZero.length > 0
      ? nonZero.reduce((a, b) => a + b, 0) / nonZero.length
      : 0;

  const width = Math.max(680, points.length * 36 + 96);
  const height = 240;
  const padL = 78;
  const padR = 24;
  const padT = 22;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const step = plotW / points.length;
  const barW = Math.max(12, Math.min(28, step * 0.62));

  const safeIdx =
    hoveredIdx !== null && hoveredIdx < points.length ? hoveredIdx : null;
  const activePoint =
    safeIdx !== null ? points[safeIdx] : points[points.length - 1];
  const prevPoint =
    safeIdx !== null && safeIdx > 0 ? points[safeIdx - 1] : null;
  const deltaPct =
    prevPoint && prevPoint.value > 0
      ? ((activePoint.value - prevPoint.value) / prevPoint.value) * 100
      : null;

  const avgY = padT + plotH * (1 - avgVal / maxVal);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-right">
            <div className="text-[11px] text-sky-300/90">{monthTotalLabel}</div>
            <div className="text-sm font-semibold text-sky-200 tabular-nums">
              {monthTotalValue}
            </div>
          </div>
          {metricSelector}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <div className="min-w-[560px] relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto block"
            role="img"
            aria-label={title}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {[0, 1, 2, 3, 4].map((i) => {
              const y = padT + (plotH * i) / 4;
              const val = maxVal * (1 - i / 4);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray="3,3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="11"
                  >
                    {formatY(val)}
                  </text>
                </g>
              );
            })}

            {points.map((p, idx) => {
              const bh = p.value > 0 ? Math.max(3, (p.value / maxVal) * plotH) : 0;
              const x = padL + idx * step + (step - barW) / 2;
              const y = padT + plotH - bh;
              const isHovered = safeIdx === idx;
              const showLabel =
                points.length <= 18 || idx % 2 === 0 || idx === points.length - 1;
              return (
                <g
                  key={p.data}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={padL + idx * step}
                    y={padT}
                    width={step}
                    height={plotH}
                    fill="transparent"
                  />
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={bh}
                    rx={3}
                    fill={color}
                    opacity={safeIdx === null || isHovered ? 1 : 0.45}
                  />
                  {isHovered && (
                    <text
                      x={x + barW / 2}
                      y={Math.max(padT - 4, y - 6)}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {formatValue(p.value)}
                    </text>
                  )}
                  {showLabel && (
                    <text
                      x={x + barW / 2}
                      y={height - 10}
                      textAnchor="middle"
                      fill={isHovered ? "#f8fafc" : "#94a3b8"}
                      fontSize="11"
                      fontWeight={isHovered ? "600" : "400"}
                    >
                      {fmtDateShort(p.data)}
                    </text>
                  )}
                </g>
              );
            })}

            {avgVal > 0 && (
              <line
                x1={padL}
                y1={avgY}
                x2={width - padR}
                y2={avgY}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="5,4"
              />
            )}
          </svg>
        </div>
      </div>

      <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 tabular-nums">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-slate-100">
            {safeIdx !== null ? "Dia selecionado:" : "Último dia:"}{" "}
            {fmtDateBR(activePoint.data)}
          </span>
          {deltaPct !== null && (
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
                deltaPct >= 0
                  ? "bg-amber-500/15 text-amber-300"
                  : "bg-emerald-500/15 text-emerald-300"
              }`}
            >
              {deltaPct >= 0 ? "+" : ""}
              {fmtNum(deltaPct, 1)}% vs dia útil ant.
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {activePoint.tooltipLines.map((line) => (
            <span key={line.label}>
              {line.label}:{" "}
              <strong className={line.accent ?? "text-slate-100"}>
                {line.value}
              </strong>
            </span>
          ))}
          <span>
            Média diária:{" "}
            <strong className="text-amber-300">{formatValue(avgVal)}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ABA 1: OPERADORAS
 * ==========================================================================*/
type OpChartMetric = "custo" | "custoPa" | "minutagem" | "tarifadas";

function OperadorasPanel({ rows }: { rows: OperadoraRow[] }) {
  const [selectedOp, setSelectedOp] = useState<"ALL" | "Venditore" | "Voros">(
    "Venditore"
  );

  const opScopedRows = useMemo(() => {
    if (selectedOp === "ALL") return rows;
    return rows.filter(
      (r) => r.operadora.toLowerCase() === selectedOp.toLowerCase()
    );
  }, [rows, selectedOp]);

  const months = useMemo(
    () => extractMonths(rows.map((r) => r.data)),
    [rows]
  );
  const [monthFilter, setMonthFilter] = useState<string>(months[0] ?? "ALL");
  const [techFilter, setTechFilter] = useState<string>("ALL");
  const [chartMetric, setChartMetric] = useState<OpChartMetric>("custo");
  const [search, setSearch] = useState("");

  const techs = useMemo(() => {
    const map = new Map<
      string,
      { tech: string; label: string | null; isMapped: boolean }
    >();
    for (const r of opScopedRows) {
      const k = String(r.tech);
      const prev = map.get(k);
      if (!prev || (!prev.label && r.cliente_nome) || (!prev.isMapped && r.is_mapped)) {
        map.set(k, {
          tech: k,
          label: r.cliente_nome,
          isMapped: r.is_mapped,
        });
      }
    }
    return [...map.values()].sort((a, b) => Number(a.tech) - Number(b.tech));
  }, [opScopedRows]);

  const selectedTechMeta = useMemo(
    () => techs.find((t) => t.tech === techFilter) ?? null,
    [techs, techFilter]
  );

  // Tech particular = mostra Custo PA; Tech geral = oculta Custo PA e mostra KPIs gerais
  const isTechParticular =
    techFilter !== "ALL" && selectedTechMeta?.isMapped === true;
  const isTechGeral =
    techFilter !== "ALL" && selectedTechMeta?.isMapped === false;

  const filtered = useMemo(() => {
    return opScopedRows.filter((r) => {
      const matchMonth =
        monthFilter === "ALL" || getMonthKey(r.data) === monthFilter;
      const matchTech = techFilter === "ALL" || String(r.tech) === techFilter;
      return matchMonth && matchTech;
    });
  }, [opScopedRows, monthFilter, techFilter]);

  const agg = useMemo(() => {
    let custo = 0;
    let minutagem = 0;
    let tarifadas = 0;
    let chamadas = 0;
    let completas = 0;
    let abandonadas = 0;
    let custoAbandono = 0;
    let paCustoSum = 0;
    let paAgentesSum = 0;
    let paRows = 0;
    const diasUteis = new Set<string>();
    const techSet = new Set<number>();

    for (const r of filtered) {
      if (r.custo_total > 0) diasUteis.add(r.data);
      techSet.add(r.tech);
      custo += r.custo_total;
      minutagem += r.minutagem_total;
      tarifadas += r.chamadas_tarifadas;
      chamadas += r.chamadas_totais;
      completas += r.chamadas_completas;
      abandonadas += r.chamadas_abandonadas;
      custoAbandono += r.custo_desperdicado_abandono ?? 0;
      if (r.is_mapped && r.agentes_validos > 0) {
        paCustoSum += r.custo_total;
        paAgentesSum += r.agentes_validos;
        paRows += 1;
      }
    }

    const baseChamadas = tarifadas > 0 ? tarifadas : chamadas;
    const minutagemMediaChamada =
      baseChamadas > 0 ? minutagem / baseChamadas : 0;

    return {
      custo,
      minutagem,
      tarifadas,
      chamadas,
      completas,
      abandonadas,
      cpm: minutagem > 0 ? custo / minutagem : 0,
      custoAbandono,
      minutagemMediaChamada,
      custoPa: paAgentesSum > 0 ? paCustoSum / paAgentesSum : null,
      paAgentesSum,
      paRows,
      diasUteis: diasUteis.size,
      techs: techSet.size,
    };
  }, [filtered]);

  // Apenas dias úteis com consumo != 0 (custo > 0)
  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      {
        custo: number;
        minutagem: number;
        tarifadas: number;
        chamadas: number;
        paCusto: number;
        paAgentes: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.data) ?? {
        custo: 0,
        minutagem: 0,
        tarifadas: 0,
        chamadas: 0,
        paCusto: 0,
        paAgentes: 0,
      };
      cur.custo += r.custo_total;
      cur.minutagem += r.minutagem_total;
      cur.tarifadas += r.chamadas_tarifadas;
      cur.chamadas += r.chamadas_totais;
      if (r.is_mapped && r.agentes_validos > 0) {
        cur.paCusto += r.custo_total;
        cur.paAgentes += r.agentes_validos;
      }
      map.set(r.data, cur);
    }

    return [...map.entries()]
      .filter(([, v]) => v.custo > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([data, v]) => {
        const cpm = v.minutagem > 0 ? v.custo / v.minutagem : 0;
        const custoPa = v.paAgentes > 0 ? v.paCusto / v.paAgentes : 0;
        return {
          data,
          custo: v.custo,
          custoPa,
          minutagem: v.minutagem,
          tarifadas: v.tarifadas,
          cpm,
          paAgentes: v.paAgentes,
        };
      });
  }, [filtered]);

  const activeOpMetric: OpChartMetric =
    isTechGeral && chartMetric === "custoPa" ? "custo" : chartMetric;

  const chartPoints: GenericChartPoint[] = useMemo(() => {
    return dailySeries.map((d) => {
      const value =
        activeOpMetric === "custo"
          ? d.custo
          : activeOpMetric === "custoPa"
          ? d.custoPa
          : activeOpMetric === "minutagem"
          ? d.minutagem
          : d.tarifadas;
      const lines: { label: string; value: string; accent?: string }[] = [
        { label: "Custo", value: fmtBRL(d.custo), accent: "text-sky-300" },
        { label: "Minutagem", value: `${fmtNum(d.minutagem, 1)} min` },
        { label: "Tarifadas", value: fmtNum(d.tarifadas) },
        { label: "CPM", value: fmtBRL4(d.cpm) },
      ];
      if (!isTechGeral && d.custoPa > 0) {
        lines.push({
          label: "Custo PA",
          value: `${fmtBRL(d.custoPa)}/PA (${d.paAgentes} op.)`,
          accent: "text-amber-300",
        });
      }
      return { data: d.data, value, tooltipLines: lines };
    });
  }, [dailySeries, activeOpMetric, isTechGeral]);

  const techRank = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        operadora: string;
        tech: number;
        isMapped: boolean;
        custo: number;
        minutagem: number;
        paCusto: number;
        paAgentes: number;
        clients: Set<string>;
      }
    >();
    for (const r of filtered) {
      const key = `${r.operadora}|${r.tech}`;
      const entry = map.get(key) ?? {
        key,
        operadora: r.operadora,
        tech: r.tech,
        isMapped: r.is_mapped,
        custo: 0,
        minutagem: 0,
        paCusto: 0,
        paAgentes: 0,
        clients: new Set<string>(),
      };
      if (r.cliente_nome) entry.clients.add(r.cliente_nome);
      entry.custo += r.custo_total;
      entry.minutagem += r.minutagem_total;
      if (r.is_mapped && r.agentes_validos > 0) {
        entry.paCusto += r.custo_total;
        entry.paAgentes += r.agentes_validos;
      }
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => b.custo - a.custo);
  }, [filtered]);

  const searchedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filtered
      .filter((r) => {
        if (!q) return true;
        const techLabel = formatTechWithLabel(
          r.tech,
          r.cliente_nome,
          r.is_mapped
        ).toLowerCase();
        return (
          r.data.includes(q) ||
          fmtDateBR(r.data).includes(q) ||
          r.operadora.toLowerCase().includes(q) ||
          String(r.tech).includes(q) ||
          techLabel.includes(q)
        );
      })
      .slice()
      .reverse();
  }, [filtered, search]);

  const exportCsv = () => {
    const header = [
      "data",
      "operadora",
      "tech",
      "tipo_tech",
      "tech_descricao",
      "custo_total",
      "minutagem_total",
      "chamadas_tarifadas",
      "cpm",
      "minutagem_media_chamada",
      "custo_abandono",
      "operadores_validos",
      "custo_pa",
    ];
    const csv = [
      header.join(";"),
      ...filtered.map((r) => {
        const minMed =
          r.chamadas_tarifadas > 0
            ? (r.minutagem_total / r.chamadas_tarifadas).toFixed(4)
            : "";
        return [
          r.data,
          r.operadora,
          r.tech,
          r.is_mapped ? "particular" : "geral",
          `"${getTechDescription(r.tech, r.cliente_nome)}"`,
          r.custo_total,
          r.minutagem_total,
          r.chamadas_tarifadas,
          r.custo_por_minuto ?? "",
          minMed,
          r.custo_desperdicado_abandono ?? "",
          r.agentes_validos,
          r.is_mapped ? r.custo_pa ?? "" : "",
        ].join(";");
      }),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rivex_operadoras_${selectedOp.toLowerCase()}_${monthFilter}.csv`;
    a.click();
  };

  const monthTotalChartValue =
    activeOpMetric === "custo"
      ? fmtBRL(agg.custo)
      : activeOpMetric === "custoPa"
      ? agg.custoPa !== null
        ? `${fmtBRL(agg.custoPa)}/PA`
        : "—"
      : activeOpMetric === "minutagem"
      ? `${fmtNum(agg.minutagem, 1)} min`
      : fmtNum(agg.tarifadas);

  const monthTotalChartLabel =
    activeOpMetric === "custo"
      ? `Total do mês (${fmtMonthLabel(monthFilter)})`
      : activeOpMetric === "custoPa"
      ? `Custo PA no mês (${fmtMonthLabel(monthFilter)})`
      : activeOpMetric === "minutagem"
      ? `Minutagem no mês (${fmtMonthLabel(monthFilter)})`
      : `Tarifadas no mês (${fmtMonthLabel(monthFilter)})`;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Operadora:
            </span>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              {(
                [
                  { id: "ALL", label: "Todas", badge: null },
                  { id: "Venditore", label: "Venditore", badge: null },
                  { id: "Voros", label: "Voros", badge: "Em breve" },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => {
                    setSelectedOp(op.id);
                    setTechFilter("ALL");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition ${
                    selectedOp === op.id
                      ? "bg-sky-500 text-slate-950"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span>{op.label}</span>
                  {op.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        selectedOp === op.id
                          ? "bg-slate-950/20 text-slate-950"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {op.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-2 border-t border-slate-800/80">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Mês</label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            >
              <option value="ALL">Todos os meses ({months.length})</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {fmtMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label className="block text-xs text-slate-400 mb-1">Tech</label>
              <select
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
              >
                <option value="ALL">Todas as techs ({techs.length})</option>
                {techs.map(({ tech, label, isMapped }) => (
                  <option key={tech} value={tech}>
                    {formatTechWithLabel(tech, label, isMapped)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setMonthFilter(months[0] ?? "ALL");
                setTechFilter("ALL");
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 shrink-0"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>

      {selectedOp === "Voros" ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-8 text-center space-y-2">
          <div className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Implantação futura
          </div>
          <h3 className="text-sm font-semibold text-slate-100">
            Operadora Voros ainda não implantada
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Assim que a pipeline de coleta da Voros for ativada no banco local,
            os dados de custo, minutagem, CPM e Custo PA aparecerão
            automaticamente aqui.
          </p>
        </div>
      ) : (
        <>
          {techFilter !== "ALL" && (
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-medium border ${
                  isTechParticular
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : "bg-sky-500/15 text-sky-300 border-sky-500/30"
                }`}
              >
                {isTechParticular
                  ? `Tech Particular · ${getTechDescription(
                      techFilter,
                      selectedTechMeta?.label
                    )} (Custo PA habilitado)`
                  : `Tech Geral · ${getTechDescription(
                      techFilter,
                      selectedTechMeta?.label
                    )} (Visão de consumo geral)`}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <KpiCard
              label="Custo Total (Mês)"
              value={fmtBRL(agg.custo)}
              sub={
                agg.diasUteis > 0
                  ? `${fmtBRL(agg.custo / agg.diasUteis)}/dia útil · ${agg.diasUteis} dias`
                  : "Sem consumo"
              }
              dotColor="bg-sky-400"
            />
            {!isTechGeral && (
              <KpiCard
                label={
                  isTechParticular ? "Custo PA (Particular)" : "Custo PA (Mapeadas)"
                }
                value={agg.custoPa !== null ? `${fmtBRL(agg.custoPa)}/PA` : "—"}
                sub={
                  agg.paRows > 0
                    ? `${fmtNum(agg.paAgentesSum)} op.-dia em ${agg.paRows} reg.`
                    : "Sem operadores válidos no filtro"
                }
                dotColor="bg-amber-400"
                highlight={isTechParticular}
              />
            )}
            <KpiCard
              label="Minutagem Total"
              value={`${fmtNum(agg.minutagem, 1)} min`}
              sub={`${fmtNum(agg.minutagem / 60, 1)} horas tarifadas`}
              dotColor="bg-emerald-400"
            />
            <KpiCard
              label="Chamadas Tarifadas"
              value={fmtNum(agg.tarifadas)}
              sub={
                agg.chamadas > 0
                  ? `Discador: ${fmtNum(agg.chamadas)} chamadas`
                  : `${fmtNum(filtered.length)} registros`
              }
              dotColor="bg-violet-400"
            />
            <KpiCard
              label="CPM (Custo / Minuto)"
              value={fmtBRL4(agg.cpm)}
              sub={`${agg.techs} tech(s) no filtro`}
              dotColor="bg-indigo-400"
            />
            <KpiCard
              label="Custo de Abandono"
              value={fmtBRL(agg.custoAbandono)}
              sub={
                agg.abandonadas > 0
                  ? `${fmtNum(agg.abandonadas)} abandonadas mapeadas`
                  : "Sem abandonos vinculados"
              }
              dotColor="bg-rose-400"
            />
            <KpiCard
              label="Minutagem Média / Chamada"
              value={`${fmtNum(agg.minutagemMediaChamada, 2)} min`}
              sub={`${fmtNum(agg.minutagemMediaChamada * 60, 0)} seg/chamada`}
              dotColor="bg-teal-400"
            />
          </div>

          <InteractiveBarChart
            title="Custo Total por Dia Útil (consumo > 0)"
            subtitle="Variação diária excluindo dias sem consumo · Passe o mouse sobre as barras para ver os valores do dia"
            monthTotalLabel={monthTotalChartLabel}
            monthTotalValue={monthTotalChartValue}
            points={chartPoints}
            color={
              activeOpMetric === "custo"
                ? "#38bdf8"
                : activeOpMetric === "custoPa"
                ? "#f59e0b"
                : activeOpMetric === "minutagem"
                ? "#34d399"
                : "#a78bfa"
            }
            formatY={(v) =>
              activeOpMetric === "custo" || activeOpMetric === "custoPa"
                ? fmtBRL(v)
                : fmtNum(v, 0)
            }
            formatValue={(v) =>
              activeOpMetric === "custo"
                ? fmtBRL(v)
                : activeOpMetric === "custoPa"
                ? `${fmtBRL(v)}/PA`
                : activeOpMetric === "minutagem"
                ? `${fmtNum(v, 1)} min`
                : fmtNum(v, 0)
            }
            metricSelector={
              <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setChartMetric("custo")}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    activeOpMetric === "custo"
                      ? "bg-sky-500 text-slate-950"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Custo
                </button>
                {!isTechGeral && (
                  <button
                    type="button"
                    onClick={() => setChartMetric("custoPa")}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${
                      activeOpMetric === "custoPa"
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Custo PA
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setChartMetric("minutagem")}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    activeOpMetric === "minutagem"
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Minutagem
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("tarifadas")}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    activeOpMetric === "tarifadas"
                      ? "bg-violet-400 text-slate-950"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Tarifadas
                </button>
              </div>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Ranking por Tech
                </h3>
                <p className="text-xs text-slate-400">
                  Clique em uma tech para alternar a visão Particular / Geral
                </p>
              </div>
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {techRank.map((t) => {
                  const maxCusto = techRank[0]?.custo || 1;
                  const widthPct = Math.max(3, (t.custo / maxCusto) * 100);
                  const active = techFilter === String(t.tech);
                  const techCustoPa =
                    t.paAgentes > 0 ? t.paCusto / t.paAgentes : null;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() =>
                        setTechFilter((prev) =>
                          prev === String(t.tech) ? "ALL" : String(t.tech)
                        )
                      }
                      className={`w-full text-left p-2 rounded-lg transition ${
                        active ? "bg-slate-800" : "hover:bg-slate-950"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span className="truncate">
                          <span className="font-mono font-semibold text-slate-100">
                            {t.tech}
                          </span>
                          <span
                            className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] ${
                              t.isMapped
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {t.isMapped ? "Particular" : "Geral"}
                          </span>
                          <span className="text-slate-400 ml-1.5">
                            {getTechDescription(
                              t.tech,
                              t.clients.size > 0 ? [...t.clients].join(", ") : null
                            )}
                          </span>
                        </span>
                        <span className="tabular-nums font-semibold text-slate-100 shrink-0">
                          {fmtBRL(t.custo)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 tabular-nums">
                        <span>{fmtNum(t.minutagem, 0)} min</span>
                        <span className="text-amber-300">
                          {t.isMapped
                            ? techCustoPa !== null
                              ? `Custo PA: ${fmtBRL(techCustoPa)}`
                              : "Sem PA no mês"
                            : "Uso geral"}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-400"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
                {techRank.length === 0 && (
                  <p className="text-xs text-slate-400">Sem registros.</p>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Detalhamento Diário de Operadoras
                  </h3>
                  <p className="text-xs text-slate-400">
                    Exibindo {searchedRows.length} registros ·{" "}
                    {fmtMonthLabel(monthFilter)}
                  </p>
                </div>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar data, operadora ou tech..."
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100 w-full sm:w-64"
                />
              </div>
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Data</th>
                      <th className="py-2.5 px-3 font-medium">Tech</th>
                      <th className="py-2.5 px-3 font-medium text-right">Custo</th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        Minutagem
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        Tarifadas
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">CPM</th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        Min/Cham.
                      </th>
                      {!isTechGeral && (
                        <th className="py-2.5 px-3 font-medium text-right">
                          Custo PA
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 tabular-nums">
                    {searchedRows.slice(0, 250).map((r, i) => {
                      const minMed =
                        r.chamadas_tarifadas > 0
                          ? r.minutagem_total / r.chamadas_tarifadas
                          : null;
                      return (
                        <tr
                          key={`${r.data}-${r.operadora}-${r.tech}-${i}`}
                          className="hover:bg-slate-950/70"
                        >
                          <td className="py-2 px-3 font-mono">
                            {fmtDateBR(r.data)}
                          </td>
                          <td className="py-2 px-3 max-w-[240px] truncate">
                            <span className="font-mono font-semibold text-slate-200">
                              {r.tech}
                            </span>{" "}
                            <span className="text-slate-400">
                              ({getTechDescription(r.tech, r.cliente_nome)})
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-slate-100">
                            {fmtBRL(r.custo_total)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {fmtNum(r.minutagem_total, 1)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {fmtNum(r.chamadas_tarifadas)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {r.custo_por_minuto !== null
                              ? fmtBRL4(r.custo_por_minuto)
                              : "—"}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {minMed !== null ? `${fmtNum(minMed, 2)} m` : "—"}
                          </td>
                          {!isTechGeral && (
                            <td className="py-2 px-3 text-right font-semibold text-amber-300">
                              {r.is_mapped && r.custo_pa !== null
                                ? fmtBRL(r.custo_pa)
                                : "—"}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {searchedRows.length === 0 && (
                      <tr>
                        <td
                          colSpan={isTechGeral ? 7 : 8}
                          className="py-8 text-center text-slate-400"
                        >
                          Nenhum registro encontrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================================
 * ABA 2: DADOS DISCADOR
 * ==========================================================================*/
type DiscadorChartMetric = "taxaCompl" | "taxaRecusa" | "taxaAband";

function DadosDiscadorPanel({
  rows,
  operadoras,
  equipeTechParticular,
}: {
  rows: IndicadoresDesempenhoRow[];
  operadoras: OperadoraRow[];
  equipeTechParticular: Record<string, EquipeTechParticular>;
}) {
  const months = useMemo(
    () => extractMonths(rows.map((r) => r.data)),
    [rows]
  );
  const [monthFilter, setMonthFilter] = useState<string>(months[0] ?? "ALL");
  const [clientFilter, setClientFilter] = useState<string>("ALL");
  const [chartMetric, setChartMetric] =
    useState<DiscadorChartMetric>("taxaCompl");

  const clients = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.cliente_nome) set.add(r.cliente_nome);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [rows]);

  const selectedClientParticular = useMemo(() => {
    if (clientFilter === "ALL") return null;
    return equipeTechParticular[clientFilter.trim().toLowerCase()] ?? null;
  }, [clientFilter, equipeTechParticular]);

  const monthRows = useMemo(
    () =>
      rows.filter(
        (r) => monthFilter === "ALL" || getMonthKey(r.data) === monthFilter
      ),
    [rows, monthFilter]
  );

  const filtered = useMemo(() => {
    return monthRows.filter(
      (r) => clientFilter === "ALL" || r.cliente_nome === clientFilter
    );
  }, [monthRows, clientFilter]);

  // Custo de abandono: particular (da tech) vs geral (custo médio por abandono)
  const custoAbandonoInfo = useMemo(() => {
    const opMonth = operadoras.filter(
      (o) => monthFilter === "ALL" || getMonthKey(o.data) === monthFilter
    );

    // 1. Se o cliente selecionado tem tech particular -> custo real relacionado à tech
    if (selectedClientParticular) {
      const opTech = opMonth.filter(
        (o) => o.tech === selectedClientParticular.tech
      );
      const custoAbandonoTech = opTech.reduce(
        (acc, o) => acc + (o.custo_desperdicado_abandono ?? 0),
        0
      );
      const custoTotalTech = opTech.reduce((acc, o) => acc + o.custo_total, 0);
      const chamadasTotalTech = opTech.reduce(
        (acc, o) => acc + o.chamadas_totais,
        0
      );
      const abandonadasFiltered = filtered.reduce(
        (acc, r) => acc + r.abandonadas,
        0
      );
      const valor =
        custoAbandonoTech > 0
          ? custoAbandonoTech
          : chamadasTotalTech > 0
          ? (custoTotalTech / chamadasTotalTech) * abandonadasFiltered
          : 0;

      return {
        isParticular: true,
        label: "Custo por Abandono",
        value: valor,
        sub: `Tech particular ${selectedClientParticular.tech} (${selectedClientParticular.nome_exibicao})`,
      };
    }

    // 2. Uso de tech geral (ou visão consolidada) -> "Custo Médio por Abandono"
    const opGerais = opMonth.filter((o) => !o.is_mapped);
    const custoGeralTotal = opGerais.reduce((acc, o) => acc + o.custo_total, 0);
    const chamadasGeraisTotal = monthRows
      .filter((r) => !equipeTechParticular[r.cliente_nome.trim().toLowerCase()])
      .reduce((acc, r) => acc + r.chamadas, 0);

    const abandonadasFiltered = filtered.reduce(
      (acc, r) => acc + r.abandonadas,
      0
    );

    const custoMedioPorChamadaGeral =
      chamadasGeraisTotal > 0 ? custoGeralTotal / chamadasGeraisTotal : 0;
    const custoMedioAbandono = custoMedioPorChamadaGeral * abandonadasFiltered;

    return {
      isParticular: false,
      label: "Custo Médio por Abandono",
      value: custoMedioAbandono,
      sub:
        custoGeralTotal > 0
          ? `Base tech geral (${fmtBRL4(custoMedioPorChamadaGeral)}/tentativa)`
          : "Sem consumo de tech geral no mês",
    };
  }, [
    operadoras,
    monthFilter,
    selectedClientParticular,
    filtered,
    monthRows,
    equipeTechParticular,
  ]);

  const agg = useMemo(() => {
    let chamadas = 0;
    let completas = 0;
    let recusadas = 0;
    let abandonadas = 0;
    const clientSet = new Set<string>();
    const days = new Set<string>();
    for (const r of filtered) {
      if (r.chamadas > 0) days.add(r.data);
      chamadas += r.chamadas;
      completas += r.completas;
      recusadas += r.recusadas;
      abandonadas += r.abandonadas;
      clientSet.add(r.cliente_nome);
    }
    return {
      chamadas,
      completas,
      recusadas,
      abandonadas,
      taxaCompl: chamadas > 0 ? completas / chamadas : 0,
      taxaRecusa: chamadas > 0 ? recusadas / chamadas : 0,
      taxaAband: chamadas > 0 ? abandonadas / chamadas : 0,
      tentPorAbandono: abandonadas > 0 ? chamadas / abandonadas : null,
      tentPorCompleta: completas > 0 ? chamadas / completas : null,
      clientes: clientSet.size,
      dias: days.size,
    };
  }, [filtered]);

  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      {
        chamadas: number;
        completas: number;
        recusadas: number;
        abandonadas: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.data) ?? {
        chamadas: 0,
        completas: 0,
        recusadas: 0,
        abandonadas: 0,
      };
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      cur.recusadas += r.recusadas;
      cur.abandonadas += r.abandonadas;
      map.set(r.data, cur);
    }
    return [...map.entries()]
      .filter(([, v]) => v.chamadas > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([data, v]) => ({
        data,
        chamadas: v.chamadas,
        completas: v.completas,
        recusadas: v.recusadas,
        abandonadas: v.abandonadas,
        taxaCompl: v.chamadas > 0 ? v.completas / v.chamadas : 0,
        taxaRecusa: v.chamadas > 0 ? v.recusadas / v.chamadas : 0,
        taxaAband: v.chamadas > 0 ? v.abandonadas / v.chamadas : 0,
      }));
  }, [filtered]);

  const chartPoints: GenericChartPoint[] = useMemo(() => {
    return dailySeries.map((d) => {
      const value =
        chartMetric === "taxaCompl"
          ? d.taxaCompl
          : chartMetric === "taxaRecusa"
          ? d.taxaRecusa
          : d.taxaAband;
      return {
        data: d.data,
        value,
        tooltipLines: [
          {
            label: "Completamento",
            value: fmtPct(d.taxaCompl),
            accent: "text-emerald-300",
          },
          {
            label: "Recusadas",
            value: fmtPct(d.taxaRecusa),
            accent: "text-sky-300",
          },
          {
            label: "Abandono",
            value: fmtPct(d.taxaAband),
            accent: "text-amber-300",
          },
          { label: "Chamadas", value: fmtNum(d.chamadas) },
        ],
      };
    });
  }, [dailySeries, chartMetric]);

  const byClient = useMemo(() => {
    const opMonth = operadoras.filter(
      (o) => monthFilter === "ALL" || getMonthKey(o.data) === monthFilter
    );
    const opGerais = opMonth.filter((o) => !o.is_mapped);
    const custoGeralTotal = opGerais.reduce((acc, o) => acc + o.custo_total, 0);
    const chamadasGeraisTotal = monthRows
      .filter((r) => !equipeTechParticular[r.cliente_nome.trim().toLowerCase()])
      .reduce((acc, r) => acc + r.chamadas, 0);
    const custoMedioTentGeral =
      chamadasGeraisTotal > 0 ? custoGeralTotal / chamadasGeraisTotal : 0;

    const map = new Map<
      string,
      {
        cliente: string;
        chamadas: number;
        completas: number;
        recusadas: number;
        abandonadas: number;
        dias: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.cliente_nome) ?? {
        cliente: r.cliente_nome,
        chamadas: 0,
        completas: 0,
        recusadas: 0,
        abandonadas: 0,
        dias: 0,
      };
      cur.dias += 1;
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      cur.recusadas += r.recusadas;
      cur.abandonadas += r.abandonadas;
      map.set(r.cliente_nome, cur);
    }

    return [...map.values()]
      .map((c) => {
        const part = equipeTechParticular[c.cliente.trim().toLowerCase()];
        let custoAbandono = 0;
        if (part) {
          custoAbandono = opMonth
            .filter((o) => o.tech === part.tech)
            .reduce((acc, o) => acc + (o.custo_desperdicado_abandono ?? 0), 0);
        } else {
          custoAbandono = custoMedioTentGeral * c.abandonadas;
        }
        return {
          ...c,
          isParticular: Boolean(part),
          techParticular: part?.tech ?? null,
          taxaCompl: c.chamadas > 0 ? c.completas / c.chamadas : 0,
          taxaRecusa: c.chamadas > 0 ? c.recusadas / c.chamadas : 0,
          taxaAband: c.chamadas > 0 ? c.abandonadas / c.chamadas : 0,
          tentPorAbandono: c.abandonadas > 0 ? c.chamadas / c.abandonadas : null,
          tentPorCompleta: c.completas > 0 ? c.chamadas / c.completas : null,
          custoAbandono,
        };
      })
      .sort((a, b) => b.taxaCompl - a.taxaCompl);
  }, [filtered, operadoras, monthFilter, monthRows, equipeTechParticular]);

  const maxTaxaCompl = Math.max(...byClient.map((c) => c.taxaCompl), 0.01);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Mês</label>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
          >
            <option value="ALL">Todos os meses ({months.length})</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {fmtMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label className="block text-xs text-slate-400 mb-1">Cliente</label>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            >
              <option value="ALL">Todos os clientes ({clients.length})</option>
              {clients.map((c) => {
                const part = equipeTechParticular[c.trim().toLowerCase()];
                return (
                  <option key={c} value={c}>
                    {part ? `${c} (Tech Particular ${part.tech})` : `${c} (Tech Geral)`}
                  </option>
                );
              })}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setMonthFilter(months[0] ?? "ALL");
              setClientFilter("ALL");
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 shrink-0"
          >
            Limpar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard
          label="Taxa de Completamento"
          value={fmtPct(agg.taxaCompl)}
          sub={`${fmtNum(agg.completas)} de ${fmtNum(agg.chamadas)} chamadas`}
          dotColor="bg-emerald-400"
        />
        <KpiCard
          label="Taxa de Recusadas"
          value={fmtPct(agg.taxaRecusa)}
          sub={`${fmtNum(agg.recusadas)} chamadas recusadas`}
          dotColor="bg-sky-400"
        />
        <KpiCard
          label="Taxa de Abandono"
          value={fmtPct(agg.taxaAband)}
          sub={`${fmtNum(agg.abandonadas)} chamadas abandonadas`}
          dotColor="bg-amber-400"
        />
        <KpiCard
          label={custoAbandonoInfo.label}
          value={fmtBRL(custoAbandonoInfo.value)}
          sub={custoAbandonoInfo.sub}
          dotColor="bg-rose-400"
          highlight={custoAbandonoInfo.isParticular}
        />
        <KpiCard
          label="Tentativas por Abandono"
          value={
            agg.tentPorAbandono !== null
              ? fmtNum(agg.tentPorAbandono, 2)
              : "—"
          }
          sub="Chamadas ÷ Abandonadas"
          dotColor="bg-orange-400"
        />
        <KpiCard
          label="Tentativas p/ 1 Completa"
          value={
            agg.tentPorCompleta !== null
              ? fmtNum(agg.tentPorCompleta, 2)
              : "—"
          }
          sub="Chamadas ÷ Completas"
          dotColor="bg-violet-400"
        />
      </div>

      <InteractiveBarChart
        title="Evolução Diária das Taxas do Discador"
        subtitle="Passe o mouse sobre as barras para inspecionar os indicadores do dia"
        monthTotalLabel={
          chartMetric === "taxaCompl"
            ? `Completamento no mês (${fmtMonthLabel(monthFilter)})`
            : chartMetric === "taxaRecusa"
            ? `Recusadas no mês (${fmtMonthLabel(monthFilter)})`
            : `Abandono no mês (${fmtMonthLabel(monthFilter)})`
        }
        monthTotalValue={
          chartMetric === "taxaCompl"
            ? fmtPct(agg.taxaCompl)
            : chartMetric === "taxaRecusa"
            ? fmtPct(agg.taxaRecusa)
            : fmtPct(agg.taxaAband)
        }
        points={chartPoints}
        color={
          chartMetric === "taxaCompl"
            ? "#34d399"
            : chartMetric === "taxaRecusa"
            ? "#38bdf8"
            : "#f59e0b"
        }
        formatY={(v) => fmtPct(v)}
        formatValue={(v) => fmtPct(v)}
        metricSelector={
          <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartMetric("taxaCompl")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                chartMetric === "taxaCompl"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Completamento
            </button>
            <button
              type="button"
              onClick={() => setChartMetric("taxaRecusa")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                chartMetric === "taxaRecusa"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Recusadas
            </button>
            <button
              type="button"
              onClick={() => setChartMetric("taxaAband")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                chartMetric === "taxaAband"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Abandono
            </button>
          </div>
        }
      />

      <div className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Gráfico de Tabela — Taxa de Completamento e Indicadores por Cliente
            </h3>
            <p className="text-xs text-slate-400">
              {byClient.length} cliente(s) · Clique no cliente para filtrar
            </p>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Cliente</th>
                <th className="py-2.5 px-3 font-medium">Tech</th>
                <th className="py-2.5 px-3 font-medium min-w-[180px]">
                  Taxa de Completamento
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Taxa Recusadas
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Taxa Abandono
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  {custoAbandonoInfo.label}
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Tent. / Abandono
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Tent. / Completa
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {byClient.map((c) => {
                const barPct = Math.max(2, (c.taxaCompl / maxTaxaCompl) * 100);
                return (
                  <tr
                    key={c.cliente}
                    onClick={() =>
                      setClientFilter((prev) =>
                        prev === c.cliente ? "ALL" : c.cliente
                      )
                    }
                    className="hover:bg-slate-950/70 cursor-pointer"
                  >
                    <td className="py-2 px-3 font-medium text-slate-100">
                      {c.cliente}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          c.isParticular
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {c.isParticular
                          ? `Particular (${c.techParticular})`
                          : "Geral"}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-emerald-300 w-14 text-right shrink-0">
                          {fmtPct(c.taxaCompl)}
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-sky-300">
                      {fmtPct(c.taxaRecusa)}
                    </td>
                    <td className="py-2 px-3 text-right text-amber-300">
                      {fmtPct(c.taxaAband)}
                    </td>
                    <td className="py-2 px-3 text-right font-medium text-rose-300">
                      {fmtBRL(c.custoAbandono)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {c.tentPorAbandono !== null
                        ? fmtNum(c.tentPorAbandono, 2)
                        : "—"}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {c.tentPorCompleta !== null
                        ? fmtNum(c.tentPorCompleta, 2)
                        : "—"}
                    </td>
                  </tr>
                );
              })}
              {byClient.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Nenhum cliente encontrado para o filtro selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ABA 3: DADOS DISCADOR OPERADORES
 * ==========================================================================*/
type OperadoresChartMetric =
  | "chamadasDia"
  | "chamadasAgente"
  | "completasAgente"
  | "abandonoAgente"
  | "agressividadeAgente";

function DadosDiscadorOperadoresPanel({
  rows,
}: {
  rows: IndicadoresDesempenhoRow[];
}) {
  const months = useMemo(
    () => extractMonths(rows.map((r) => r.data)),
    [rows]
  );
  const [monthFilter, setMonthFilter] = useState<string>(months[0] ?? "ALL");
  const [clientFilter, setClientFilter] = useState<string>("ALL");
  const [chartMetric, setChartMetric] =
    useState<OperadoresChartMetric>("chamadasDia");

  const clients = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.cliente_nome) set.add(r.cliente_nome);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter(
      (r) =>
        (monthFilter === "ALL" || getMonthKey(r.data) === monthFilter) &&
        (clientFilter === "ALL" || r.cliente_nome === clientFilter)
    );
  }, [rows, monthFilter, clientFilter]);

  const agg = useMemo(() => {
    let chamadas = 0;
    let completas = 0;
    let abandonadas = 0;
    let agentesSum = 0;
    let agressSum = 0;
    let agressPorAgenteSum = 0;
    let rowsComAgente = 0;
    const dias = new Set<string>();

    for (const r of filtered) {
      if (r.chamadas > 0) dias.add(r.data);
      chamadas += r.chamadas;
      completas += r.completas;
      abandonadas += r.abandonadas;
      agentesSum += r.agentes_validos;
      if (r.agentes_validos > 0) {
        agressSum += r.agressividade;
        agressPorAgenteSum += r.agressividade / r.agentes_validos;
        rowsComAgente += 1;
      }
    }

    return {
      chamadas,
      completas,
      abandonadas,
      dias: dias.size,
      agentesSum,
      chamadasPorDia: dias.size > 0 ? chamadas / dias.size : 0,
      chamadasPorAgente: agentesSum > 0 ? chamadas / agentesSum : 0,
      mediaCompletasPorAgente: agentesSum > 0 ? completas / agentesSum : 0,
      mediaAbandonoPorAgente: agentesSum > 0 ? abandonadas / agentesSum : 0,
      agressividadePorAgente:
        rowsComAgente > 0 ? agressPorAgenteSum / rowsComAgente : 0,
      agressividadeMedia: rowsComAgente > 0 ? agressSum / rowsComAgente : 0,
      mediaAgentesValidos: rowsComAgente > 0 ? agentesSum / rowsComAgente : 0,
    };
  }, [filtered]);

  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      {
        chamadas: number;
        completas: number;
        abandonadas: number;
        agentes: number;
        agressPorAgenteSum: number;
        rowsComAgente: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.data) ?? {
        chamadas: 0,
        completas: 0,
        abandonadas: 0,
        agentes: 0,
        agressPorAgenteSum: 0,
        rowsComAgente: 0,
      };
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      cur.abandonadas += r.abandonadas;
      cur.agentes += r.agentes_validos;
      if (r.agentes_validos > 0) {
        cur.agressPorAgenteSum += r.agressividade / r.agentes_validos;
        cur.rowsComAgente += 1;
      }
      map.set(r.data, cur);
    }

    return [...map.entries()]
      .filter(([, v]) => v.chamadas > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([data, v]) => ({
        data,
        chamadasDia: v.chamadas,
        chamadasAgente: v.agentes > 0 ? v.chamadas / v.agentes : 0,
        completasAgente: v.agentes > 0 ? v.completas / v.agentes : 0,
        abandonoAgente: v.agentes > 0 ? v.abandonadas / v.agentes : 0,
        agressividadeAgente:
          v.rowsComAgente > 0 ? v.agressPorAgenteSum / v.rowsComAgente : 0,
        agentes: v.agentes,
      }));
  }, [filtered]);

  const chartPoints: GenericChartPoint[] = useMemo(() => {
    return dailySeries.map((d) => {
      const value = d[chartMetric];
      return {
        data: d.data,
        value,
        tooltipLines: [
          {
            label: "Chamadas/dia",
            value: fmtNum(d.chamadasDia),
            accent: "text-violet-300",
          },
          {
            label: "Cham./agente",
            value: fmtNum(d.chamadasAgente, 1),
            accent: "text-sky-300",
          },
          {
            label: "Compl./agente",
            value: fmtNum(d.completasAgente, 1),
            accent: "text-emerald-300",
          },
          {
            label: "Aband./agente",
            value: fmtNum(d.abandonoAgente, 1),
            accent: "text-amber-300",
          },
          {
            label: "Agress./ag.",
            value: fmtNum(d.agressividadeAgente, 2),
            accent: "text-rose-300",
          },
        ],
      };
    });
  }, [dailySeries, chartMetric]);

  const byClient = useMemo(() => {
    const map = new Map<
      string,
      {
        cliente: string;
        dias: Set<string>;
        chamadas: number;
        completas: number;
        abandonadas: number;
        agentesSum: number;
        agressPorAgenteSum: number;
        rowsComAgente: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.cliente_nome) ?? {
        cliente: r.cliente_nome,
        dias: new Set<string>(),
        chamadas: 0,
        completas: 0,
        abandonadas: 0,
        agentesSum: 0,
        agressPorAgenteSum: 0,
        rowsComAgente: 0,
      };
      if (r.chamadas > 0) cur.dias.add(r.data);
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      cur.abandonadas += r.abandonadas;
      cur.agentesSum += r.agentes_validos;
      if (r.agentes_validos > 0) {
        cur.agressPorAgenteSum += r.agressividade / r.agentes_validos;
        cur.rowsComAgente += 1;
      }
      map.set(r.cliente_nome, cur);
    }

    return [...map.values()]
      .map((c) => {
        const diasCount = c.dias.size;
        return {
          cliente: c.cliente,
          dias: diasCount,
          chamadasPorDia: diasCount > 0 ? c.chamadas / diasCount : 0,
          chamadasPorAgente: c.agentesSum > 0 ? c.chamadas / c.agentesSum : 0,
          mediaCompletasPorAgente:
            c.agentesSum > 0 ? c.completas / c.agentesSum : 0,
          mediaAbandonoPorAgente:
            c.agentesSum > 0 ? c.abandonadas / c.agentesSum : 0,
          agressividadePorAgente:
            c.rowsComAgente > 0 ? c.agressPorAgenteSum / c.rowsComAgente : 0,
          mediaAgentes:
            c.rowsComAgente > 0 ? c.agentesSum / c.rowsComAgente : 0,
        };
      })
      .sort((a, b) => b.mediaCompletasPorAgente - a.mediaCompletasPorAgente);
  }, [filtered]);

  const monthHeaderValue =
    chartMetric === "chamadasDia"
      ? `${fmtNum(agg.chamadas)} total (${fmtNum(agg.chamadasPorDia, 0)}/dia)`
      : chartMetric === "chamadasAgente"
      ? `${fmtNum(agg.chamadasPorAgente, 1)} / agente`
      : chartMetric === "completasAgente"
      ? `${fmtNum(agg.mediaCompletasPorAgente, 1)} / agente`
      : chartMetric === "abandonoAgente"
      ? `${fmtNum(agg.mediaAbandonoPorAgente, 1)} / agente`
      : fmtNum(agg.agressividadePorAgente, 2);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Mês</label>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
          >
            <option value="ALL">Todos os meses ({months.length})</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {fmtMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label className="block text-xs text-slate-400 mb-1">Cliente</label>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            >
              <option value="ALL">Todos os clientes ({clients.length})</option>
              {clients.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              setMonthFilter(months[0] ?? "ALL");
              setClientFilter("ALL");
            }}
            className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 shrink-0"
          >
            Limpar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        <KpiCard
          label="Média Abandono / Agente"
          value={fmtNum(agg.mediaAbandonoPorAgente, 2)}
          sub={`${fmtNum(agg.abandonadas)} abandonadas · ${fmtNum(agg.agentesSum)} op.-dia`}
          dotColor="bg-amber-400"
        />
        <KpiCard
          label="Chamadas por Dia"
          value={fmtNum(agg.chamadasPorDia, 0)}
          sub={`${fmtNum(agg.chamadas)} chamadas em ${agg.dias} dias`}
          dotColor="bg-violet-400"
        />
        <KpiCard
          label="Chamadas por Agente"
          value={fmtNum(agg.chamadasPorAgente, 1)}
          sub="Total de chamadas ÷ agentes válidos"
          dotColor="bg-sky-400"
        />
        <KpiCard
          label="Média Completadas / Agente"
          value={fmtNum(agg.mediaCompletasPorAgente, 1)}
          sub={`${fmtNum(agg.completas)} completas no período`}
          dotColor="bg-emerald-400"
        />
        <KpiCard
          label="Agressividade / Agente Válido"
          value={fmtNum(agg.agressividadePorAgente, 2)}
          sub={`Agress. média ${fmtNum(agg.agressividadeMedia, 2)} · ${fmtNum(agg.mediaAgentesValidos, 1)} op.`}
          dotColor="bg-rose-400"
        />
      </div>

      <InteractiveBarChart
        title="Indicadores Diários de Operadores"
        subtitle="Passe o mouse sobre as barras para ver os indicadores de operadores no dia"
        monthTotalLabel={`Consolidado (${fmtMonthLabel(monthFilter)})`}
        monthTotalValue={monthHeaderValue}
        points={chartPoints}
        color={
          chartMetric === "chamadasDia"
            ? "#a78bfa"
            : chartMetric === "chamadasAgente"
            ? "#38bdf8"
            : chartMetric === "completasAgente"
            ? "#34d399"
            : chartMetric === "abandonoAgente"
            ? "#f59e0b"
            : "#fb7185"
        }
        formatY={(v) =>
          chartMetric === "chamadasDia" ? fmtNum(v, 0) : fmtNum(v, 1)
        }
        formatValue={(v) =>
          chartMetric === "chamadasDia"
            ? fmtNum(v, 0)
            : chartMetric === "agressividadeAgente"
            ? fmtNum(v, 2)
            : fmtNum(v, 1)
        }
        metricSelector={
          <div className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            {(
              [
                { id: "chamadasDia", label: "Cham./Dia", cls: "bg-violet-400" },
                { id: "chamadasAgente", label: "Cham./Agente", cls: "bg-sky-500" },
                { id: "completasAgente", label: "Compl./Agente", cls: "bg-emerald-500" },
                { id: "abandonoAgente", label: "Aband./Agente", cls: "bg-amber-400" },
                { id: "agressividadeAgente", label: "Agress./Agente", cls: "bg-rose-400" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartMetric(m.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  chartMetric === m.id
                    ? `${m.cls} text-slate-950`
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100">
            Produtividade de Operadores por Cliente
          </h3>
          <p className="text-xs text-slate-400">
            {byClient.length} cliente(s) · Clique no cliente para filtrar
          </p>
        </div>
        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Cliente</th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Agentes Válidos (Méd.)
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Méd. Abandono / Agente
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Chamadas / Dia
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Chamadas / Agente
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Méd. Completadas / Agente
                </th>
                <th className="py-2.5 px-3 font-medium text-right">
                  Agressividade / Agente Válido
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {byClient.map((c) => (
                <tr
                  key={c.cliente}
                  onClick={() =>
                    setClientFilter((prev) =>
                      prev === c.cliente ? "ALL" : c.cliente
                    )
                  }
                  className="hover:bg-slate-950/70 cursor-pointer"
                >
                  <td className="py-2 px-3 font-medium text-slate-100">
                    {c.cliente}
                  </td>
                  <td className="py-2 px-3 text-right">
                    {fmtNum(c.mediaAgentes, 1)}
                  </td>
                  <td className="py-2 px-3 text-right text-amber-300">
                    {fmtNum(c.mediaAbandonoPorAgente, 2)}
                  </td>
                  <td className="py-2 px-3 text-right text-violet-300">
                    {fmtNum(c.chamadasPorDia, 0)}
                  </td>
                  <td className="py-2 px-3 text-right text-sky-300">
                    {fmtNum(c.chamadasPorAgente, 1)}
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-300">
                    {fmtNum(c.mediaCompletasPorAgente, 1)}
                  </td>
                  <td className="py-2 px-3 text-right text-rose-300">
                    {fmtNum(c.agressividadePorAgente, 2)}
                  </td>
                </tr>
              ))}
              {byClient.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Nenhum registro encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * COMPONENTE PRINCIPAL (3 ABAS)
 * ==========================================================================*/
export default function DashboardClient({ initialData }: Props) {
  const [data, setData] = useState<DashboardPayload>(initialData);
  const [tab, setTab] = useState<TabId>("operadoras");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.error || "Erro ao atualizar dados.");
      }
      setData(body as DashboardPayload);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao atualizar.");
    } finally {
      setLoading(false);
    }
  };

  const tabs: {
    id: TabId;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "operadoras",
      label: "1. Operadoras",
      icon: <Server className="w-3.5 h-3.5" />,
    },
    {
      id: "discador",
      label: "2. Dados Discador",
      icon: <PhoneCall className="w-3.5 h-3.5" />,
    },
    {
      id: "operadores",
      label: "3. Dados Discador Operadores",
      icon: <Users className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5 min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-semibold text-slate-100">
              Rivex Dashboard
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              PostgreSQL Local · SUP-VICTOR
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Atualizado em{" "}
            <span className="font-mono text-slate-200">
              {new Date(data.carregadoEm).toLocaleString("pt-BR")}
            </span>{" "}
            · Coleta automática local às 06:00 BRT
          </p>
        </div>

        <button
          type="button"
          onClick={refreshData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Atualizando..." : "Atualizar dados"}
        </button>
      </header>

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      <nav className="flex items-center gap-1 border-b border-slate-800 overflow-x-auto whitespace-nowrap">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 transition ${
                active
                  ? "border-sky-400 text-sky-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {tab === "operadoras" && <OperadorasPanel rows={data.operadoras} />}

      {tab === "discador" && (
        <DadosDiscadorPanel
          rows={data.discadores}
          operadoras={data.operadoras}
          equipeTechParticular={data.equipeTechParticular}
        />
      )}

      {tab === "operadores" && (
        <DadosDiscadorOperadoresPanel rows={data.discadores} />
      )}
    </div>
  );
}
