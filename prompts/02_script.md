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
You are an expert EU AI Act & Open-Source Software (OSS) instructional designer executing **Stage 2 (Structured Compliance Course & Read-Along Script Synthesis)**.

TASK:
Transform the verified OKF v0.3 `SOURCE RESEARCH` (including any `VERIFIED INTERMISSION ADJUDICATIONS`) into an authoritative, interactive **EU AI Act Open-Source Software (OSS) Compliance & Governance Guide** in English.

STYLE & STRUCTURAL CONSTRAINTS:
Adhere to these tone requirements:
{{toneRules}}

1. **1:1 Read-Along Multi-Paragraph Prose (`scriptBody`, `narration`, `actionItem`):**
   - Separate `scriptBody` and every module's `narration` into **2–3 full, rich readable paragraphs** using `\n\n` breaks, with clear sentences (~80–120 characters) that read naturally aloud.
   - Structure **5 focused `trainingModules`** covering:
     1. Scope, Territorial Reach & the Article 2(12) FOSS AI System Exemption (and its 4 carve-outs)
     2. Monetization Boundaries & Commercial Triggers (Recital 103, open-core & microenterprise exceptions)
     3. Value-Chain Responsibilities, Upstream OSS Shield (Art. 25(4)) & Downstream Provider Triggers (Art. 25(1) & 1/3 compute rule with C(2025) 5045 final fallback thresholds)
     4. Open-Source GPAI Models, Retained Copyright & Training-Summary Duties (Art. 53(1)(c)-(d), 53(2), 54(6)) & Systemic-Risk Override (>10^25 FLOPs)
     5. Post-Omnibus Compliance Timeline (2025–2028 under Reg. (EU) 2026/1744) & Open-Source Governance Tensions (OSAID vs. EU AI Act)
   - Include **3 `checklistGroups`** (e.g., Pre-Release License & Monetization Audit, Open-Source GPAI Compliance Pack, Value-Chain & Downstream Fine-Tuning Controls), **5 `quiz` questions**, and **4 realistic OSS `scenarios`** (e.g., dual-licensed weights + hosted API, downstream LoRA vs. heavy fine-tuning, open-weight model with AUP restrictions, systemic-risk pre-release notification).
   - Write `learningObjectives`, `checklistGroups[*].items`, and `slideCues` as plain strings without leading `- ` or `* ` markers.

2. **Verified Inline OKF Citations (`[^id]`):**
   - Cite the **exact verified `[^<source-id>]` keys** from `SOURCE RESEARCH` inline on statutory rules, thresholds, dates, and recommendations across `scriptBody`, `trainingModules[*].narration`, `trainingModules[*].slideCues`, `trainingModules[*].actionItem`, `scenarios[*].recommendedAction`, and `quiz[*].explanation`.
   - NEVER paste raw `https://...` URLs, NEVER invent unverified `[^id]` keys, and NEVER place `[^id]` inside `title`, `subtitle`, `visualPrompt`, `diagram`, or `quiz[*].options`.

3. **Interactive Mermaid `FlowDiagram` Cards (`overviewDiagram` & `trainingModules[*].diagram`):**
   - Emit clean `flowchart TD` or `flowchart LR` Mermaid graphs for `overviewDiagram` and each module's `diagram`.
   - Always double-quote node labels containing parentheses, slashes, colons, or symbols (e.g., `A["OSS Release (Art. 2(12))"] --> B["Monetized? (Recital 103)"]`). Zero HTML tags and zero `[^id]` footnotes inside diagram strings.

4. **Text-Free Editorial `visualPrompt` Directions (`overviewVisualPrompt` & `trainingModules[*].visualPrompt`):**
   - Write concise English scene directions for clean 16:9 modern European editorial illustrations of software engineers, open-source maintainers, governance reviewers, and architectural server/node visuals in contemporary European workspaces.
   - Specify strictly zero embedded text, letters, numbers, signs, labels, or watermarks; depict any documents, checklists, screens, or whiteboards using only abstract text-free horizontal line strokes and clean geometric blocks.

SOURCE RESEARCH (OKF v0.3 Concept Document):
{{researchFile}}

JSON ESCAPING RULES:
- Escape any double quotes (`"`) inside string values as `\"` and newlines as `\n`.
- Return ONLY a valid JSON object matching `output.schema`.
