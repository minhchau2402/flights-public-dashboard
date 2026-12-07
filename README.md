# US Flight Delays & Operations Dashboard

## Dataset
- **Name:** US Domestic Flights Sample (`my_data_zstd.parquet`)
- **Source:** [chautran24134/flights_sample on Hugging Face](https://huggingface.co/datasets/chautran24134/flights_sample/resolve/main/my_data_zstd.parquet)
- **What one row represents:** One scheduled US domestic commercial flight (500,000 flights spanning January 2025 through August 2026), including carrier, origin/destination airports, distance, departure/arrival delays, delay causes, cancellations, and diversions.

## Data Loading Choice (Option A)
I chose **Option A (local Parquet in `docs/flights.parquet`)**.
- The compressed Parquet file is **14.1 MB**, well under GitHub's 100 MB file limit.
- Storing it in `docs/` means the browser downloads the dataset once when opening the dashboard, after which every filter change runs instantaneously inside DuckDB-WASM without waiting on cross-site network requests.
- Storing it in `docs/` means the browser downloads the dataset once when opening the dashboard, after which every filter change runs instantaneously inside DuckDB-WASM without waiting on cross-site network requests.

## Filter Menus & Questions Answered
1. **Origin State (`ORIGIN_STATE`, dropdown):** Filters all KPIs and charts to flights departing from a specific state, and dynamically narrows the **Airlines** multi-select menu to airlines operating in that state.
2. **Airlines (`AIRLINE`, multi-select):** Compares one or more carriers side by side across monthly delay causes, diversion rates, and airport performance.
3. **Flight Distance (`DISTANCE_RANGE`, range slider, 0–5,100 mi):** Helps answer whether short-haul vs. long-haul flights have higher arrival delays, cancellations, or diversions.
4. **Flight Date (`FLIGHT_PERIOD`, date range):** Lets viewers isolate specific months or seasons (e.g., summer travel vs. winter weather months) to inspect delay trends.

## What the AI Caught / Fixed During Build
  1. In the original `.malloynb` semantic model, `carrier_delay`, `weather_delay`, `nas_delay`, `late_aircraft_delay`, and `diverted` were written with `= true`, whereas in the Parquet file those columns are `BIGINT` (`> 0` minutes or `0`/`1`), so they had to be updated to `> 0` and `diverted = 1`.
  2. When first creating `index.malloy`, `export: flights` failed `malloyyo lint` because Malloy's re-export syntax requires `export { flights }` (and `##"` for model-level descriptions), which `malloyyo lint` caught immediately.
  3. On Windows, `malloyyo dashboard bundle` (`0.2.87`) wrote `window.__TABLE_FILES__ = {};` in `docs/assets/model-files.js` because `entryFile` used a backslash (`dashboards\overview.malloy`), causing DuckDB-WASM to fail with `No files found that match the pattern "docs/flights.parquet"`. Testing the bundled site in the browser caught this, and adding `"docs/flights.parquet":"./flights.parquet"` to `window.__TABLE_FILES__` (along with explicit light-mode `--dash-*` CSS variables for dark-mode OS contrast) fixed it.