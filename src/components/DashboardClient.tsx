"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Download,
  PhoneCall,
  RefreshCw,
  Server,
  TrendingUp,
  XCircle,
} from "lucide-react";
import type {
  DashboardPayload,
  DesempenhoPipelineRow,
  IndicadoresDesempenhoRow,
  ResumoOperadoraRow,
  VenditoreRow,
} from "@/lib/types";

type TabId = "venditore" | "operadoras" | "discadores" | "pipelines";
type TrendMetric = "custo" | "minutagem" | "chamadas";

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

function KpiCard({
  label,
  value,
  sub,
  dotColor,
}: {
  label: string;
  value: string;
  sub: string;
  dotColor: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 flex flex-col justify-between min-w-0">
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

interface DailyPoint {
  data: string;
  custo: number;
  minutagem: number;
  chamadas: number;
  completas: number;
}

function DailyBarChart({
  series,
  metric,
  onMetricChange,
  showCostOption = true,
}: {
  series: DailyPoint[];
  metric: TrendMetric;
  onMetricChange: (m: TrendMetric) => void;
  showCostOption?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (series.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-6 text-center text-xs text-slate-400">
        Nenhum dado disponível para o período selecionado.
      </div>
    );
  }

  const activeMetric: TrendMetric =
    !showCostOption && metric === "custo" ? "chamadas" : metric;
  const values = series.map((s) => s[activeMetric]);
  const maxVal = Math.max(...values, 1);
  const avgVal = values.reduce((a, b) => a + b, 0) / values.length;

  const width = Math.max(660, series.length * 32 + 84);
  const height = 220;
  const padL = 68;
  const padR = 20;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const step = plotW / series.length;
  const barW = Math.max(10, Math.min(24, step * 0.62));

  const formatY = (v: number) =>
    activeMetric === "custo" ? fmtBRL(v) : fmtNum(v, 0);
  const barColor =
    activeMetric === "custo"
      ? "#38bdf8"
      : activeMetric === "minutagem"
      ? "#34d399"
      : "#a78bfa";

  const activePoint =
    hoveredIdx !== null && series[hoveredIdx]
      ? series[hoveredIdx]
      : series[series.length - 1];

  const avgY = padT + plotH * (1 - avgVal / maxVal);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Evolução Diária
          </h2>
          <p className="text-xs text-slate-400">
            Passe o cursor ou toque nas barras para inspecionar os números do dia
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
          {showCostOption && (
            <button
              type="button"
              onClick={() => onMetricChange("custo")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                activeMetric === "custo"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Custo (R$)
            </button>
          )}
          {showCostOption && (
            <button
              type="button"
              onClick={() => onMetricChange("minutagem")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                activeMetric === "minutagem"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Minutagem
            </button>
          )}
          <button
            type="button"
            onClick={() => onMetricChange("chamadas")}
            className={`px-2.5 py-1 rounded-md font-medium transition ${
              activeMetric === "chamadas"
                ? "bg-violet-400 text-slate-950"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Chamadas
          </button>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <div className="min-w-[540px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto block"
            role="img"
            aria-label="Gráfico de evolução diária"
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
                    fontSize="12"
                  >
                    {formatY(val)}
                  </text>
                </g>
              );
            })}

            {series.map((s, idx) => {
              const val = s[activeMetric];
              const bh = Math.max(2, (val / maxVal) * plotH);
              const x = padL + idx * step + (step - barW) / 2;
              const y = padT + plotH - bh;
              const showLabel =
                series.length <= 16 || idx % 2 === 0 || idx === series.length - 1;
              return (
                <g
                  key={s.data}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={bh}
                    rx={3}
                    fill={barColor}
                    opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.65}
                  />
                  {showLabel && (
                    <text
                      x={x + barW / 2}
                      y={height - 10}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="12"
                    >
                      {fmtDateShort(s.data)}
                    </text>
                  )}
                </g>
              );
            })}

            <line
              x1={padL}
              y1={avgY}
              x2={width - padR}
              y2={avgY}
              stroke="#f59e0b"
              strokeWidth="1.5"
              strokeDasharray="5,4"
            />
          </svg>
        </div>
      </div>

      <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 tabular-nums">
        <span className="font-semibold text-slate-200">
          {fmtDateBR(activePoint.data)}
        </span>
        {showCostOption && (
          <span>
            Custo: <strong className="text-slate-100">{fmtBRL(activePoint.custo)}</strong>
          </span>
        )}
        {showCostOption && (
          <span>
            Minutagem:{" "}
            <strong className="text-slate-100">
              {fmtNum(activePoint.minutagem, 1)} min
            </strong>
          </span>
        )}
        <span>
          Chamadas:{" "}
          <strong className="text-slate-100">{fmtNum(activePoint.chamadas)}</strong>{" "}
          ({fmtNum(activePoint.completas)} compl.)
        </span>
        <span>
          Média do período:{" "}
          <strong className="text-amber-300">{formatY(avgVal)}</strong>
        </span>
      </div>
    </div>
  );
}

function OperatorViewPanel({
  title,
  subtitle,
  rows,
  isVenditore,
}: {
  title: string;
  subtitle: string;
  rows: (VenditoreRow | ResumoOperadoraRow)[];
  isVenditore: boolean;
}) {
  const validRows = useMemo(() => rows.filter((r) => r.tech !== 0), [rows]);

  const bounds = useMemo(() => {
    const dates = validRows.map((r) => r.data).filter(Boolean).sort();
    return {
      min: dates[0] ?? "2026-01-01",
      max: dates[dates.length - 1] ?? "2026-12-31",
    };
  }, [validRows]);

  const [dateStart, setDateStart] = useState(bounds.min);
  const [dateEnd, setDateEnd] = useState(bounds.max);
  const [techFilter, setTechFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [dedup, setDedup] = useState(true);
  const [metric, setMetric] = useState<TrendMetric>("custo");
  const [search, setSearch] = useState("");

  const techs = useMemo(
    () => [...new Set(validRows.map((r) => String(r.tech)))].sort((a, b) => Number(a) - Number(b)),
    [validRows]
  );

  const clients = useMemo(
    () =>
      [...new Set(validRows.map((r) => (r.cliente_nome ?? "Sem cliente").trim()))].sort(
        (a, b) => a.localeCompare(b)
      ),
    [validRows]
  );

  const filtered = useMemo(() => {
    return validRows.filter((r) => {
      const cli = (r.cliente_nome ?? "Sem cliente").trim();
      return (
        (!dateStart || r.data >= dateStart) &&
        (!dateEnd || r.data <= dateEnd) &&
        (techFilter === "ALL" || String(r.tech) === techFilter) &&
        (clientFilter === "ALL" || cli === clientFilter)
      );
    });
  }, [validRows, dateStart, dateEnd, techFilter, clientFilter]);

  const agg = useMemo(() => {
    let custo = 0;
    let minutagem = 0;
    let chamadas = 0;
    let completas = 0;
    let abandonadas = 0;
    let desperdicio = 0;
    let tarifadas = 0;
    const seenTechDay = new Set<string>();
    const days = new Set<string>();
    const techSet = new Set<number>();

    for (const r of filtered) {
      days.add(r.data);
      techSet.add(r.tech);
      chamadas += r.chamadas_totais;
      completas += r.chamadas_completas;
      abandonadas += r.chamadas_abandonadas;
      desperdicio += r.custo_desperdicado_abandono ?? 0;
      const key = `${r.data}|${r.tech}`;
      if (!dedup || !seenTechDay.has(key)) {
        custo += r.custo_total;
        minutagem += r.minutagem_total;
        if ("chamadas_tarifadas" in r) {
          tarifadas += r.chamadas_tarifadas;
        }
        seenTechDay.add(key);
      }
    }

    return {
      custo,
      minutagem,
      custoMin: minutagem > 0 ? custo / minutagem : 0,
      chamadas,
      completas,
      abandonadas,
      desperdicio,
      tarifadas,
      dias: days.size,
      techs: techSet.size,
      taxaCompl: chamadas > 0 ? completas / chamadas : 0,
    };
  }, [filtered, dedup]);

  const dailySeries = useMemo(() => {
    const map = new Map<string, (VenditoreRow | ResumoOperadoraRow)[]>();
    for (const r of filtered) {
      const list = map.get(r.data) ?? [];
      list.push(r);
      map.set(r.data, list);
    }
    return [...map.keys()]
      .sort()
      .map((d) => {
        const list = map.get(d) ?? [];
        const seen = new Set<number>();
        let custo = 0;
        let minutagem = 0;
        let chamadas = 0;
        let completas = 0;
        for (const r of list) {
          chamadas += r.chamadas_totais;
          completas += r.chamadas_completas;
          if (!dedup || !seen.has(r.tech)) {
            custo += r.custo_total;
            minutagem += r.minutagem_total;
            seen.add(r.tech);
          }
        }
        return { data: d, custo, minutagem, chamadas, completas };
      });
  }, [filtered, dedup]);

  const techRank = useMemo(() => {
    const map = new Map<
      number,
      {
        tech: number;
        custo: number;
        minutagem: number;
        chamadas: number;
        completas: number;
        abandonadas: number;
        tarifadas: number;
        clients: Set<string>;
        seenDays: Set<string>;
      }
    >();
    for (const r of filtered) {
      const entry = map.get(r.tech) ?? {
        tech: r.tech,
        custo: 0,
        minutagem: 0,
        chamadas: 0,
        completas: 0,
        abandonadas: 0,
        tarifadas: 0,
        clients: new Set<string>(),
        seenDays: new Set<string>(),
      };
      if (r.cliente_nome) entry.clients.add(r.cliente_nome);
      entry.chamadas += r.chamadas_totais;
      entry.completas += r.chamadas_completas;
      entry.abandonadas += r.chamadas_abandonadas;
      if (!dedup || !entry.seenDays.has(r.data)) {
        entry.custo += r.custo_total;
        entry.minutagem += r.minutagem_total;
        if ("chamadas_tarifadas" in r) entry.tarifadas += r.chamadas_tarifadas;
        entry.seenDays.add(r.data);
      }
      map.set(r.tech, entry);
    }
    return [...map.values()].sort((a, b) => b.custo - a.custo);
  }, [filtered, dedup]);

  const searchedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filtered
      .filter((r) => {
        if (!q) return true;
        const cli = (r.cliente_nome ?? "Sem cliente").toLowerCase();
        return (
          r.data.includes(q) ||
          fmtDateBR(r.data).includes(q) ||
          String(r.tech).includes(q) ||
          cli.includes(q)
        );
      })
      .slice()
      .reverse();
  }, [filtered, search]);

  const exportCsv = () => {
    const header = [
      "data",
      "tech",
      "cliente_nome",
      "custo_total",
      "minutagem_total",
      "custo_por_minuto",
      "chamadas_totais",
      "chamadas_completas",
      "chamadas_abandonadas",
      ...(isVenditore ? ["chamadas_tarifadas"] : []),
      "agentes_validos",
      "agressividade_configurada",
    ];
    const csv = [
      header.join(";"),
      ...filtered.map((r) =>
        [
          r.data,
          r.tech,
          `"${r.cliente_nome ?? "Sem cliente"}"`,
          r.custo_total,
          r.minutagem_total,
          r.custo_por_minuto ?? "",
          r.chamadas_totais,
          r.chamadas_completas,
          r.chamadas_abandonadas,
          ...("chamadas_tarifadas" in r ? [r.chamadas_tarifadas] : []),
          r.agentes_validos,
          r.agressividade_configurada,
        ].join(";")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rivex_${isVenditore ? "venditore" : "operadoras"}_${dateStart}_${dateEnd}.csv`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Data inicial</label>
            <input
              type="date"
              value={dateStart}
              min={bounds.min}
              max={bounds.max}
              onChange={(e) => setDateStart(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Data final</label>
            <input
              type="date"
              value={dateEnd}
              min={bounds.min}
              max={bounds.max}
              onChange={(e) => setDateEnd(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Tech</label>
            <select
              value={techFilter}
              onChange={(e) => setTechFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            >
              <option value="ALL">Todos ({techs.length})</option>
              {techs.map((t) => (
                <option key={t} value={t}>
                  Tech {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Cliente</label>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
            >
              <option value="ALL">Todos ({clients.length})</option>
              {clients.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dedup}
                onChange={(e) => setDedup(e.target.checked)}
                className="accent-sky-400 w-3.5 h-3.5"
              />
              <span>Deduplicar Tech/Dia</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setDateStart(bounds.min);
                setDateEnd(bounds.max);
                setTechFilter("ALL");
                setClientFilter("ALL");
                setDedup(true);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard
          label="Custo Total"
          value={fmtBRL(agg.custo)}
          sub={agg.dias > 0 ? `${fmtBRL(agg.custo / agg.dias)}/dia · ${agg.dias} dias` : "Sem dados"}
          dotColor="bg-sky-400"
        />
        <KpiCard
          label="Minutagem Total"
          value={`${fmtNum(agg.minutagem, 1)} min`}
          sub={`${fmtNum(agg.minutagem / 60, 1)} horas`}
          dotColor="bg-emerald-400"
        />
        <KpiCard
          label="Custo / Minuto"
          value={fmtBRL4(agg.custoMin)}
          sub={`${agg.techs} tech(s) ativos`}
          dotColor="bg-indigo-400"
        />
        <KpiCard
          label={isVenditore ? "Chamadas Tarifadas" : "Chamadas Discadas"}
          value={fmtNum(isVenditore ? agg.tarifadas : agg.chamadas)}
          sub={
            isVenditore
              ? `Discadas no discador: ${fmtNum(agg.chamadas)}`
              : `${fmtNum(filtered.length)} registros`
          }
          dotColor="bg-violet-400"
        />
        <KpiCard
          label="Chamadas Completas"
          value={fmtNum(agg.completas)}
          sub={`Taxa compl.: ${fmtPct(agg.taxaCompl)}`}
          dotColor="bg-green-400"
        />
        <KpiCard
          label="Abandonos & Desperdício"
          value={fmtNum(agg.abandonadas)}
          sub={`Desperdício: ${fmtBRL(agg.desperdicio)}`}
          dotColor="bg-amber-400"
        />
      </div>

      <DailyBarChart series={dailySeries} metric={metric} onMetricChange={setMetric} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Ranking por Tech
            </h3>
            <p className="text-xs text-slate-400">
              Clique para filtrar por Tech
            </p>
          </div>
          <div className="space-y-2.5">
            {techRank.map((t) => {
              const maxCusto = techRank[0]?.custo || 1;
              const widthPct = Math.max(3, (t.custo / maxCusto) * 100);
              const active = techFilter === String(t.tech);
              return (
                <button
                  key={t.tech}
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
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono font-semibold text-slate-200">
                      {t.tech}
                      <span className="font-sans font-normal text-slate-400 ml-1.5">
                        {t.clients.size > 0
                          ? [...t.clients].slice(0, 2).join(", ")
                          : "Sem cliente"}
                      </span>
                    </span>
                    <span className="tabular-nums font-semibold text-slate-100">
                      {fmtBRL(t.custo)}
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
                Detalhamento Diário
              </h3>
              <p className="text-xs text-slate-400">
                Exibindo {searchedRows.length} registros (mais recentes primeiro)
              </p>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar data, tech ou cliente..."
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100 w-full sm:w-60"
            />
          </div>
          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Data</th>
                  <th className="py-2.5 px-3 font-medium">Tech</th>
                  <th className="py-2.5 px-3 font-medium">Cliente</th>
                  <th className="py-2.5 px-3 font-medium text-right">Custo</th>
                  <th className="py-2.5 px-3 font-medium text-right">Minutagem</th>
                  <th className="py-2.5 px-3 font-medium text-right">R$/Min</th>
                  <th className="py-2.5 px-3 font-medium text-right">Chamadas</th>
                  <th className="py-2.5 px-3 font-medium text-right">Completas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 tabular-nums">
                {searchedRows.slice(0, 200).map((r, i) => (
                  <tr
                    key={`${r.data}-${r.tech}-${r.cliente_nome ?? "none"}-${i}`}
                    className="hover:bg-slate-950/70"
                  >
                    <td className="py-2 px-3 font-mono">{fmtDateBR(r.data)}</td>
                    <td className="py-2 px-3 font-mono font-semibold text-sky-300">
                      {r.tech}
                    </td>
                    <td className="py-2 px-3">{r.cliente_nome ?? "Sem cliente"}</td>
                    <td className="py-2 px-3 text-right font-medium">
                      {fmtBRL(r.custo_total)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {fmtNum(r.minutagem_total, 1)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {r.custo_por_minuto !== null ? fmtBRL4(r.custo_por_minuto) : "—"}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {fmtNum(r.chamadas_totais)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {fmtNum(r.chamadas_completas)}
                    </td>
                  </tr>
                ))}
                {searchedRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Nenhum registro encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function DiscadoresPanel({ rows }: { rows: IndicadoresDesempenhoRow[] }) {
  const bounds = useMemo(() => {
    const dates = rows.map((r) => r.data).filter(Boolean).sort();
    return {
      min: dates[0] ?? "2026-01-01",
      max: dates[dates.length - 1] ?? "2026-12-31",
    };
  }, [rows]);

  const [dateStart, setDateStart] = useState(bounds.min);
  const [dateEnd, setDateEnd] = useState(bounds.max);
  const [clientSearch, setClientSearch] = useState("");
  const [metric, setMetric] = useState<TrendMetric>("chamadas");

  const filtered = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!dateStart || r.data >= dateStart) &&
        (!dateEnd || r.data <= dateEnd) &&
        (!q ||
          r.cliente_nome.toLowerCase().includes(q) ||
          String(r.tech_cliente).includes(q))
    );
  }, [rows, dateStart, dateEnd, clientSearch]);

  const agg = useMemo(() => {
    let chamadas = 0;
    let completas = 0;
    let recusadas = 0;
    let abandonadas = 0;
    let agentesSum = 0;
    const clients = new Set<string>();
    for (const r of filtered) {
      chamadas += r.chamadas;
      completas += r.completas;
      recusadas += r.recusadas;
      abandonadas += r.abandonadas;
      agentesSum += r.agentes_validos;
      clients.add(r.cliente_nome);
    }
    return {
      chamadas,
      completas,
      recusadas,
      abandonadas,
      taxaCompl: chamadas > 0 ? completas / chamadas : 0,
      taxaAband: chamadas > 0 ? abandonadas / chamadas : 0,
      mediaAgentes: filtered.length > 0 ? agentesSum / filtered.length : 0,
      clientes: clients.size,
    };
  }, [filtered]);

  const dailySeries = useMemo(() => {
    const map = new Map<string, DailyPoint>();
    for (const r of filtered) {
      const cur = map.get(r.data) ?? {
        data: r.data,
        custo: 0,
        minutagem: 0,
        chamadas: 0,
        completas: 0,
      };
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      map.set(r.data, cur);
    }
    return [...map.values()].sort((a, b) => a.data.localeCompare(b.data));
  }, [filtered]);

  const byClient = useMemo(() => {
    const map = new Map<
      string,
      {
        cliente: string;
        techs: Set<number>;
        dias: number;
        chamadas: number;
        completas: number;
        recusadas: number;
        abandonadas: number;
        agentesSum: number;
      }
    >();
    for (const r of filtered) {
      const cur = map.get(r.cliente_nome) ?? {
        cliente: r.cliente_nome,
        techs: new Set<number>(),
        dias: 0,
        chamadas: 0,
        completas: 0,
        recusadas: 0,
        abandonadas: 0,
        agentesSum: 0,
      };
      cur.techs.add(r.tech_cliente);
      cur.dias += 1;
      cur.chamadas += r.chamadas;
      cur.completas += r.completas;
      cur.recusadas += r.recusadas;
      cur.abandonadas += r.abandonadas;
      cur.agentesSum += r.agentes_validos;
      map.set(r.cliente_nome, cur);
    }
    return [...map.values()].sort((a, b) => b.completas - a.completas);
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Data inicial</label>
          <input
            type="date"
            value={dateStart}
            min={bounds.min}
            max={bounds.max}
            onChange={(e) => setDateStart(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Data final</label>
          <input
            type="date"
            value={dateEnd}
            min={bounds.min}
            max={bounds.max}
            onChange={(e) => setDateEnd(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Buscar cliente / tech</label>
          <input
            type="text"
            value={clientSearch}
            onChange={(e) => setClientSearch(e.target.value)}
            placeholder="Ex.: tcrepresentacao ou 140401"
            className="w-full px-2.5 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-800 text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard
          label="Chamadas Discadas"
          value={fmtNum(agg.chamadas)}
          sub={`${agg.clientes} cliente(s)`}
          dotColor="bg-violet-400"
        />
        <KpiCard
          label="Completas"
          value={fmtNum(agg.completas)}
          sub={`Taxa: ${fmtPct(agg.taxaCompl)}`}
          dotColor="bg-emerald-400"
        />
        <KpiCard
          label="Recusadas"
          value={fmtNum(agg.recusadas)}
          sub={
            agg.chamadas > 0
              ? `Taxa: ${fmtPct(agg.recusadas / agg.chamadas)}`
              : "Sem chamadas"
          }
          dotColor="bg-sky-400"
        />
        <KpiCard
          label="Abandonadas"
          value={fmtNum(agg.abandonadas)}
          sub={`Taxa abandono: ${fmtPct(agg.taxaAband)}`}
          dotColor="bg-amber-400"
        />
        <KpiCard
          label="Média Agentes/Dia"
          value={fmtNum(agg.mediaAgentes, 1)}
          sub="Agentes válidos por registro"
          dotColor="bg-indigo-400"
        />
        <KpiCard
          label="Registros Filtrados"
          value={fmtNum(filtered.length)}
          sub="resumo.vw_indicadores_desempenho"
          dotColor="bg-slate-400"
        />
      </div>

      <DailyBarChart
        series={dailySeries}
        metric={metric}
        onMetricChange={setMetric}
        showCostOption={false}
      />

      <div className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100">
            Desempenho Consolidado por Cliente
          </h3>
          <p className="text-xs text-slate-400">
            Ordenado por volume de chamadas completas ({byClient.length} clientes)
          </p>
        </div>
        <div className="overflow-x-auto max-h-[440px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Cliente</th>
                <th className="py-2.5 px-3 font-medium">Tech(s)</th>
                <th className="py-2.5 px-3 font-medium text-right">Dias</th>
                <th className="py-2.5 px-3 font-medium text-right">Chamadas</th>
                <th className="py-2.5 px-3 font-medium text-right">Completas</th>
                <th className="py-2.5 px-3 font-medium text-right">Taxa Compl.</th>
                <th className="py-2.5 px-3 font-medium text-right">Recusadas</th>
                <th className="py-2.5 px-3 font-medium text-right">Abandonadas</th>
                <th className="py-2.5 px-3 font-medium text-right">Agentes (Méd.)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {byClient.map((c) => (
                <tr key={c.cliente} className="hover:bg-slate-950/70">
                  <td className="py-2 px-3 font-medium text-slate-100">
                    {c.cliente}
                  </td>
                  <td className="py-2 px-3 font-mono text-slate-400">
                    {[...c.techs].join(", ")}
                  </td>
                  <td className="py-2 px-3 text-right">{c.dias}</td>
                  <td className="py-2 px-3 text-right">{fmtNum(c.chamadas)}</td>
                  <td className="py-2 px-3 text-right font-semibold text-emerald-300">
                    {fmtNum(c.completas)}
                  </td>
                  <td className="py-2 px-3 text-right">
                    {fmtPct(c.chamadas > 0 ? c.completas / c.chamadas : 0)}
                  </td>
                  <td className="py-2 px-3 text-right">{fmtNum(c.recusadas)}</td>
                  <td className="py-2 px-3 text-right text-amber-300">
                    {fmtNum(c.abandonadas)}
                  </td>
                  <td className="py-2 px-3 text-right">
                    {fmtNum(c.dias > 0 ? c.agentesSum / c.dias : 0, 1)}
                  </td>
                </tr>
              ))}
              {byClient.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    Nenhum cliente encontrado.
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

function PipelinesPanel({ rows }: { rows: DesempenhoPipelineRow[] }) {
  const latestByPipeline = useMemo(() => {
    const map = new Map<string, DesempenhoPipelineRow & { totalExecucoes: number; somaDuracao: number; sucessos: number }>();
    for (const r of rows) {
      const existing = map.get(r.pipeline_nome);
      const isOk = r.status.toLowerCase() === "sucesso";
      if (!existing) {
        map.set(r.pipeline_nome, {
          ...r,
          totalExecucoes: 1,
          somaDuracao: r.duracao_segundos,
          sucessos: isOk ? 1 : 0,
        });
      } else {
        existing.totalExecucoes += 1;
        existing.somaDuracao += r.duracao_segundos;
        if (isOk) existing.sucessos += 1;
      }
    }
    return [...map.values()].sort((a, b) => a.pipeline_nome.localeCompare(b.pipeline_nome));
  }, [rows]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {latestByPipeline.map((p) => {
          const ok = p.status.toLowerCase() === "sucesso";
          const avg = p.totalExecucoes > 0 ? p.somaDuracao / p.totalExecucoes : 0;
          return (
            <div
              key={p.pipeline_nome}
              className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold uppercase tracking-wide text-slate-100">
                  {p.pipeline_nome}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                    ok
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  {p.status}
                </span>
              </div>
              <div className="text-xs text-slate-400 tabular-nums space-y-1">
                <div className="flex justify-between">
                  <span>Última data ref.:</span>
                  <span className="font-mono text-slate-200">{fmtDateBR(p.data)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Última duração:</span>
                  <span className="text-slate-200">{fmtNum(p.duracao_segundos, 2)} s</span>
                </div>
                <div className="flex justify-between">
                  <span>Duração média:</span>
                  <span className="text-slate-200">{fmtNum(avg, 2)} s</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxa de sucesso:</span>
                  <span className="text-slate-200">
                    {p.sucessos}/{p.totalExecucoes}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/90 overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100">
            Histórico de Execuções das Pipelines
          </h3>
          <p className="text-xs text-slate-400">
            Telemetria registrada em <span className="font-mono">indicadores.desempenho_pipeline</span> ({rows.length} registros)
          </p>
        </div>
        <div className="overflow-x-auto max-h-[460px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Data Ref.</th>
                <th className="py-2.5 px-3 font-medium">Pipeline</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Duração (s)</th>
                <th className="py-2.5 px-3 font-medium">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {rows.map((r, idx) => {
                const ok = r.status.toLowerCase() === "sucesso";
                return (
                  <tr
                    key={`${r.data}-${r.pipeline_nome}-${idx}`}
                    className="hover:bg-slate-950/70"
                  >
                    <td className="py-2 px-3 font-mono">{fmtDateBR(r.data)}</td>
                    <td className="py-2 px-3 font-semibold uppercase text-slate-200">
                      {r.pipeline_nome}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs ${
                          ok
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {fmtNum(r.duracao_segundos, 2)}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-400">
                      {r.criado_em ? new Date(r.criado_em).toLocaleString("pt-BR") : "—"}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Nenhuma execução registrada.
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

export default function DashboardClient({ initialData }: Props) {
  const [data, setData] = useState<DashboardPayload>(initialData);
  const [tab, setTab] = useState<TabId>("venditore");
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

  const tabs: { id: TabId; label: string; icon: React.ReactNode; count: number }[] = [
    {
      id: "venditore",
      label: "Venditore",
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      count: data.venditore.length,
    },
    {
      id: "operadoras",
      label: "Operadoras",
      icon: <Server className="w-3.5 h-3.5" />,
      count: data.operadoras.filter((r) => r.tech !== 0).length,
    },
    {
      id: "discadores",
      label: "Discadores",
      icon: <PhoneCall className="w-3.5 h-3.5" />,
      count: data.discadores.length,
    },
    {
      id: "pipelines",
      label: "Pipelines",
      icon: <Activity className="w-3.5 h-3.5" />,
      count: data.pipelines.length,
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
              Supabase Live
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Atualizado em{" "}
            <span className="font-mono text-slate-200">
              {new Date(data.carregadoEm).toLocaleString("pt-BR")}
            </span>{" "}
            · Execução automática diária às 06:00 BRT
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
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                {fmtNum(t.count)}
              </span>
            </button>
          );
        })}
      </nav>

      {tab === "venditore" && (
        <OperatorViewPanel
          title="Operadora — Venditore"
          subtitle="Dados diretos de resumo.view_op_venditore (custo, minutagem e chamadas tarifadas)"
          rows={data.venditore}
          isVenditore={true}
        />
      )}

      {tab === "operadoras" && (
        <OperatorViewPanel
          title="Resumo Consolidado de Operadoras"
          subtitle="Dados de resumo.vw_resumo_operadora (tech válido <> 0)"
          rows={data.operadoras}
          isVenditore={false}
        />
      )}

      {tab === "discadores" && <DiscadoresPanel rows={data.discadores} />}

      {tab === "pipelines" && <PipelinesPanel rows={data.pipelines} />}
    </div>
  );
}
