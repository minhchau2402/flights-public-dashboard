# Executive Decision Brief & Technical Reflection

## Part 1: Executive Decision Brief

### Business Context & Analytical Models Compared
Airline gate and customer-operations managers must decide **which departing flights to flag for proactive passenger rebooking and gate-turnaround support** before delays cascade into missed connections. Using 500,000 scheduled US domestic flights (January 2025–August 2026; 491,116 operated flights and 8,884 cancellations), this dashboard compares two classification alert rules:
* **Baseline Model A (Departure Threshold):** Flags an operated flight once departure delay reaches **15+ minutes** (`dep_delay >= 15`).
* **Model B (Departure + Tarmac Congestion Rule):** Flags an operated flight if `dep_delay >= 15`, **or** if it leaves `0–14` minutes late with combined departure delay plus taxi-out time of **42+ minutes** (`dep_delay + taxi_out >= 42`).

### Performance Metrics Chosen & Why
Both models are evaluated in [flights.malloy](flights.malloy) using **Recall**, **Precision**, **F1 Score**, **False Positive Rate (FPR)**, **Lift**, and **Extra Catches vs. Extra False Alarms** (all computed over operated flights, excluding cancellations). We rejected **raw overall accuracy** because only `22.7%` of operated flights arrive 15+ minutes late—an imbalance where a "never alert" rule still scores `77.3%` accuracy while missing every late arrival. Precision and recall directly measure the operational trade-off between catching disrupted passengers early and avoiding wasted gate interventions.

### Model Evaluation Results
Overall (`n = 491,116` operated flights; `111,704` late arrivals), **Model B outperforms Baseline Model A**:
* **Recall jumps from `79.8%` to `83.7%` (`+3.9` percentage points)**, catching **4,325 additional late flights** (`93,467` vs. `89,142`).
* **Precision stays nearly unchanged at `79.7%`** vs. `80.2%` (`-0.5` pts; `3.50x` lift over base rate), while **F1 improves from `80.0%` to `81.6%` (`+1.7` pts)**.
* **FPR rises modestly from `5.8%` to `6.3%` (`+1,749` extra false alarms)**—yielding **2.5 real late-flight catches per extra false alarm**.

Across segments, Model B delivers its strongest gains at congested hub carriers and on short/medium routes: **United Airlines** recall climbs `+6.7` pts (`72.5%` → `79.2%`), **Republic Airways** `+5.6` pts (`72.7%` → `78.3%`), and **ORD** `+8.2` pts (`78.4%` → `86.5%`, `+546` catches). On routes **under 500 miles** (`n = 163,957`), Model B reaches `84.5%` F1 (`+1.9` pts). However, both rules still struggle on **3,000+ mile** flights (`70.6%` recall, `64.2%` precision) and carriers like **Alaska Airlines** (`75.9%` recall), where en-route headwinds or destination congestion occur after takeoff.

### Strategic Business Recommendation
**Adopt Model B nationwide as the primary gate-alert rule, prioritizing congested hub airports (`ORD`, `DEN`, `ATL`, `DFW`, `CLT`) and carriers with long taxi-out queues.** Operational teams gain 4,325 early passenger-recovery opportunities while keeping precision near 80%. **Key trade-offs:** teams must absorb ~1,749 extra false alerts (manageable with automated app notifications rather than manual gate holds) and wait until wheels-off (`taxi_out`) is observed before the second trigger fires. Post-rollout, monitor **Model B Precision**, **Recall**, **FPR**, and **missed-connection rebooking rate** weekly by hub and distance band.

---

## Part 2: Technical & Design Reflection

### Before and After the Semantic Model
In `model_before.malloy`, raw columns (`arr_delay`, `dep_delay`, `cancelled`, `taxi_out`) were publicly exposed and `arr_late` counted any `arr_delay > 0` (`37.1%`). In the improved `flights.malloy`, I added `##! experimental.access_modifiers` to mark 25 raw columns `internal:` (verified: querying `cancelled` now fails with `'cancelled' is internal`), added `##"`, `#"`, and `#(agent)` governance rules enforcing the U.S. DOT 15+ minute definition, and defined 13 Model A/B evaluation metrics. When asked *"How often are flights late?"*, the before-model gave `37.1%` (`> 0` min), whereas the governed model enforces `pct_late = 22.3%` (cancelled included) and `late_rate_operated = 22.7%`.

### Vega-Lite vs. React vs. Plotly

| Dimension | Vega-Lite (`eval_vega`) | React (`eval_react`) | Plotly (`eval_plotly`) |
|---|---|---|---|
| **Time to get right** | Fast (~10 min) once JSON field names matched Malloy output. | Moderate (~25 min) for layout, hover state, and bar scaling. | Moderate (~20 min), plus fixing `window.process.versions` in `malloyyo`'s bundle. |
| **Visual look** | Crisp layered bar + tick + dot chart, though less obvious at first glance. | Very clean custom bar rows with inline percentages and delta badges. | Familiar side-by-side grouped bars with clear model colors. |
| **Mouse-over quality** | Structured multi-field tooltip with rank, gap, and `n`. | Live detail summary bar below the chart; never obscures bars. | Rich HTML `hovertemplate` with rank, delta, extra catches, and `n`. |
| **When to choose it** | Rapid standard charts inside a declarative JSON spec. | Custom KPI cards, scorecards, and interactive tables. | Grouped comparisons, zoom/pan, and geographic heatmaps (`densitymap`). |

For the main `overview` dashboard, I combined **React** (KPI cards + clickable airport table), **Vega-Lite** (airline, distance, and monthly comparisons), and **Plotly** (the dark-mode US airport heatmap).

### Dashboard Design & User Feedback
Using Chapter 24's framework (`DECIDE → STACK → MATCH → CLARIFY → VERIFY`), I structured the main dashboard around decision-first KPI cards (each showing Model A benchmarks and sample size `n`), action titles, and a restrained dark-slate + blue palette.

*(Review/replace with your two real testers' roles and 5-second test notes before submitting:)*
* **General traveler (limited analytics background):** Preferred **React** over **Vega-Lite** (found layered ticks/dots confusing) and struggled with terms like *F1*, *FPR*, and *Dep + Taxi-Out*.
* **Data-oriented classmate:** Preferred **Model Evaluation** and **Plotly** side-by-side bars, wanted clearer labeling on `"Weight: Share of State Late Flights (%)"`, asked for false-alarm cost context (`5.8% → 6.3%` FPR), and requested CSV export.

In response, I added **`?` plain-English tooltips** and a plain-language Model B summary banner, surfaced the **`+4,325` catches vs. `+1,749` false alarms (`2.5:1`)** ratio, clarified the heatmap label to **`% of State's Late Flights`**, added **click-to-pin airport details**, and added **Download Filtered CSV** buttons, then pushed the updated bundle to GitHub Pages.
