# US Flight Delays & Late-Arrival Alert Evaluation Dashboard

**Live Dashboard:** https://minhchau2402.github.io/flights-public-dashboard/  
**Repository:** https://github.com/minhchau2402/flights-public-dashboard

## Dataset
* **Name:** US Domestic Flights Sample (`my_data_zstd.parquet`)
* **Source:** [chautran24134/flights_sample on Hugging Face](https://huggingface.co/datasets/chautran24134/flights_sample/resolve/main/my_data_zstd.parquet)
* **Grain (one row):** One scheduled US domestic commercial flight (`500,000` flights from Jan 2025 – Aug 2026; `491,116` operated, `8,884` cancelled).

## Data Loading Choice (Option A)
I chose **Option A (local Parquet in `docs/flights.parquet`, 14.1 MB)**—well under GitHub's 100 MB limit—so DuckDB-WASM loads the data once in the browser and every filter runs locally with zero server backend.

## Analytical Models & Semantic Model ([flights.malloy](flights.malloy))
* **Baseline Model A:** Flags operated flights departing `15+` minutes late (`dep_delay >= 15`).
* **Model B (Departure + Tarmac Congestion):** Flags operated flights with `dep_delay >= 15` **or** `dep_delay >= 0` with `dep_delay + taxi_out >= 42`.
* **Governance:** Uses `##! experimental.access_modifiers` (`internal:` hides 25 raw columns), `##"`, `#"`, and `#(agent)` documentation rules, plus 13 Model A/B performance measures (`model_a_*`, `model_b_*`, `recall_gain`, `f1_gain`, `model_b_extra_catches`, `model_b_extra_fp`, `state_late_share`, `state_late_rank`).
* **`model_before.malloy`:** Preserved untouched from the previous assignment for comparison.

## Dashboard Views (`dashboards/` & `docs/`)
1. **Model Evaluation (`overview`):** Main Chapter 24 evaluation dashboard with benchmarked KPIs, `?` metric tooltips, dark-mode US airport heatmap, airline/distance/monthly comparisons, clickable airport table, and CSV exports.
2. **Airport Heatmap (`airport_map`):** Dark `carto-darkmatter` Plotly heatmap highlighting each state's `#1` late-flight airport (`[ Heatmap | #1 per State | All Airports ]`).
3. **Three Visualization Layers:** Identical `model_eval_by_airline` query built in **Vega-Lite** (`eval_vega`), **React** (`eval_react`), and **Plotly** (`eval_plotly`).

## Key Bugs Caught & Fixed
1. **Integer vs. boolean delay columns:** Updated `= true` checks from the original `.malloynb` notebook to `> 0` / `= 1` for DuckDB `BIGINT` columns.
2. **Windows `malloyyo dashboard bundle` path bug (`0.2.87`):** Backslash `entryFile` (`dashboards\overview.malloy`) caused `window.__TABLE_FILES__` to bundle as `{}`; patched to map `"docs/flights.parquet": "./flights.parquet"`.
3. **Plotly `RangeError` in `malloyyo` bundle:** `malloyyo`'s `globalThis.process = { versions: {} }` shim triggered Node-branch recursion in Plotly's `isPlainObject`; resolved by clearing empty `process.versions` in [dashboards/plotly_fix.js](dashboards/plotly_fix.js) prior to importing Plotly.
