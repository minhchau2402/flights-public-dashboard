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
  { id: "state_late_share", label: "Share of State Late Flights (%)" },
  { id: "late_flight_count", label: "Total Late Arrivals (Count)" },
  { id: "model_b_extra_catches", label: "Model B Extra Catches" },
];

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "airport_map", givens });
  const [mode, setMode] = useUrlState("view", "heatmap");
  const [metric, setMetric] = useState("state_late_share");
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
      "Extra late arrivals caught by Model B: <b>+%{customdata[11]:,}</b><extra></extra>";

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
            size: displayRows.map((r) => 5 + 9 * Math.sqrt(Math.max(0, Number(r[metric] ?? 0)) / maxWeight)),
            color: displayRows.map((r) =>
              Number(r.state_late_rank) === 1 ? "rgba(250, 204, 21, 0.85)" : "rgba(255, 255, 255, 0.14)"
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

    Plotly.react(
      mapRef.current,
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
  }, [rows, mode, metric]);

  const totalLate = mapped.reduce((s, r) => s + Number(r.late_flight_count ?? 0), 0);
  const topStateAirports = mapped
    .filter((r) => Number(r.state_late_rank) === 1)
    .sort((a, b) => Number(b.late_flight_count ?? 0) - Number(a.late_flight_count ?? 0));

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
              Gold dots mark the <strong style={{ color: "#fde047" }}>#1 airport in each state</strong> by late-arrival volume.{" "}
              {displayRows.length.toLocaleString("en-US")} airports shown · {totalLate.toLocaleString("en-US")} late arrivals total.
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
                aria-label="Heatmap weight metric"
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
                    Weight: {m.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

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

        {topStateAirports.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "8px", marginTop: "4px" }}>
            {topStateAirports.slice(0, 8).map((r) => (
              <div
                key={`${r.origin_state}-${r.origin}`}
                style={{
                  background: "#0b0f17",
                  border: "1px solid #1e293b",
                  borderRadius: "8px",
                  padding: "8px 10px",
                  fontSize: "12px",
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
