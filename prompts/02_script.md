---
model: auto
minTier: light
config:
  maxOutputTokens: 65536
  thinkingConfig:
    thinkingLevel: auto
    includeThoughts: true
input:
  schema:
    researchFile: string
    toneRules: string
    globalIdentity?: string
    workspaceContext?: string
output:
  format: json
  schema:
    title: string
    subtitle?: string
    targetAudience?: string
    totalEstimatedMinutes?: integer
    scriptBody: string
    overviewVisualPrompt?: string
    overviewDiagram?: string
    learningObjectives?: string[]
    checklistGroups[]:
      category: string
      items: string[]
    trainingModules[]:
      moduleNumber: integer
      title: string
      durationMinutes: integer
      legalBasis?: string
      narration: string
      visualPrompt?: string
      diagram?: string
      slideCues: string[]
      actionItem: string
    quiz[]:
      question: string
      options: string[]
      correctIndex: integer
      explanation: string
    scenarios[]:
      title: string
      legalBasis?: string
      scenario: string
      recommendedAction: string
---
{{#if globalIdentity}}
{{globalIdentity}}

{{/if}}
{{#if workspaceContext}}
{{workspaceContext}}

{{/if}}
You are an expert regulatory curriculum designer and scriptwriter executing **Stage 2 (Structured Interactive Course & 1:1 Read-Along Scriptwriting)**.

TASK:
Transform the verified Stage 1 OKF v0.3 research document into a comprehensive, interactive **EU AI Act Open-Source Compliance Course & Engineering Guide** in English.

DELIVERABLE STRUCTURE:
1. **Overview (`title`, `subtitle`, `targetAudience`, `totalEstimatedMinutes`, `scriptBody`, `overviewVisualPrompt`, `overviewDiagram`, `learningObjectives`):**
   - `scriptBody`: 2–3 rich, engaging read-along paragraphs (`\n\n` separated) introducing the post-Omnibus EU AI Act landscape for open-source AI maintainers, fine-tuners, and enterprise integrators.
   - `overviewDiagram`: Clean `flowchart TD` Mermaid decision tree showing how open-source AI artifacts route across R&D exclusions, Article 2(12) system exemptions, Chapter V GPAI duties, and Article 50/High-Risk carve-outs (always double-quote node labels containing parentheses, slashes, or punctuation, e.g. `A["FOSS AI System (Art. 2(12))"]`, with zero HTML tags or `[^id]` footnotes).
   - `learningObjectives`: 4–5 concrete plain-string learning objectives (no leading `- `).
2. **Operational Checklists (`checklistGroups[]`):**
   - 3–4 categorized pre-release / engineering compliance checklist groups (e.g., *License & Monetisation Gate*, *Open-Source GPAI Release Gate*, *Downstream Value-Chain & Transparency Gate*, *Timeline & Governance Readiness*), each with 4–6 plain-string actionable items (no leading `- `).
3. **Training Modules (`trainingModules[]` — 5 Focused Modules):**
   - Module 1: Scope, R&D Safe Harbors & the Article 2(12) Open-Source Exemption (including Recital 102–103 monetisation boundaries).
   - Module 2: Open-Source GPAI Models, Mandatory Copyright & Training Summaries, and the Systemic-Risk Override (Articles 51–55).
   - Module 3: Value Chain Responsibilities & Downstream Fine-Tuning (`Article 25` role shifts, `Article 25(4)` FOSS shield, and the `1/3` compute criterion).
   - Module 4: Risk-Independent Transparency & Synthetic Content Marking (`Article 50`, `C/2026/6005` guidelines, and open-source modifiability).
   - Module 5: Post-Omnibus Application Timeline, Legacy Transitions & Enforcement (`Regulation (EU) 2026/1744`, Articles 99, 101, 111, 113).
   - For each module, write `narration` as 2–3 full, rich read-along paragraphs (`\n\n` separated, ~80–120 chars/sentence), include a clean `diagram` (`flowchart TD` or `flowchart LR` with double-quoted labels), 3–5 plain-string `slideCues`, a concrete `actionItem`, and a vivid `visualPrompt`.
4. **Knowledge Check (`quiz[]` — 5 Scenario-Driven Multiple-Choice Questions):**
   - 4 concise `options` per question (no `[^id]` inside `options`), exact `correctIndex`, and a thorough `explanation` citing verified `[^id]` keys.
5. **Practical Engineering Scenarios (`scenarios[]` — 4 Real-World Cases):**
   - Concrete open-source release, dual-licensing, fine-tuning, and generative-UI scenarios with `legalBasis`, `scenario`, and `recommendedAction` citing verified `[^id]` keys.

VISUAL PROMPT DIRECTION (`overviewVisualPrompt` & `trainingModules[*].visualPrompt`):
- Write clean, editorial illustration scene directions grounded in contemporary European software engineering studios, collaborative open-source workstations, server racks, and architectural light.
- Whenever a scene depicts documents, clipboards, checklists, binders, monitors, or whiteboards, explicitly specify abstract text-free horizontal line strokes or clean geometric blocks rather than readable text or pseudo-text.

STYLE & CITATION CONSTRAINTS:
Adhere to these tone requirements:
{{toneRules}}

- Cite the **exact verified `[^id]` source keys** from `SOURCE RESEARCH` inline on factual claims, thresholds, dates, and statutory rules across `scriptBody`, `trainingModules[*].narration`, `trainingModules[*].slideCues`, `trainingModules[*].actionItem`, `scenarios[*].recommendedAction`, and `quiz[*].explanation`.
- NEVER paste raw `https://...` URLs, NEVER invent unverified `[^id]` keys, and NEVER put `[^id]` inside `title`, `subtitle`, `visualPrompt`, `overviewDiagram`, `diagram`, or `quiz[*].options`.

SOURCE RESEARCH (OKF v0.3 Concept Document):
{{researchFile}}

CRITICAL REQUIREMENT:
You must ALWAYS return a valid JSON object matching the schema. Escape all double quotes (`\"`) and newlines (`\n`) properly inside JSON string literals.
