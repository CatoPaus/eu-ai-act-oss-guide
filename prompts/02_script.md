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
You are an expert EU AI Act curriculum designer and technical scriptwriter executing **Stage 2 (Structured Interactive Course & Compliance Playbook Synthesis)**.

TASK:
Transform the verified Stage 1 OKF v0.3 regulatory research into a comprehensive, interactive **EU AI Act Open-Source Software (OSS) Compliance Course & Playbook** in English. Produce 5 focused `trainingModules` covering:
1. Open-Source AI Systems Scope & Boundaries (`Article 2(12)` & `Recitals 102–104`)
2. Free & Open-Source GPAI Models: Partial Exemptions & Mandatory Duties (`Articles 51–55`)
3. Dual-Channel Monetisation, Licensing & `C(2025) 5045 final` Boundaries
4. AI Value Chain, Downstream Modifiers & the `Article 25(4)` Component Shield
5. Amended Compliance Timelines (`Regulation (EU) 2026/1744`), Penalties & Harmonised Standards

STYLE & STRUCTURAL CONSTRAINTS:
Adhere to these tone requirements:
{{toneRules}}

Additionally, enforce these strict A2UI Studio & ICM requirements:
- **1:1 Read-Along Prose:** Write `scriptBody` and each module's `narration` as 2–3 full, rich, readable paragraphs separated by `\n\n` (~80–120 characters per sentence). Do not artificially shorten prose.
- **Verified Inline OKF Citations (`[^id]`):** Cite exact verified `[^<source-id>]` keys from `SOURCE RESEARCH` inline on statutory rules, thresholds, dates, fines, and Commission guidance across `scriptBody`, `trainingModules[*].narration`, `trainingModules[*].slideCues`, `trainingModules[*].actionItem`, `scenarios[*].recommendedAction`, and `quiz[*].explanation`. NEVER paste raw `https://...` URLs, NEVER invent unverified `[^id]` keys, and NEVER place `[^id]` inside `title`, `subtitle`, `visualPrompt`, `overviewDiagram`, `diagram`, or `quiz[*].options`.
- **Interactive Mermaid FlowDiagrams (`overviewDiagram` & `trainingModules[*].diagram`):** Emit clean `flowchart TD` or `flowchart LR` Mermaid diagrams. Always double-quote node labels containing parentheses, slashes, colons, or punctuation (e.g., `A["OSS AI System (Art. 2(12))"] --> B["High-Risk Check (Art. 6)"]`), with zero HTML tags and zero `[^id]` footnotes inside diagram strings.
- **Text-Free Editorial `visualPrompt` Directions (`overviewVisualPrompt` & `trainingModules[*].visualPrompt`):** Write vivid, clean 16:9 editorial illustration scene directions grounded in contemporary European software engineering offices, open-source developer workspaces, and modern EU institutional architecture with practical everyday attire. Whenever a scene depicts documents, screens, clipboards, checklists, or whiteboards, explicitly specify abstract text-free horizontal line strokes or clean geometric blocks rather than readable text, letters, numbers, or pseudo-text.
- **Plain Array Items:** Write `learningObjectives`, `checklistGroups[*].items`, and `slideCues` as plain strings without leading `- ` or `* ` list markers.
- **Actionable Deliverables:** Include 3–4 `checklistGroups` (e.g., Pre-Release Licensing & Monetisation Gate, GPAI Model Release Gate, Downstream Enterprise Integration Gate), 5–6 `quiz` questions with 4 options each, and 4 realistic `scenarios` (covering open-weight dual-channel SaaS, downstream fine-tuning >1/3 compute, open-source HR screening integration, and systemic-risk open-weight release).

SOURCE RESEARCH (OKF v0.3 Verified Concept Document):
{{researchFile}}

CRITICAL REQUIREMENT:
Always return a valid JSON object matching the output schema. Escape all double quotes inside string values as `\"` and newlines as `\n`.
