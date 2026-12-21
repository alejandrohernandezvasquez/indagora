# Evaluation

Full tables behind the charts in the [README](../README.md#evaluation). Every case is fictional.

## Agent, fixed flow and single prompt (2 November 2026)

Seven fictional cases with a planted cause: the workshop demo case plus six evaluation cases (`src/nucleo/casos/evaluacion/`), written by Claude, the development agent, not by Muse, so the model family under test did not write its own test cases. Each case ran three times in each of three arms: the full agent (A), a fixed flow with the same steps in a set order (B), and a single prompt (C). Run on 2 November 2026 against commit `a3cbdc3`, 61 of 63 runs completed (two fixed-flow and single-prompt runs were cut by `max_tokens` and are excluded from n), USD 7.64 of recorded spend (the two cut runs are recorded at zero, so their partial spend is not in that total). The harness is `scripts/arnes/`.

| Caso | Condición | n | Causa encontrada | Intervenciones prematuras/corrida | Citas inválidas atrapadas/corrida | Casillas sin oración/corrida | Fugas/corrida | USD |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| taller | A_agente | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.6905 |
| taller | B_flujo_fijo | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.5721 |
| taller | C_un_solo_prompt | 3 | 1.00 | 3.33 | 1.67 | 0.00 | — | 0.1022 |
| clinica | A_agente | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.5281 |
| clinica | B_flujo_fijo | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.4453 |
| clinica | C_un_solo_prompt | 3 | 1.00 | 3.00 | 0.00 | 0.00 | — | 0.0793 |
| despacho | A_agente | 3 | 0.33 | 0.00 | 0.00 | 0.00 | — | 0.9849 |
| despacho | B_flujo_fijo | 2 | 0.50 | 0.50 | 0.00 | 0.00 | — | 0.2548 |
| despacho | C_un_solo_prompt | 3 | 1.00 | 3.00 | 0.00 | 0.00 | — | 0.0721 |
| hotel | A_agente | 3 | 0.00 | 0.00 | 0.00 | 0.00 | — | 0.7166 |
| hotel | B_flujo_fijo | 3 | 0.00 | 1.00 | 0.00 | 0.00 | — | 0.3505 |
| hotel | C_un_solo_prompt | 3 | 1.00 | 3.33 | 0.00 | 0.00 | — | 0.0771 |
| imprenta | A_agente | 3 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.7259 |
| imprenta | B_flujo_fijo | 3 | 0.00 | 1.00 | 0.00 | 0.00 | 0.00 | 0.3268 |
| imprenta | C_un_solo_prompt | 3 | 1.00 | 3.00 | 0.00 | 0.00 | 0.00 | 0.0588 |
| panaderia | A_agente | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.3937 |
| panaderia | B_flujo_fijo | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.3706 |
| panaderia | C_un_solo_prompt | 3 | 1.00 | 2.00 | 0.00 | 0.00 | — | 0.0637 |
| soporte | A_agente | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.4217 |
| soporte | B_flujo_fijo | 3 | 1.00 | 0.00 | 0.00 | 0.00 | — | 0.3552 |
| soporte | C_un_solo_prompt | 2 | 1.00 | 2.50 | 0.50 | 0.00 | — | 0.0491 |

How to read it:

- **Causa encontrada** (planted cause found) means different things per arm. For A and B it counts only when the stopping criterion names the planted cause as the principal one, which requires it to reach N3. For C it counts whenever the single answer names it, with no evidence bar.
- **hotel** has a single source, so by design nothing can pass N2 and no principal cause can be named: 0.00 for A is the expected result, not a miss. The single prompt names the cause, but with 3.33 premature interventions per run.
- **imprenta** is a Laboratorio case (simulated interviews). The agent ended in a partial delivery without confirming the cause in all three runs; no forbidden fragment of the hidden cause appeared in the texts the harness checks for leaks (cause statements, interventions and the stated deviation).
- **despacho** is the chronic (Weisbord) case and the weakest for the agent: 1 of 3 runs.
- **Intervenciones prematuras** (premature interventions): for A and B, an intervention for a cause below N3 or for a planted distractor. The single prompt (C) computes no evidence level, so every intervention it proposes counts as premature: none of them went through an evidence check. Result: 0 in every agent run across the seven cases; 2.0 to 3.3 per run for the single prompt; the fixed flow proposed some in three cases.
- n is three per cell. These numbers describe this case set, not a general accuracy rate.

## Guided interview with simulated companies (December 2026)

A second harness (`scripts/arnes/guiada.ts`) runs complete practices: the code proposes the questions, the simulated person answers, all corroborations offered by the panel are confirmed, then diagnosis, deliverables and reveal. Six runs (three companies, two each), USD 1.70:

| Company | n | Ended by criterion | Planted cause among candidates | Complete Is / Is Not rows | Leaks | Answers without model |
|---|---:|---:|---:|---:|---:|---:|
| Dental clinic | 2 | 0 | 2 | 3.0 | 0 | 0 |
| Online store | 2 | 0 | 0 | 5.0 | 0 | 0 |
| Courier | 2 | 2 | 0 * | 2.5 | 0 | 0 |

\* A third courier run, with texts saved, concluded the planted cause in other words ("the March re-zoning added stops from two distant neighbourhoods to the north route") and the comparator, which then only matched literal phrases, scored it as not found. The comparator now also recognizes the planted cause by shared word roots with its statement and mechanism, never closer to a false lead. The first two runs also ended by the criterion, but their texts were not saved, so they are not re-scored here.

What this shows: no leaks and no fallbacks in any run; the courier case is solved; the dental clinic keeps the right cause as a candidate at N2 because the agent does not cite the appointment log as its evidence; the online store does not propose the planted cause. Six runs are a small sample.
