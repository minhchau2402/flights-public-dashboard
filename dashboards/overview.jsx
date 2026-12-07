import "./plotly_fix.js";
import React, { useEffect, useRef, useState } from "react";
import Plotly from "plotly.js-dist-min";
import { Controls, VegaChart, useQuery } from "@malloyyo/dashboard";
import { AIRPORT_COORDS } from "./airport_coords.js";

const DARK_VARS = {
  "--dash-bg": "#0b0f17",
  "--dash-fg": "#f1f5f9",
  "--dash-muted": "#94a3b8",
  "--dash-border": "#1e293b",
  "--dash-accent": "#2563eb",
  "--dash-accent-fg": "#ffffff",
  "--dash-control-bg": "#1e293b",
  "--dash-controls-bg": "#111827",
  "--dash-chip-bg": "#1d4ed8",
  "--dash-chip-fg": "#eff6ff",
  "--dash-panel-bg": "#111827",
  "--dash-radius": "10px",
  colorScheme: "dark",
};

const fmtPct = (v, d = 1) => (v == null ? "—" : `${(Number(v) * 100).toFixed(d)}%`);
const fmtDeltaPts = (v, d = 1) => {
  if (v == null) return "—";
  const pts = Number(v) * 100;
  return `${pts >= 0 ? "+" : ""}${pts.toFixed(d)} pts`;
};
const fmtInt = (v) => (v == null ? "—" : Number(v).toLocaleString("en-US"));

function downloadCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DARK_AXIS = {
  labelColor: "#cbd5e1",
  titleColor: "#94a3b8",
  gridColor: "#1e293b",
  domainColor: "#334155",
  tickColor: "#334155",
};

const airlineCompareSpec = {
  $schema: "https://vega.github.io/schema/vega-lite/v5.json",
  width: "container",
  height: 320,
  background: "transparent",
  config: { axis: DARK_AXIS, legend: { labelColor: "#cbd5e1", titleColor: "#94a3b8" }, view: { stroke: null } },
  layer: [
    {
      mark: { type: "bar", color: "#334155", height: 14, cornerRadiusEnd: 4, tooltip: true },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" }, title: null, axis: { labelLimit: 150 } },
        x: { field: "model_b_recall", type: "quantitative", title: "Late-Arrival Recall (%)", axis: { format: ".0%" }, scale: { domain: [0, 1] } },
        tooltip: [
          { field: "airline", type: "nominal", title: "Airline" },
          { field: "model_b_recall", type: "quantitative", title: "Model B Recall", format: ".1%" },
          { field: "model_a_recall", type: "quantitative", title: "Model A Recall", format: ".1%" },
          { field: "recall_gain", type: "quantitative", title: "Recall Gain (B - A)", format: "+.1%" },
          { field: "model_b_precision", type: "quantitative", title: "Model B Precision", format: ".1%" },
          { field: "model_b_extra_catches", type: "quantitative", title: "Extra Late Flights Caught", format: "," },
          { field: "operated_flights", type: "quantitative", title: "Operated Flights (n)", format: "," },
        ],
      },
    },
    {
      mark: { type: "tick", color: "#94a3b8", thickness: 2.5, size: 18 },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" } },
        x: { field: "model_a_recall", type: "quantitative" },
      },
    },
    {
      mark: { type: "point", filled: true, size: 75, color: "#3b82f6", tooltip: true },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" } },
        x: { field: "model_b_recall", type: "quantitative" },
        tooltip: [
          { field: "airline", type: "nominal", title: "Airline" },
          { field: "model_b_recall", type: "quantitative", title: "Model B Recall", format: ".1%" },
          { field: "model_a_recall", type: "quantitative", title: "Model A Recall", format: ".1%" },
          { field: "recall_gain", type: "quantitative", title: "Recall Gain (B - A)", format: "+.1%" },
          { field: "model_b_precision", type: "quantitative", title: "Model B Precision", format: ".1%" },
          { field: "model_b_extra_catches", type: "quantitative", title: "Extra Late Flights Caught", format: "," },
          { field: "operated_flights", type: "quantitative", title: "Operated Flights (n)", format: "," },
        ],
      },
    },
  ],
};

const distanceCompareSpec = {
  $schema: "https://vega.github.io/schema/vega-lite/v5.json",
  width: "container",
  height: 320,
  background: "transparent",
  config: { axis: DARK_AXIS, legend: { labelColor: "#cbd5e1", titleColor: "#94a3b8" }, view: { stroke: null } },
  transform: [
    { fold: ["model_a_f1", "model_b_f1"], as: ["model_key", "f1_score"] },
    {
      calculate: "datum.model_key === 'model_a_f1' ? 'Model A (Baseline: dep >= 15)' : 'Model B (Dep + Taxi-Out)'",
      as: "Model",
    },
  ],
  mark: { type: "bar", cornerRadiusTopLeft: 4, cornerRadiusTopRight: 4, tooltip: true },
  encoding: {
    x: { field: "distance_band", type: "nominal", sort: null, title: "Flight Distance Band", axis: { labelAngle: 0 } },
    xOffset: { field: "Model" },
    y: { field: "f1_score", type: "quantitative", title: "F1 Score", axis: { format: ".0%" }, scale: { domain: [0, 1] } },
    color: {
      field: "Model",
      type: "nominal",
      scale: {
        domain: ["Model A (Baseline: dep >= 15)", "Model B (Dep + Taxi-Out)"],
        range: ["#64748b", "#3b82f6"],
      },
      legend: { orient: "bottom", title: null },
    },
    tooltip: [
      { field: "distance_band", type: "nominal", title: "Distance Band" },
      { field: "Model", type: "nominal" },
      { field: "f1_score", type: "quantitative", title: "F1 Score", format: ".1%" },
      { field: "model_b_recall", type: "quantitative", title: "Model B Recall", format: ".1%" },
      { field: "model_a_recall", type: "quantitative", title: "Model A Recall", format: ".1%" },
      { field: "f1_gain", type: "quantitative", title: "F1 Gain (B - A)", format: "+.1%" },
      { field: "operated_flights", type: "quantitative", title: "Operated Flights (n)", format: "," },
    ],
  },
};

const monthlyTrendSpec = {
  $schema: "https://vega.github.io/schema/vega-lite/v5.json",
  width: "container",
  height: 290,
  background: "transparent",
  config: { axis: DARK_AXIS, legend: { labelColor: "#cbd5e1", titleColor: "#94a3b8" }, view: { stroke: null } },
  transform: [
    { fold: ["model_a_recall", "model_b_recall"], as: ["model_key", "recall"] },
    {
      calculate: "datum.model_key === 'model_a_recall' ? 'Model A (Baseline)' : 'Model B (Dep + Taxi-Out)'",
      as: "Model",
    },
  ],
  mark: { type: "line", point: { filled: true, size: 50 }, strokeWidth: 2.5, tooltip: true },
  encoding: {
    x: { field: "mth", type: "temporal", title: "Month", axis: { format: "%b %Y" } },
    y: { field: "recall", type: "quantitative", title: "Recall (%)", axis: { format: ".0%" }, scale: { domain: [0.6, 0.95] } },
    color: {
      field: "Model",
      type: "nominal",
      scale: {
        domain: ["Model A (Baseline)", "Model B (Dep + Taxi-Out)"],
        range: ["#94a3b8", "#3b82f6"],
      },
      legend: { orient: "bottom", title: null },
    },
    strokeDash: {
      field: "Model",
      type: "nominal",
      scale: {
        domain: ["Model A (Baseline)", "Model B (Dep + Taxi-Out)"],
        range: [[5, 4], [1, 0]],
      },
      legend: null,
    },
    tooltip: [
      { field: "mth", type: "temporal", title: "Month", format: "%B %Y" },
      { field: "Model", type: "nominal" },
      { field: "recall", type: "quantitative", title: "Recall", format: ".1%" },
      { field: "recall_gain", type: "quantitative", title: "Model B Gain", format: "+.1%" },
      { field: "operated_flights", type: "quantitative", title: "Operated Flights (n)", format: "," },
    ],
  },
};

const cardStyle = {
  background: "#111827",
  border: "1px solid #1e293b",
  borderRadius: "12px",
  padding: "16px 18px",
  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.28)",
};

function AirportHeatmapCard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "map_airports", givens });
  const [mode, setMode] = useState("heatmap");
  const [pinnedAirport, setPinnedAirport] = useState(null);
  const mapRef = useRef(null);

  const mapped = (rows || [])
    .map((r) => {
      const coords = AIRPORT_COORDS[r.origin];
      if (!coords) return null;
      return { ...r, lat: coords[0], lon: coords[1] };
    })
    .filter(Boolean);

  useEffect(() => {
    if (!mapRef.current || !rows) return;
    const showList = mode === "top_state" ? mapped.filter((r) => Number(r.state_late_rank) === 1) : mapped;
    const lats = showList.map((r) => r.lat);
    const lons = showList.map((r) => r.lon);
    const weights = showList.map((r) => Math.max(0, Number(r.state_late_share ?? 0)));
    const maxWeight = Math.max(1e-6, ...weights);

    const customdata = showList.map((r) => [
      r.origin,
      r.origin_city,
      r.origin_state,
      Number(r.state_late_rank ?? 0),
      Number(r.state_late_share ?? 0),
      Number(r.total_flights ?? 0),
      Number(r.late_flight_count ?? 0),
      Number(r.pct_late ?? 0),
      Number(r.model_b_recall ?? 0),
      Number(r.model_a_recall ?? 0),
      Number(r.recall_gain ?? 0),
      Number(r.model_b_extra_catches ?? 0),
    ]);

    const hovertemplate =
      "<b>%{customdata[0]} — %{customdata[1]}</b><br>" +
      "Rank in %{customdata[2]}: <b>#%{customdata[3]}</b> (<b>%{customdata[4]:.1%}</b> of %{customdata[2]} late flights)<br>" +
      "Flights: <b>%{customdata[5]:,}</b> · Late: <b>%{customdata[6]:,}</b> (%{customdata[7]:.1%})<br>" +
      "Model B Recall: <b>%{customdata[8]:.1%}</b> vs. A %{customdata[9]:.1%} (<b>%{customdata[10]:+.1%}</b>)<br>" +
      "Extra catches: <b>+%{customdata[11]:,}</b> · <i>Click to pin details</i><extra></extra>";

    const traces =
      mode === "heatmap"
        ? [
            {
              type: "densitymap",
              lat: lats,
              lon: lons,
              z: weights,
              radius: 24,
              opacity: 0.88,
              colorscale: [
                [0.0, "rgba(0,0,0,0)"],
                [0.15, "rgba(124,45,18,0.65)"],
                [0.4, "rgba(234,88,12,0.85)"],
                [0.7, "rgba(249,115,22,0.95)"],
                [1.0, "rgba(253,224,71,1)"],
              ],
              showscale: false,
              hoverinfo: "skip",
            },
            {
              type: "scattermap",
              lat: lats,
              lon: lons,
              mode: "markers",
              marker: {
                size: showList.map((r) => 5 + 9 * Math.sqrt(Math.max(0, Number(r.state_late_share ?? 0)) / maxWeight)),
                color: showList.map((r) =>
                  Number(r.state_late_rank) === 1 ? "rgba(250, 204, 21, 0.85)" : "rgba(255, 255, 255, 0.14)"
                ),
              },
              customdata,
              hovertemplate,
              showlegend: false,
            },
          ]
        : mode === "top_state"
          ? [
              {
                type: "densitymap",
                lat: lats,
                lon: lons,
                z: weights,
                radius: 22,
                opacity: 0.65,
                colorscale: [
                  [0.0, "rgba(0,0,0,0)"],
                  [0.3, "rgba(234,88,12,0.7)"],
                  [1.0, "rgba(253,224,71,0.95)"],
                ],
                showscale: false,
                hoverinfo: "skip",
              },
              {
                type: "scattermap",
                lat: lats,
                lon: lons,
                mode: "markers+text",
                text: showList.map((r) => r.origin),
                textposition: "top center",
                textfont: { color: "#fef08a", size: 10 },
                marker: {
                  size: showList.map((r) => 7 + 14 * Math.sqrt(Math.max(0, Number(r.state_late_share ?? 0)) / maxWeight)),
                  color: "#fde047",
                  opacity: 0.9,
                },
                customdata,
                hovertemplate,
                showlegend: false,
              },
            ]
          : [
              {
                type: "scattermap",
                lat: lats,
                lon: lons,
                mode: "markers",
                marker: {
                  size: showList.map((r) => 6 + 18 * Math.sqrt(Math.max(0, Number(r.late_flight_count ?? 0)) / Math.max(1, ...showList.map((x) => Number(x.late_flight_count ?? 0))))),
                  color: showList.map((r) => Number(r.recall_gain ?? 0) * 100),
                  colorscale: [
                    [0.0, "#60a5fa"],
                    [0.5, "#f97316"],
                    [1.0, "#facc15"],
                  ],
                  cmin: 0,
                  cmax: 8,
                  opacity: 0.88,
                },
                customdata,
                hovertemplate,
                showlegend: false,
              },
            ];

    const centerLat = showList.length === 1 ? showList[0].lat : 38.5;
    const centerLon = showList.length === 1 ? showList[0].lon : -96.2;
    const zoom = showList.length === 1 ? 6.4 : showList.length <= 15 ? 4.6 : 3.25;

    const el = mapRef.current;
    Plotly.react(
      el,
      traces,
      {
        paper_bgcolor: "#0b0f17",
        plot_bgcolor: "#0b0f17",
        margin: { l: 0, r: 0, t: 0, b: 0 },
        map: { style: "carto-darkmatter", center: { lat: centerLat, lon: centerLon }, zoom },
        hoverlabel: { bgcolor: "#111827", bordercolor: "#334155", font: { color: "#f8fafc", size: 12 } },
      },
      { displaylogo: false, responsive: true, scrollZoom: true }
    );

    const onClick = (ev) => {
      const code = ev?.points?.[0]?.customdata?.[0];
      if (!code) return;
      const found = mapped.find((r) => r.origin === code);
      if (found) setPinnedAirport(found);
    };
    el.removeAllListeners?.("plotly_click");
    el.on?.("plotly_click", onClick);
  }, [rows, mode]);

  return (
    <div style={cardStyle}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
        <div>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Where each state&apos;s late arrivals &amp; Model B gains concentrate
          </div>
          <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "3px" }}>
            Heatmap weighted by <strong style={{ color: "#cbd5e1" }}>% of each state&apos;s late flights</strong> · Gold dots mark each state&apos;s <strong style={{ color: "#fde047" }}>#1 delay airport</strong> · Click any airport to pin stats.
          </div>
        </div>

        <div style={{ display: "inline-flex", background: "#0b0f17", border: "1px solid #334155", borderRadius: "8px", padding: "3px", gap: "3px" }}>
          {[
            { id: "heatmap", label: "Heatmap" },
            { id: "top_state", label: "#1 per State" },
            { id: "airports", label: "All Airports" },
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                style={{
                  border: "none",
                  borderRadius: "6px",
                  padding: "5px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  background: active ? "#2563eb" : "transparent",
                  color: active ? "#ffffff" : "#94a3b8",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && <div style={{ color: "#f87171", fontSize: "12.5px", fontFamily: "monospace" }}>{String(error)}</div>}
      {loading && !rows && <div style={{ color: "#94a3b8", fontSize: "13px" }}>Loading US airport map…</div>}
      <div ref={mapRef} style={{ height: "410px", width: "100%", borderRadius: "10px", overflow: "hidden", border: "1px solid #1e293b" }} />

      {pinnedAirport && (
        <div
          style={{
            marginTop: "10px",
            background: "#0b0f17",
            border: "1px solid #2563eb",
            borderRadius: "10px",
            padding: "10px 14px",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div style={{ fontSize: "12.5px", color: "#e2e8f0" }}>
            <strong style={{ color: "#fde047" }}>{pinnedAirport.origin}</strong> ({pinnedAirport.origin_city}) ·{" "}
            <strong>#{pinnedAirport.state_late_rank} in {pinnedAirport.origin_state}</strong> (
            {fmtPct(pinnedAirport.state_late_share, 1)} of state&apos;s late flights) ·{" "}
            <strong>{fmtInt(pinnedAirport.total_flights)}</strong> flights ·{" "}
            <strong>{fmtPct(pinnedAirport.pct_late, 1)}</strong> late · Model B Recall{" "}
            <strong style={{ color: "#60a5fa" }}>{fmtPct(pinnedAirport.model_b_recall, 1)}</strong> (
            {fmtDeltaPts(pinnedAirport.recall_gain, 1)} vs. A, +{fmtInt(pinnedAirport.model_b_extra_catches)} caught)
          </div>
          <button
            type="button"
            onClick={() => setPinnedAirport(null)}
            style={{ background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "6px", padding: "3px 9px", fontSize: "12px", cursor: "pointer" }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

function BusiestAirportsTable({ givens }) {
  const { rows, loading, error } = useQuery({ query: "top_airports", givens });
  const [selected, setSelected] = useState(null);

  if (error) return <div style={{ color: "#f87171", fontSize: "12.5px", fontFamily: "monospace" }}>{String(error)}</div>;
  if (loading && !rows) return <div style={{ color: "#94a3b8", fontSize: "13px" }}>Loading airport breakdown…</div>;
  if (!rows || rows.length === 0) return <div style={{ color: "#94a3b8", fontSize: "13px" }}>No flights match the selected filters.</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
          Top 10 busiest origin airports by scheduled volume (click a row for details)
        </div>
        <button
          type="button"
          onClick={() => downloadCsv("busiest_airports_eval.csv", rows)}
          style={{ background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "6px", padding: "4px 10px", fontSize: "11.5px", fontWeight: 600, cursor: "pointer" }}
        >
          Download CSV
        </button>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12.5px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8", textAlign: "left" }}>
              <th style={{ padding: "8px 6px" }}>Airport</th>
              <th style={{ padding: "8px 6px" }}>City</th>
              <th style={{ padding: "8px 6px", textAlign: "right" }}>Flights (n)</th>
              <th style={{ padding: "8px 6px", textAlign: "right" }}>Late Rate</th>
              <th style={{ padding: "8px 6px", textAlign: "right" }}>Model B Recall</th>
              <th style={{ padding: "8px 6px", textAlign: "right" }}>Gain vs A</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const gainPts = Number(r.recall_gain ?? 0) * 100;
              const isSel = selected?.origin === r.origin;
              return (
                <tr
                  key={r.origin || i}
                  onClick={() => setSelected(isSel ? null : r)}
                  style={{
                    borderBottom: "1px solid #1e293b",
                    background: isSel ? "#1e293b" : i % 2 === 0 ? "#111827" : "#0f172a",
                    cursor: "pointer",
                  }}
                >
                  <td style={{ padding: "7px 6px", fontWeight: 700, color: "#f8fafc" }}>{r.origin}</td>
                  <td style={{ padding: "7px 6px", color: "#94a3b8" }}>{r.origin_city}</td>
                  <td style={{ padding: "7px 6px", textAlign: "right", color: "#e2e8f0" }}>{fmtInt(r.total_flights)}</td>
                  <td style={{ padding: "7px 6px", textAlign: "right", color: "#cbd5e1" }}>{fmtPct(r.pct_late, 1)}</td>
                  <td style={{ padding: "7px 6px", textAlign: "right", fontWeight: 600, color: "#60a5fa" }}>{fmtPct(r.model_b_recall, 1)}</td>
                  <td style={{ padding: "7px 6px", textAlign: "right" }}>
                    <span style={{ background: gainPts >= 4 ? "#1e3a8a" : "#1e293b", color: gainPts >= 4 ? "#93c5fd" : "#cbd5e1", padding: "2px 7px", borderRadius: "999px", fontWeight: 600 }}>
                      +{gainPts.toFixed(1)} pts
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {selected && (
        <div style={{ marginTop: "8px", padding: "8px 10px", borderRadius: "8px", background: "#0b0f17", border: "1px solid #2563eb", fontSize: "12px", color: "#cbd5e1" }}>
          <strong style={{ color: "#f8fafc" }}>{selected.origin}</strong> ({selected.origin_city}): Avg departure delay{" "}
          <strong>{Number(selected.avg_dep_delay ?? 0).toFixed(1)} min</strong> · Cancellation rate{" "}
          <strong>{fmtPct(selected.percent_cancelled, 2)}</strong> · Model B Recall{" "}
          <strong style={{ color: "#60a5fa" }}>{fmtPct(selected.model_b_recall, 1)}</strong> ({fmtDeltaPts(selected.recall_gain, 1)} over Baseline Model A).
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ givens }) {
  const { rows: kpiRows, loading: kpiLoading, error: kpiError } = useQuery({ query: "kpi_summary", givens });
  const { rows: airlineRows } = useQuery({ query: "eval_airlines", givens });
  const k = kpiRows?.[0] || {};
  const busy = kpiLoading && !kpiRows;

  const extraCatches = Number(k.model_b_extra_catches ?? 0);
  const extraFp = Number(k.model_b_extra_fp ?? 0);
  const catchRatio = extraFp > 0 ? (extraCatches / extraFp).toFixed(1) : "—";

  const kpis = [
    {
      label: "Model B Recall",
      tip: "Recall = % of all actual late arrivals (15+ min) that the alert catches early. Higher recall means fewer surprise late arrivals for passengers.",
      value: busy ? "…" : fmtPct(k.model_b_recall, 1),
      delta: busy ? "" : `${fmtDeltaPts(k.recall_gain, 1)} vs. Model A (${fmtPct(k.model_a_recall, 1)})`,
      sub: `n = ${fmtInt(k.late_flight_count)} late arrivals`,
      accent: "#3b82f6",
      positive: Number(k.recall_gain ?? 0) >= 0,
    },
    {
      label: "Model B Precision",
      tip: "Precision = % of flagged flights that actually arrive 15+ min late. High precision means gate teams aren't wasting time on false alarms.",
      value: busy ? "…" : fmtPct(k.model_b_precision, 1),
      delta: busy ? "" : `${fmtDeltaPts(k.precision_diff, 1)} vs. Model A (${fmtPct(k.model_a_precision, 1)})`,
      sub: `n = ${fmtInt(k.model_b_alerts)} alerts · ${k.model_b_lift != null ? Number(k.model_b_lift).toFixed(2) : "—"}x lift`,
      accent: "#64748b",
      positive: Number(k.precision_diff ?? 0) >= -0.01,
    },
    {
      label: "Model B F1 Score",
      tip: "F1 Score = combined balance of Precision and Recall (0%–100%). A higher F1 means better overall alert quality without trading away accuracy.",
      value: busy ? "…" : fmtPct(k.model_b_f1, 1),
      delta: busy ? "" : `${fmtDeltaPts(k.f1_gain, 1)} vs. Model A (${fmtPct(k.model_a_f1, 1)})`,
      sub: `n = ${fmtInt(k.operated_flights)} operated flights`,
      accent: "#3b82f6",
      positive: Number(k.f1_gain ?? 0) >= 0,
    },
    {
      label: "Extra Late Flights Caught",
      tip: "False Positive Rate (FPR) = % of on-time flights mistakenly flagged. Moving from 5.8% to 6.3% FPR adds extra false alarms, weighed here against real late flights caught.",
      value: busy ? "…" : `+${fmtInt(k.model_b_extra_catches)}`,
      delta: busy ? "" : `vs. +${fmtInt(extraFp)} false alarms (${catchRatio} catches / false alarm)`,
      sub: `FPR: ${fmtPct(k.model_b_fpr, 1)} vs. ${fmtPct(k.model_a_fpr, 1)} (Model A)`,
      accent: "#f97316",
      positive: true,
    },
    {
      label: "DOT Late Arrival Rate",
      tip: "Official U.S. DOT definition: flights arriving 15+ minutes after schedule. Overall rate includes cancelled flights in the denominator.",
      value: busy ? "…" : fmtPct(k.pct_late, 1),
      delta: busy ? "" : `${fmtPct(k.late_rate_operated, 1)} of operated flights`,
      sub: `n = ${fmtInt(k.total_flights)} scheduled flights`,
      accent: "#64748b",
      neutral: true,
    },
  ];

  return (
    <div
      style={{
        ...DARK_VARS,
        background: "#0b0f17",
        color: "#f1f5f9",
        borderRadius: "14px",
        maxWidth: "1260px",
        margin: "0 auto",
        padding: "18px 20px 32px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
        <div style={{ borderLeft: "4px solid #3b82f6", paddingLeft: "14px", flex: "1 1 640px" }}>
          <div style={{ fontSize: "21px", fontWeight: 700, color: "#f8fafc", letterSpacing: "-0.01em" }}>
            Adding Tarmac Congestion Catches +3.9 pts More Late Arrivals With Nearly Identical Precision
          </div>
          <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px" }}>
            <strong style={{ color: "#e2e8f0" }}>Why Model B wins:</strong> Standard alerts (<strong style={{ color: "#cbd5e1" }}>Model A</strong>) only flag flights leaving 15+ min late.{" "}
            <strong style={{ color: "#60a5fa" }}>Model B</strong> also flags flights delayed 0–14 min at the gate once total ground + taxi-out time hits 42+ min — catching{" "}
            <strong style={{ color: "#f8fafc" }}>{busy ? "…" : `+${fmtInt(extraCatches)}`}</strong> extra late arrivals at a cost of{" "}
            <strong style={{ color: "#f8fafc" }}>{busy ? "…" : `+${fmtInt(extraFp)}`}</strong> false alarms ({catchRatio} real catches per extra false alert).
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv("airline_model_evaluation.csv", airlineRows)}
          disabled={!airlineRows || airlineRows.length === 0}
          style={{
            background: "#1e293b",
            color: "#e2e8f0",
            border: "1px solid #334155",
            borderRadius: "8px",
            padding: "8px 13px",
            fontSize: "12.5px",
            fontWeight: 600,
            cursor: airlineRows?.length ? "pointer" : "not-allowed",
          }}
        >
          Download Filtered Airline CSV
        </button>
      </div>

      <div style={{ border: "1px solid #1e293b", borderRadius: "10px", background: "#111827", padding: "4px" }}>
        <Controls />
      </div>

      {kpiError && (
        <div style={{ background: "#450a0a", border: "1px solid #7f1d1d", color: "#fca5a5", borderRadius: "10px", padding: "10px 14px", fontSize: "12.5px", fontFamily: "monospace" }}>
          {String(kpiError)}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: "12px" }}>
        {kpis.map((item) => (
          <div
            key={item.label}
            title={item.tip}
            style={{ ...cardStyle, borderTop: `3px solid ${item.accent}`, padding: "14px 16px" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {item.label}
              </span>
              <span
                title={item.tip}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "16px",
                  height: "16px",
                  borderRadius: "999px",
                  border: "1px solid #475569",
                  color: "#94a3b8",
                  fontSize: "10.5px",
                  fontWeight: 700,
                  cursor: "help",
                }}
              >
                ?
              </span>
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: "#f8fafc", marginTop: "4px" }}>
              {item.value}
            </div>
            <div style={{ fontSize: "12px", fontWeight: 600, marginTop: "4px", color: item.neutral ? "#94a3b8" : item.positive ? "#60a5fa" : "#fbbf24" }}>
              {item.delta}
            </div>
            <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>
              {item.sub}
            </div>
          </div>
        ))}
      </div>

      <AirportHeatmapCard givens={givens} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "16px" }}>
        <div style={cardStyle}>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Model B Boosts Recall on Every Carrier, Led by United (+6.7 pts) and Republic (+5.6 pts)
          </div>
          <div style={{ fontSize: "12px", color: "#94a3b8", margin: "3px 0 10px" }}>
            Blue dot = Model B Recall · Light tick = Baseline Model A Recall · Sorted by Recall Gain
          </div>
          <VegaChart spec={airlineCompareSpec} query="eval_airlines" givens={givens} />
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Model B Wins on F1 Across Every Distance Band (Strongest Under 1,500 Miles)
          </div>
          <div style={{ fontSize: "12px", color: "#94a3b8", margin: "3px 0 10px" }}>
            Comparing F1 Score (harmonic mean of precision &amp; recall) by route distance
          </div>
          <VegaChart spec={distanceCompareSpec} query="eval_distance" givens={givens} />
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Model B Outperforms Baseline Model A in All 20 Months (Jan 2025 – Aug 2026)
          </div>
          <div style={{ fontSize: "12px", color: "#94a3b8", margin: "3px 0 10px" }}>
            Solid blue = Model B Recall · Dashed gray = Model A Recall
          </div>
          <VegaChart spec={monthlyTrendSpec} query="eval_month" givens={givens} />
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
            Congested Hub Airports See the Highest Alert Recall Lift Under Model B
          </div>
          <BusiestAirportsTable givens={givens} />
        </div>
      </div>
    </div>
  );
}
