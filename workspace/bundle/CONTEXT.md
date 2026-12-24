# EU AI Act Compliance Guide for Open-Source AI Developers and Maintainers — Portable OKF v0.3 + ICM Routing Map (`CONTEXT.md`)

> Primary-authority regulatory analysis of Regulation (EU) 2024/1689 (as amended through July 2026) governing open-source AI systems, general-purpose AI models, monetization boundaries, value-chain fine-tuning duties, enforcement timelines, and administrative penalties.

Portable, vendor-neutral **Open Knowledge Format (`OKF v0.3`, `okf_version: "0.3"`)** bundle (5 concepts: 1 `human-reviewed`, 4 `machine-confirmed`, 30 cited source entry/entries · License: `Apache-2.0`). Consumable by **any** AI agent, LLM, IDE, or RAG pipeline (Gemini, Claude, ChatGPT, Grok, Cursor, local Gemma/Llama, or deterministic code) with **zero runtime dependencies**.

---

## Consumer Rules (`OKF v0.3` §§5 & 11.2)

1. **Progressive Disclosure:** Start at [`index.md`](index.md) or [`llms.txt`](llms.txt) and load only the concept files needed for the user query.
2. **Current Lifecycle (`status`):** Treat `stable` (or omitted `status`) concepts as current. Treat `draft`, `deprecated` (follow `superseded_by`), and unknown `status` values as non-current.
3. **Current-Only Trust (`trust_tier`):** Compute trust strictly from `verified[]` events where `verified[].at >= generated.at` (`human:<id>` -> `human-reviewed`; `<producer>/<version>` -> `machine-confirmed`; none or older than `generated.at` -> `unverified`).
4. **Freshness & Verbatim Provenance:** Treat `now >= stale_after` (or unparseable `stale_after`) as stale ("re-check upstream"), and preserve inline `[^source-id]` citations bound to `frontmatter.sources[]`.

---

## Concept Routing Table

| Concept | Type | Status | Trust Tier | Freshness | Sources |
| :--- | :--- | :--- | :--- | :--- | ---: |
| [Regulation (EU) 2024/1689 — General-Purpose AI Models & Open-Source Rules (Articles 51, 53, 54, 55)](references/eu-ai-act-gpai-open-source.md) | `Reference` | `stable` | `machine-confirmed` (`eu-cellar-open-data-sync/1.0`) | fresh (until `2027-06-17T12:50:19Z`) | 1 |
| [Regulation (EU) 2024/1689 — Scope, Open-Source Exemptions & Value Chain (Articles 2, 25; Recitals 102–105)](references/eu-ai-act-oss-scope-and-exemptions.md) | `Reference` | `stable` | `machine-confirmed` (`eu-cellar-open-data-sync/1.0`) | fresh (until `2027-06-17T12:50:19Z`) | 1 |
| [Regulation (EU) 2024/1689 — Prohibited Practices, High-Risk Classification & Transparency (Articles 5, 6, 50)](references/eu-ai-act-prohibited-and-high-risk.md) | `Reference` | `stable` | `machine-confirmed` (`eu-cellar-open-data-sync/1.0`) | fresh (until `2027-06-17T12:50:19Z`) | 1 |
| [Regulation (EU) 2024/1689 — Penalties, GPAI Fines & Application Timeline (Articles 99, 101, 113)](references/eu-ai-act-timeline-and-penalties.md) | `Reference` | `stable` | `machine-confirmed` (`eu-cellar-open-data-sync/1.0`) | fresh (until `2027-06-17T12:50:19Z`) | 1 |
| [EU AI Act Compliance Guide for Open-Source AI Developers and Maintainers](research/eu-ai-act-compliance-guide-for-open-source.md) | `Regulatory Guide` | `stable` | `human-reviewed` (`human:Cato-Paus-Skrede`) | fresh (until `2027-01-18T12:58:25Z`) | 26 |

---

## Bundle Entrypoints & Surfaces

* [`index.md`](index.md) — Official OKF v0.3 progressive-disclosure directory index (`okf_version: "0.3"`).
* [`llms.txt`](llms.txt) — Standard `llms.txt` machine-readable index for web crawlers and external LLMs.
* [`log.md`](log.md) — Chronological OKF v0.3 bundle audit log (`## YYYY-MM-DD`).
* [`a2ui.html`](a2ui.html) — Self-contained offline A2UI v1.0 interactive Studio surface.
* [`viz.html`](viz.html) — Self-contained offline Cytoscape.js OKF v0.3 provenance graph explorer.
