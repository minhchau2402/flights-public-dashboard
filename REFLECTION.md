# Executive Decision Brief & Technical Reflection

## Part 1: Executive Decision Brief

### Business Context & Analytical Models Compared
Airline gate and customer-operations managers must decide **which departing flights to flag for proactive passenger rebooking and gate-turnaround support** before delays cascade into missed connections. Using 500,000 scheduled US domestic flights (January 2025–August 2026; 491,116 operated flights and 8,884 cancellations), this dashboard compares two classification alert rules:
* **Baseline Model A (Departure Threshold):** Flags an operated flight once departure delay reaches **15+ minutes** (`dep_delay >= 15`).
* **Model B (Departure + Tarmac Congestion Rule):** Flags an operated flight if `dep_delay >= 15`, **or** if it leaves `0–14` minutes late with combined departure delay plus taxi-out time of **42+ minutes** (`dep_delay + taxi_out >= 42`).

### Performance Metrics Chosen & Why
All metrics are defined in [flights.malloy](flights.malloy) over **non-cancelled operated flights** (`is_late` = arrived 15+ min late):
* **Recall** (`model_*_tp / late_flight_count`): share of actual late arrivals caught early.
* **Precision** (`model_*_tp / model_*_alerts`): share of flagged flights that actually arrive 15+ min late.
* **F1 Score** (`2 * Precision * Recall / (Precision + Recall)`): balanced harmonic mean of precision and recall.
* **False Positive Rate (FPR)** (false alarms / non-cancelled on-time flights) and **Lift** (`model_b_precision / late_rate_operated`).

We rejected **raw overall accuracy** because only `22.7%` of operated flights arrive late—an imbalanced dataset where a "never alert" rule still scores `77.3%` accuracy while missing every late flight. Precision and recall directly capture the gate team's trade-off between early passenger recovery and wasted interventions.

### Model Evaluation Results
Overall (`n = 491,116` operated flights; `111,704` late arrivals), **Model B outperforms Baseline Model A**:
* **Recall jumps from `79.8%` to `83.7%` (`+3.9` percentage points)**, catching **4,325 additional late flights** (`93,467` vs. `89,142`).
* **Precision stays nearly unchanged at `79.7%`** vs. `80.2%` (`-0.5` pts; `3.50x` lift), while **F1 rises from `80.0%` to `81.6%` (`+1.7` pts)**.
* **FPR increases modestly from `5.8%` to `6.3%` (`+1,749` extra false alarms)**—achieving **2.5 real late-flight catches per extra false alarm**.

Across segments, Model B gains the most at congested hub carriers and on short/medium routes: **United Airlines** recall climbs `+6.7` pts (`72.5%` → `79.2%`), **Republic Airways** `+5.6` pts (`72.7%` → `78.3%`), and **ORD** `+8.2` pts (`78.4%` → `86.5%`, `+546` catches). On routes **under 500 miles** (`n = 163,957`), Model B reaches `84.5%` F1 (`+1.9` pts). However, both models still struggle on **3,000+ mile** flights (`70.6%` recall, `64.2%` precision) and carriers like **Alaska Airlines** (`75.9%` recall), where en-route headwinds or destination arrival congestion happen after takeoff.

### Strategic Business Recommendation
**Adopt Model B nationwide as the default gate-alert rule, prioritizing congested hubs (`ORD`, `DEN`, `ATL`, `DFW`, `CLT`) and carriers with long taxi queues.** Gate teams gain 4,325 early rebooking opportunities while keeping precision near 80%. **Trade-offs:** Model B adds ~1,749 false alerts (best handled via automated app alerts rather than manual gate holds) and waits until wheels-off for its taxi-out trigger. Post-rollout, monitor **Model B Precision**, **Recall**, **FPR**, and **missed-connection rebooking rate** weekly by hub and distance band.

---

## Part 2: Technical & Design Reflection

### Before and After the Semantic Model
In `model_before.malloy`, raw columns (`arr_delay`, `dep_delay`, `cancelled`, `taxi_out`) were publicly exposed and `arr_late` counted any `arr_delay > 0` (`37.1%`). In the improved [flights.malloy](flights.malloy), I added `##! experimental.access_modifiers` to mark 25 raw columns `internal:` (verified: querying `cancelled` fails with `'cancelled' is internal`), added `##"`, `#"`, and `#(agent)` governance rules enforcing the U.S. DOT 15+ min rule, and defined 14 Model A/B evaluation metrics. When asked *"How often are flights late?"*, the before-model returned `37.1%` (`> 0` min), whereas the governed model enforces `pct_late = 22.3%` (cancelled included) and `late_rate_operated = 22.7%`.

### Vega-Lite vs. React vs. Plotly

| Dimension | Vega-Lite (`eval_vega`) | React (`eval_react`) | Plotly (`eval_plotly`) |
|---|---|---|---|
| **Time to get right** | Fast (~10 min) once JSON field names matched Malloy output. | Moderate (~25 min) for layout, hover state, and bar scaling. | Moderate (~20 min), plus fixing `window.process.versions` in `malloyyo`'s bundle. |
| **Visual look** | Crisp layered bar + tick + dot chart, though less obvious at first glance. | Clean custom bar rows with inline percentages and delta badges. | Familiar side-by-side grouped bars with clear model colors. |
| **Mouse-over quality** | Structured multi-field tooltip with rank, gap, and `n`. | Live detail summary bar below the chart; never obscures bars. | Rich HTML `hovertemplate` with rank, delta, extra catches, and `n`. |
| **What makes you choose it** | Rapid standard charts via a declarative JSON spec. | Custom KPI cards, scorecards, and interactive tables. | Grouped comparisons, zoom/pan, and geographic heatmaps (`densitymap`). |

For the main `overview` dashboard, I combined **React** (KPI cards + clickable airport table), **Vega-Lite** (airline, distance, and monthly comparisons), and **Plotly** (dark-mode US airport heatmap).

### Dashboard Design & A/B Feedback
* **Chapter 24 self-improvement:** I replaced early multi-color gradient cards with a restrained dark-slate and blue palette, added action titles, and paired every KPI with Model A benchmarks and `n`.
* **User A/B testing & changes pushed:** *(Replace the role labels and 5-second test notes below with your two real testers' responses before submitting!)*
  * **Tester 1 ([Role, e.g., frequent flyer]):** In the 5-second test, immediately saw `83.7%` vs. `79.8%` recall and `+4,325` catches. Preferred **React** over **Vega-Lite** (inline numbers beat layered ticks), and found *F1*, *FPR*, and *Dep + Taxi-Out* confusing.
  * **Tester 2 ([Role, e.g., analytics classmate]):** Preferred **Model Evaluation** and **Plotly** side-by-side bars over **Vega-Lite**. Requested clearer heatmap labels, `5.8% → 6.3%` FPR cost context, clickable airport stats, and CSV export.
  * **Changes pushed:** Added **`?` plain-English tooltips**, a plain-language summary banner, the **`+4,325` vs. `+1,749` (`2.5:1`)** false-alarm ratio, **`% of State's Late Flights`** labeling, **click-to-pin airport stats**, and **Download CSV** buttons.
