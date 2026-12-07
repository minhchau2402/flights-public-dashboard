import "./plotly_fix.js";
import React, { useEffect, useRef, useState } from "react";
import Plotly from "plotly.js-dist-min";
import { Controls, useQuery, useUrlState } from "@malloyyo/dashboard";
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

const METRICS = [
  {
    id: "state_late_share",
    label: "% of State's Late Flights (within-state share)",
    desc: "Shows which airports drive the largest share of late arrivals inside each state.",
  },
  {
    id: "late_flight_count",
    label: "Total Late Arrivals (raw flight count)",
    desc: "Highlights the highest-volume delay hubs across the entire US.",
  },
  {
    id: "model_b_extra_catches",
    label: "Model B Extra Catches (flights gained over Model A)",
    desc: "Shows where adding taxi-out time catches the most additional late flights.",
  },
];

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

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "airport_map", givens });
  const [mode, setMode] = useUrlState("view", "heatmap");
  const [metric, setMetric] = useState("state_late_share");
  const [selectedAirport, setSelectedAirport] = useState(null);
  const mapRef = useRef(null);

  const mapped = (rows || [])
    .map((r) => {
      const coords = AIRPORT_COORDS[r.origin];
      if (!coords) return null;
      return { ...r, lat: coords[0], lon: coords[1] };
    })
    .filter(Boolean);

  const displayRows = mode === "top_state" ? mapped.filter((r) => Number(r.state_late_rank) === 1) : mapped;

  useEffect(() => {
    if (!mapRef.current || !rows) return;

    const lats = displayRows.map((r) => r.lat);
    const lons = displayRows.map((r) => r.lon);
    const weights = displayRows.map((r) => Math.max(0, Number(r[metric] ?? 0)));
    const maxWeight = Math.max(1e-6, ...weights);

    const buildCustom = (list) =>
      list.map((r) => [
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
      "Scheduled flights: <b>%{customdata[5]:,}</b> · Late (15+ min): <b>%{customdata[6]:,}</b> (%{customdata[7]:.1%})<br>" +
      "Model B Recall: <b>%{customdata[8]:.1%}</b> vs. Model A %{customdata[9]:.1%} (<b>%{customdata[10]:+.1%}</b>)<br>" +
      "Extra late arrivals caught by Model B: <b>+%{customdata[11]:,}</b><br>" +
      "<i>Click marker to pin airport details below</i><extra></extra>";

    const stateLeaders = mapped.filter((r) => Number(r.state_late_rank) === 1);

    let traces = [];
    if (mode === "heatmap") {
      traces = [
        {
          type: "densitymap",
          lat: lats,
          lon: lons,
          z: weights,
          radius: 26,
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
            size: displayRows.map((r) => 6 + 10 * Math.sqrt(Math.max(0, Number(r[metric] ?? 0)) / maxWeight)),
            color: displayRows.map((r) =>
              Number(r.state_late_rank) === 1 ? "rgba(250, 204, 21, 0.88)" : "rgba(255, 255, 255, 0.16)"
            ),
          },
          customdata: buildCustom(displayRows),
          hovertemplate,
          showlegend: false,
        },
      ];
    } else if (mode === "top_state") {
      const leaderMax = Math.max(1, ...stateLeaders.map((r) => Number(r.late_flight_count ?? 0)));
      traces = [
        {
          type: "densitymap",
          lat: stateLeaders.map((r) => r.lat),
          lon: stateLeaders.map((r) => r.lon),
          z: stateLeaders.map((r) => Number(r.state_late_share ?? 0)),
          radius: 24,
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
          lat: stateLeaders.map((r) => r.lat),
          lon: stateLeaders.map((r) => r.lon),
          mode: "markers+text",
          text: stateLeaders.map((r) => r.origin),
          textposition: "top center",
          textfont: { color: "#fef08a", size: 10 },
          marker: {
            size: stateLeaders.map((r) => 8 + 18 * Math.sqrt(Math.max(0, Number(r.late_flight_count ?? 0)) / leaderMax)),
            color: stateLeaders.map((r) => Number(r.state_late_share ?? 0) * 100),
            colorscale: [
              [0.0, "#f97316"],
              [0.5, "#fb923c"],
              [1.0, "#fde047"],
            ],
            cmin: 20,
            cmax: 100,
            opacity: 0.92,
            colorbar: {
              title: { text: "State Share %", font: { color: "#cbd5e1", size: 11 } },
              tickfont: { color: "#cbd5e1", size: 10 },
              thickness: 12,
              len: 0.6,
            },
          },
          customdata: buildCustom(stateLeaders),
          hovertemplate,
          showlegend: false,
        },
      ];
    } else {
      traces = [
        {
          type: "scattermap",
          lat: lats,
          lon: lons,
          mode: "markers",
          marker: {
            size: displayRows.map((r) => 6 + 22 * Math.sqrt(Math.max(0, Number(r[metric] ?? 0)) / maxWeight)),
            color: displayRows.map((r) => Number(r.recall_gain ?? 0) * 100),
            colorscale: [
              [0.0, "#60a5fa"],
              [0.5, "#f97316"],
              [1.0, "#facc15"],
            ],
            cmin: 0,
            cmax: 8,
            opacity: 0.88,
            colorbar: {
              title: { text: "Gain (pts)", font: { color: "#cbd5e1", size: 11 } },
              tickfont: { color: "#cbd5e1", size: 10 },
              thickness: 12,
              len: 0.6,
            },
          },
          customdata: buildCustom(displayRows),
          hovertemplate,
          showlegend: false,
        },
      ];
    }

    const centerLat = displayRows.length === 1 ? displayRows[0].lat : 38.5;
    const centerLon = displayRows.length === 1 ? displayRows[0].lon : -96.2;
    const zoom = displayRows.length === 1 ? 6.5 : displayRows.length <= 15 ? 4.8 : 3.35;

    const el = mapRef.current;
    Plotly.react(
      el,
      traces,
      {
        paper_bgcolor: "#0b0f17",
        plot_bgcolor: "#0b0f17",
        margin: { l: 0, r: 0, t: 0, b: 0 },
        map: {
          style: "carto-darkmatter",
          center: { lat: centerLat, lon: centerLon },
          zoom,
        },
        hoverlabel: {
          bgcolor: "#111827",
          bordercolor: "#334155",
          font: { color: "#f8fafc", size: 12 },
        },
      },
      { displaylogo: false, responsive: true, scrollZoom: true }
    );

    const onClick = (ev) => {
      const code = ev?.points?.[0]?.customdata?.[0];
      if (!code) return;
      const found = mapped.find((r) => r.origin === code);
      if (found) setSelectedAirport(found);
    };
    el.removeAllListeners?.("plotly_click");
    el.on?.("plotly_click", onClick);
  }, [rows, mode, metric]);

  const totalLate = mapped.reduce((s, r) => s + Number(r.late_flight_count ?? 0), 0);
  const topStateAirports = mapped
    .filter((r) => Number(r.state_late_rank) === 1)
    .sort((a, b) => Number(b.late_flight_count ?? 0) - Number(a.late_flight_count ?? 0));
  const activeMetric = METRICS.find((m) => m.id === metric) || METRICS[0];

  return (
    <div
      style={{
        ...DARK_VARS,
        background: "#0b0f17",
        color: "#f1f5f9",
        maxWidth: "1260px",
        margin: "0 auto",
        padding: "18px 20px 28px",
        borderRadius: "14px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <div
        style={{
          background: "#111827",
          border: "1px solid #1e293b",
          borderRadius: "12px",
          padding: "16px 18px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "20px", fontWeight: 700, color: "#f8fafc" }}>
              Where each state&apos;s late flights concentrate
            </div>
            <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "3px" }}>
              Gold dots mark the <strong style={{ color: "#fde047" }}>#1 airport in each state</strong> by late-arrival volume. Click any airport to pin its stats ·{" "}
              {displayRows.length.toLocaleString("en-US")} airports shown ({totalLate.toLocaleString("en-US")} late arrivals).
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            <div
              style={{
                display: "inline-flex",
                background: "#0b0f17",
                border: "1px solid #334155",
                borderRadius: "8px",
                padding: "3px",
                gap: "3px",
              }}
            >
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
                      padding: "6px 12px",
                      fontSize: "12.5px",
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

            {mode !== "top_state" && (
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                aria-label="Heatmap metric"
                style={{
                  background: "#0b0f17",
                  color: "#e2e8f0",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  padding: "6px 10px",
                  fontSize: "12.5px",
                  fontWeight: 500,
                }}
              >
                {METRICS.map((m) => (
                  <option key={m.id} value={m.id}>
                    Heatmap: {m.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => downloadCsv("filtered_airports_delay_eval.csv", mapped)}
              disabled={mapped.length === 0}
              style={{
                background: "#1e293b",
                color: "#e2e8f0",
                border: "1px solid #334155",
                borderRadius: "8px",
                padding: "6px 11px",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: mapped.length ? "pointer" : "not-allowed",
              }}
            >
              Download CSV
            </button>
          </div>
        </div>

        {mode !== "top_state" && (
          <div style={{ fontSize: "12px", color: "#94a3b8" }}>
            <strong style={{ color: "#cbd5e1" }}>Active metric:</strong> {activeMetric.desc}
          </div>
        )}

        <div style={{ border: "1px solid #1e293b", borderRadius: "10px", background: "#0b0f17", padding: "4px" }}>
          <Controls />
        </div>

        {error && <div style={{ color: "#f87171", fontFamily: "monospace", fontSize: "12.5px" }}>{String(error)}</div>}
        {loading && !rows && <div style={{ color: "#94a3b8", fontSize: "13px", padding: "12px 0" }}>Loading US airport coordinates…</div>}

        <div
          ref={mapRef}
          style={{
            height: "520px",
            width: "100%",
            borderRadius: "10px",
            overflow: "hidden",
            border: "1px solid #1e293b",
          }}
        />

        {selectedAirport && (
          <div
            style={{
              background: "#0b0f17",
              border: "1px solid #2563eb",
              borderRadius: "10px",
              padding: "12px 14px",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#f8fafc" }}>
                <span style={{ color: "#fde047" }}>{selectedAirport.origin}</span> — {selectedAirport.origin_city} (Rank #{selectedAirport.state_late_rank} in {selectedAirport.origin_state} ·{" "}
                {(Number(selectedAirport.state_late_share) * 100).toFixed(1)}% of state&apos;s late flights)
              </div>
              <div style={{ fontSize: "12.5px", color: "#cbd5e1", marginTop: "4px" }}>
                Scheduled flights: <strong>{Number(selectedAirport.total_flights).toLocaleString("en-US")}</strong> · Late (15+ min):{" "}
                <strong>{Number(selectedAirport.late_flight_count).toLocaleString("en-US")}</strong> ({(Number(selectedAirport.pct_late) * 100).toFixed(1)}%) · Model B Recall:{" "}
                <strong style={{ color: "#60a5fa" }}>{(Number(selectedAirport.model_b_recall) * 100).toFixed(1)}%</strong> vs. Model A{" "}
                <strong>{(Number(selectedAirport.model_a_recall) * 100).toFixed(1)}%</strong> (+
                {(Number(selectedAirport.recall_gain) * 100).toFixed(1)} pts · +{Number(selectedAirport.model_b_extra_catches).toLocaleString("en-US")} extra caught) · Precision{" "}
                <strong>{(Number(selectedAirport.model_b_precision) * 100).toFixed(1)}%</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAirport(null)}
              style={{ background: "#1e293b", color: "#cbd5e1", border: "1px solid #334155", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", cursor: "pointer" }}
            >
              Clear
            </button>
          </div>
        )}

        {topStateAirports.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "8px", marginTop: "4px" }}>
            {topStateAirports.slice(0, 8).map((r) => (
              <button
                key={`${r.origin_state}-${r.origin}`}
                type="button"
                onClick={() => setSelectedAirport(r)}
                style={{
                  textAlign: "left",
                  background: selectedAirport?.origin === r.origin ? "#1e293b" : "#0b0f17",
                  border: selectedAirport?.origin === r.origin ? "1px solid #3b82f6" : "1px solid #1e293b",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "#f8fafc" }}>
                  <span>
                    <span style={{ color: "#fde047" }}>{r.origin}</span> ({r.origin_state})
                  </span>
                  <span style={{ color: "#60a5fa" }}>{(Number(r.state_late_share) * 100).toFixed(0)}% of state</span>
                </div>
                <div style={{ color: "#94a3b8", marginTop: "2px" }}>
                  {Number(r.late_flight_count).toLocaleString("en-US")} late · Model B {(Number(r.model_b_recall) * 100).toFixed(1)}%
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
