import React, { useState } from "react";
import { Controls, useQuery } from "@malloyyo/dashboard";

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "eval_react", givens });
  const [hover, setHover] = useState(null);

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
          React: Model B Improves Late-Arrival Recall on Every Carrier
        </div>
        <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px" }}>
          Dark track = 100% scale · Light tick = Baseline Model A · Blue bar = Model B Recall · Point at a row to inspect benchmark delta and n.
        </div>
      </div>

      <div style={{ border: "1px solid #1e293b", borderRadius: "10px", background: "#111827", padding: "4px" }}>
        <Controls />
      </div>

      <div style={{ background: "#111827", border: "1px solid #1e293b", borderRadius: "12px", padding: "16px 18px" }}>
        {error && <div style={{ color: "#f87171", fontFamily: "monospace", fontSize: "12.5px" }}>{String(error)}</div>}
        {loading && !rows && <div style={{ color: "#94a3b8", fontSize: "13px" }}>Loading airline evaluation…</div>}
        {rows && rows.length === 0 && <div style={{ color: "#94a3b8", fontSize: "13px" }}>No flights match the current filters.</div>}

        {rows && rows.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {rows.map((r, idx) => {
              const bPct = Number(r.model_b_recall ?? 0) * 100;
              const aPct = Number(r.model_a_recall ?? 0) * 100;
              const gain = Number(r.recall_gain ?? 0) * 100;
              const isHovered = hover?.airline === r.airline;
              return (
                <div
                  key={r.airline}
                  onMouseEnter={() => setHover({ ...r, rank: idx + 1, totalCount: rows.length })}
                  onMouseLeave={() => setHover(null)}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "165px 1fr 145px",
                    alignItems: "center",
                    gap: "12px",
                    padding: "5px 8px",
                    borderRadius: "8px",
                    background: isHovered ? "#1e293b" : "transparent",
                    cursor: "default",
                  }}
                >
                  <div style={{ fontSize: "13px", fontWeight: isHovered ? 700 : 500, color: "#f1f5f9" }}>
                    {r.airline}
                  </div>
                  <div style={{ position: "relative", height: "18px", background: "#1e293b", borderRadius: "4px" }}>
                    <div
                      style={{
                        width: `${Math.min(100, bPct)}%`,
                        height: "100%",
                        background: isHovered ? "#60a5fa" : "#2563eb",
                        borderRadius: "4px",
                        transition: "width 150ms ease",
                      }}
                    />
                    <div
                      title={`Baseline Model A: ${aPct.toFixed(1)}%`}
                      style={{
                        position: "absolute",
                        left: `${Math.min(100, aPct)}%`,
                        top: "-2px",
                        width: "3px",
                        height: "22px",
                        background: "#cbd5e1",
                        borderRadius: "2px",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "12.5px", textAlign: "right", color: "#f8fafc", fontVariantNumeric: "tabular-nums" }}>
                    <strong>{bPct.toFixed(1)}%</strong>{" "}
                    <span style={{ color: "#60a5fa", fontWeight: 600 }}>({gain >= 0 ? "+" : ""}{gain.toFixed(1)})</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div
          style={{
            marginTop: "14px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#0b0f17",
            border: "1px solid #1e293b",
            fontSize: "13px",
            color: "#e2e8f0",
          }}
        >
          {hover ? (
            <>
              <strong>{hover.airline}</strong> (#{hover.rank} of {hover.totalCount} by gain): Model B catches{" "}
              <strong>{(Number(hover.model_b_recall) * 100).toFixed(1)}%</strong> vs. Model A{" "}
              <strong>{(Number(hover.model_a_recall) * 100).toFixed(1)}%</strong> (
              <strong>+{(Number(hover.recall_gain) * 100).toFixed(1)} pts</strong>,{" "}
              {Number(hover.vs_avg_b_recall) >= 0 ? "+" : ""}
              {(Number(hover.vs_avg_b_recall) * 100).toFixed(1)} pts vs. all-airlines avg) · Precision{" "}
              <strong>{(Number(hover.model_b_precision) * 100).toFixed(1)}%</strong> ·{" "}
              <strong>+{Number(hover.model_b_extra_catches).toLocaleString("en-US")}</strong> extra late flights caught (n ={" "}
              {Number(hover.operated_flights).toLocaleString("en-US")} operated flights).
            </>
          ) : (
            "Point at any airline bar to inspect Model B vs. Model A benchmark gap, precision, extra catches, and sample size n."
          )}
        </div>
      </div>
    </div>
  );
}
