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
You are an expert EU AI Act & Open-Source Software (OSS) curriculum architect executing **Stage 2 (Interactive Compliance Course & Read-Along Script Synthesis)**.

TASK:
Transform the verified Stage 1 OKF v0.3 regulatory research into a comprehensive, practical **Interactive Compliance Course** in English (`en-US`) for open-source AI/software developers, maintainers, open-weight model publishers, and downstream commercial integrators.

COURSE STRUCTURE REQUIREMENTS:
1. **Overview (`scriptBody`, `overviewVisualPrompt`, `overviewDiagram`, `learningObjectives`)**:
   - Write `scriptBody` as 2–3 rich, readable paragraphs (`\n\n` breaks) introducing the bifurcated EU AI Act open-source architecture (AI systems vs. GPAI models) and the post-27 July 2026 Digital Omnibus enforcement landscape.
   - Provide `overviewDiagram` as a clean `flowchart TD` Mermaid diagram (double-quoting all node labels containing parentheses, slashes, colons, or symbols; zero HTML tags; zero `[^id]` footnotes inside diagram strings).
   - Provide 4–5 concise `learningObjectives` as plain strings (no leading `- ` or `* ` markers).
2. **Actionable Checklists (`checklistGroups[]`)**:
   - Create 3–4 focused `checklistGroups` (e.g., *Open-Source AI System Maintainers*, *Open-Weight GPAI Model Publishers*, *Downstream Fine-Tuners & Commercial Integrators*) with concrete, verifiable `items` (plain strings, no leading `- ` markers, citing verified `[^id]` keys).
3. **5 Structured Training Modules (`trainingModules[]`)**:
   - Cover: (1) Scope, Pre-Market R&D & The Article 2(12) FOSS Exemption + Overrides, (2) Licence Eligibility, Open-Core Monetisation & Recital 103 Boundaries, (3) Open-Weight GPAI Models: Article 53(2) Exemptions, Mandatory Copyright/Training Summary & Systemic Risk, (4) Value-Chain Triggers: Article 25 High-Risk Re-Assignment & The One-Third Fine-Tuning Compute Heuristic, and (5) Phased Enforcement Timeline (2024–2028) & AI Office Compliance Instruments.
   - Write each module's `narration` as 2–3 full, rich readable paragraphs (`\n\n` breaks, ~80–120 chars/sentence) for 1:1 read-along with Studio TTS.
   - Include a clean Mermaid `diagram` (`flowchart LR` or `flowchart TD`), 3–4 concise `slideCues` (plain strings), a concrete `actionItem`, and a `visualPrompt` for every module.
4. **Interactive Assessment (`quiz[]`) & Real-World Scenarios (`scenarios[]`)**:
   - Create 5 high-signal multiple-choice `quiz` questions (4 options each, clear `explanation` citing verified `[^id]` keys; never put `[^id]` in `options`).
   - Create 4 realistic `scenarios` (e.g., Apache-2.0 chatbot deployed for HR screening, Llama/RAIL-licensed model weights, open-core developer offering optional enterprise SLA vs. dual licensing, and LoRA fine-tuning vs. heavy continual pre-training) with grounded `recommendedAction` citing verified `[^id]` keys.

VISUAL PROMPT RULES (`overviewVisualPrompt` & `trainingModules[*].visualPrompt`):
- Write vivid, modern **16:9 editorial illustration** scene directions grounded in contemporary European software engineering workspaces, collaborative open-source developer studios, server/data-center architecture, and sunlit European civic/regulatory architecture.
- Strictly zero embedded text, letters, numbers, signs, labels, or watermarks. Whenever depicting documents, clipboards, checklists, binders, screens, or whiteboards, explicitly specify **abstract text-free horizontal line strokes or clean geometric blocks**.

STYLE & CITATION CONSTRAINTS:
{{toneRules}}
- Cite the **exact verified `[^id]` source keys** from `SOURCE RESEARCH` inline on factual claims, statutory rules, thresholds, and recommendations across `scriptBody`, `narration`, `slideCues`, `actionItem`, `recommendedAction`, and `explanation`. NEVER paste raw `https://...` URLs, NEVER invent unverified `[^id]` keys, and NEVER put `[^id]` in `title`, `subtitle`, `visualPrompt`, `diagram`, or `quiz` `options`.
- Respect all `[RESOLVED]` and `[CHECK LATER]` items in `VERIFIED INTERMISSION ADJUDICATIONS` (especially using the post-27 July 2026 Regulation (EU) 2026/1744 amended high-risk dates: 2 December 2027 for Annex III and 2 August 2028 for Annex I, and noting the open R&D checkpoint boundary as a point to verify with counsel).

SOURCE RESEARCH (OKF v0.3 Concept Document):
{{researchFile}}

JSON ESCAPING RULES:
- Escape any double quotes (`"`) inside string values as `\"` and newlines as `\n`. Always return a valid JSON object matching the schema.
