import React from "react";
import { Controls, VegaChart } from "@malloyyo/dashboard";

const DARK_AXIS = {
  labelColor: "#cbd5e1",
  titleColor: "#94a3b8",
  gridColor: "#1e293b",
  domainColor: "#334155",
  tickColor: "#334155",
};

const spec = {
  $schema: "https://vega.github.io/schema/vega-lite/v5.json",
  width: "container",
  height: 430,
  background: "transparent",
  config: { axis: DARK_AXIS, view: { stroke: null } },
  layer: [
    {
      mark: { type: "bar", color: "#334155", height: 16, cornerRadiusEnd: 4, tooltip: true },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" }, title: null, axis: { labelLimit: 160 } },
        x: { field: "model_b_recall", type: "quantitative", title: "Late-Arrival Recall (%)", axis: { format: ".0%" }, scale: { domain: [0, 1] } },
        tooltip: [
          { field: "airline", type: "nominal", title: "Airline" },
          { field: "model_b_recall", type: "quantitative", title: "Model B Recall", format: ".1%" },
          { field: "model_a_recall", type: "quantitative", title: "Model A Recall (Baseline)", format: ".1%" },
          { field: "recall_gain", type: "quantitative", title: "Gain (Model B - A)", format: "+.1%" },
          { field: "vs_avg_b_recall", type: "quantitative", title: "vs. All-Airlines Avg", format: "+.1%" },
          { field: "model_b_precision", type: "quantitative", title: "Model B Precision", format: ".1%" },
          { field: "model_b_extra_catches", type: "quantitative", title: "Extra Late Flights Caught", format: "," },
          { field: "operated_flights", type: "quantitative", title: "Sample Size (n operated)", format: "," },
        ],
      },
    },
    {
      mark: { type: "tick", color: "#94a3b8", thickness: 2.5, size: 20 },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" } },
        x: { field: "model_a_recall", type: "quantitative" },
      },
    },
    {
      mark: { type: "point", filled: true, size: 90, color: "#3b82f6", tooltip: true },
      encoding: {
        y: { field: "airline", type: "nominal", sort: { field: "recall_gain", order: "descending" } },
        x: { field: "model_b_recall", type: "quantitative" },
        tooltip: [
          { field: "airline", type: "nominal", title: "Airline" },
          { field: "model_b_recall", type: "quantitative", title: "Model B Recall", format: ".1%" },
          { field: "model_a_recall", type: "quantitative", title: "Model A Recall (Baseline)", format: ".1%" },
          { field: "recall_gain", type: "quantitative", title: "Gain (Model B - A)", format: "+.1%" },
          { field: "vs_avg_b_recall", type: "quantitative", title: "vs. All-Airlines Avg", format: "+.1%" },
          { field: "model_b_precision", type: "quantitative", title: "Model B Precision", format: ".1%" },
          { field: "model_b_extra_catches", type: "quantitative", title: "Extra Late Flights Caught", format: "," },
          { field: "operated_flights", type: "quantitative", title: "Sample Size (n operated)", format: "," },
        ],
      },
    },
  ],
};

export default function Dashboard({ givens }) {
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
          Vega-Lite: Model B Improves Late-Arrival Recall on Every Carrier
        </div>
        <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px" }}>
          Gray bar + blue dot = Model B Recall · Light tick = Baseline Model A Recall · Hover any airline for benchmark gap and sample size n.
        </div>
      </div>
      <div style={{ border: "1px solid #1e293b", borderRadius: "10px", background: "#111827", padding: "4px" }}>
        <Controls />
      </div>
      <div style={{ background: "#111827", border: "1px solid #1e293b", borderRadius: "12px", padding: "16px" }}>
        <VegaChart spec={spec} query="eval_vega" givens={givens} />
      </div>
    </div>
  );
}
