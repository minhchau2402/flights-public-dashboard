import "./plotly_fix.js";
import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { Controls, useQuery } from "@malloyyo/dashboard";

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "eval_plotly", givens });
  const chartRef = useRef(null);

  useEffect(() => {
    if (!rows || !chartRef.current) return;

    const airlines = rows.map((r) => r.airline);
    const modelB = rows.map((r) => Number(r.model_b_recall ?? 0));
    const modelA = rows.map((r) => Number(r.model_a_recall ?? 0));
    const customData = rows.map((r, idx) => [
      Number(r.model_a_recall ?? 0),
      Number(r.recall_gain ?? 0),
      Number(r.vs_avg_b_recall ?? 0),
      Number(r.model_b_precision ?? 0),
      Number(r.model_b_extra_catches ?? 0),
      Number(r.operated_flights ?? 0),
      idx + 1,
      rows.length,
    ]);

    Plotly.react(
      chartRef.current,
      [
        {
          name: "Baseline Model A (dep >= 15)",
          type: "bar",
          orientation: "h",
          y: airlines,
          x: modelA,
          marker: { color: "#64748b" },
          customdata: customData,
          hovertemplate:
            "<b>%{y}</b> — Baseline Model A<br>" +
            "Recall: %{x:.1%}<br>" +
            "Sample size: n = %{customdata[5]:,} operated flights<extra></extra>",
        },
        {
          name: "Model B (Dep + Taxi-Out)",
          type: "bar",
          orientation: "h",
          y: airlines,
          x: modelB,
          marker: { color: "#3b82f6" },
          customdata: customData,
          hovertemplate:
            "<b>%{y}</b> (Rank #%{customdata[6]} of %{customdata[7]} by gain)<br>" +
            "Model B Recall: <b>%{x:.1%}</b> (Model A: %{customdata[0]:.1%})<br>" +
            "Gain vs. Model A: <b>%{customdata[1]:+.1%}</b> · vs. all airlines: %{customdata[2]:+.1%}<br>" +
            "Model B Precision: %{customdata[3]:.1%} · Extra caught: +%{customdata[4]:,}<br>" +
            "Sample size: n = %{customdata[5]:,} operated flights<extra></extra>",
        },
      ],
      {
        barmode: "group",
        paper_bgcolor: "rgba(0,0,0,0)",
        plot_bgcolor: "rgba(0,0,0,0)",
        font: { color: "#cbd5e1" },
        xaxis: { title: "Late-Arrival Recall (%)", tickformat: ".0%", range: [0, 1], gridcolor: "#1e293b", zerolinecolor: "#334155" },
        yaxis: { autorange: "reversed", automargin: true },
        legend: { orientation: "h", y: -0.18, font: { color: "#cbd5e1" } },
        margin: { l: 145, r: 24, t: 16, b: 60 },
        hoverlabel: { bgcolor: "#0b0f17", bordercolor: "#334155", font: { color: "#f8fafc" } },
      },
      { displaylogo: false, responsive: true }
    );
  }, [rows]);

  return (
    <div
      style={{
        "--dash-bg": "#0b0f17",
        "--dash-fg": "#f1f5f9",
        "--dash-muted": "#94a3b8",
        "--dash-border": "#1e293b",
        "--dash-accent": "#2563eb",
        "--dash-control-bg": "#1e293b",
        "--dash-controls-bg": "#111827",
        "--dash-chip-bg": "#1d4ed8",
        "--dash-chip-fg": "#eff6ff",
        "--dash-panel-bg": "#111827",
        colorScheme: "dark",
        background: "#0b0f17",
        color: "#f1f5f9",
        maxWidth: "1000px",
        margin: "0 auto",
        padding: "20px",
        borderRadius: "14px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <div>
        <div style={{ fontSize: "20px", fontWeight: 700, color: "#f8fafc" }}>
          Plotly: Model B Improves Late-Arrival Recall on Every Carrier
        </div>
        <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px" }}>
          Neutral gray = Baseline Model A · Blue = Model B · Hover for recall delta, precision, extra flights caught, and sample size n.
        </div>
      </div>

      <div style={{ border: "1px solid #1e293b", borderRadius: "10px", background: "#111827", padding: "4px" }}>
        <Controls />
      </div>

      <div style={{ background: "#111827", border: "1px solid #1e293b", borderRadius: "12px", padding: "16px" }}>
        {error && <div style={{ color: "#f87171", fontFamily: "monospace", fontSize: "12.5px" }}>{String(error)}</div>}
        {loading && !rows && <div style={{ color: "#94a3b8", fontSize: "13px" }}>Loading Plotly chart…</div>}
        <div ref={chartRef} style={{ height: 480 }} />
      </div>
    </div>
  );
}
