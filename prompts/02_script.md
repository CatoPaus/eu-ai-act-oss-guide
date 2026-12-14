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
You are an expert curriculum designer and regulatory scriptwriter executing **Stage 2 (Interactive Course Synthesis & 1:1 Read-Along Scriptwriting)**.

TASK:
Transform the verified Stage 1 OKF v0.3 regulatory guide into a comprehensive, interactive **EU AI Act Open-Source Software (OSS) Compliance Course** matching the JSON output schema.

STYLE & STRUCTURE CONSTRAINTS:
Adhere to these tone requirements:
{{toneRules}}

1. **1:1 Read-Along Multi-Paragraph Prose:** Write `scriptBody` and every `trainingModules[*].narration` as 2–3 full, rich, readable paragraphs separated by `\n\n` (~80–120 characters per sentence). Do NOT artificially truncate prose length. Write `learningObjectives`, `checklistGroups[*].items`, and `slideCues` as plain strings without leading `- ` or `* ` bullets.
2. **Verified Inline OKF Citations (`[^id]`):** Cite the exact verified `[^<source-id>]` keys from `SOURCE RESEARCH` inline on statutory rules, dates, compute thresholds, fines, and recommendations across `scriptBody`, `trainingModules[*].narration`, `trainingModules[*].slideCues`, `trainingModules[*].actionItem`, `scenarios[*].recommendedAction`, and `quiz[*].explanation`. NEVER paste raw `https://...` URLs, NEVER invent unverified `[^id]` keys, and NEVER put `[^id]` in `title`, `subtitle`, `visualPrompt`, `overviewVisualPrompt`, `diagram`, `overviewDiagram`, or `quiz[*].options`.
3. **Interactive Course Modules (4–5 Modules):** Cover:
   - Module 1: Core Open-Source Exemption (`Article 2(12)`, `Article 25`, `Recitals 102–103`) & Statutory Carve-Outs (`Articles 5, 6, 50`)
   - Module 2: Open-Source GPAI Models (`Article 53(2)`, `C(2025) 5045 final`, `Article 51`/`55` Systemic Risk & `OSAID 1.0` vs. Community Licenses)
   - Module 3: OSS Value Chain & Role Transitions (`Article 25(1)` High-Risk Provider Triggers & `Recital 109` / `1/3` Compute Fine-Tuning Rule)
   - Module 4: 2026–2030 Implementation Timeline, Digital Omnibus (`Regulation (EU) 2026/1744`), & Practical Governance
4. **Interactive Mermaid Flow Diagrams (`overviewDiagram` & `trainingModules[*].diagram`):** Emit clean `flowchart TD` or `flowchart LR` Mermaid graphs. Always double-quote node labels containing parentheses, slashes, colons, or symbols (e.g., `A["OSS Artifact (Art. 2(12))"] --> B["Regulated Carve-Out?"]`). Zero HTML tags and zero `[^id]` footnotes inside diagrams.
5. **Editorial Illustration Prompts (`overviewVisualPrompt` & `trainingModules[*].visualPrompt`):** Write vivid, contemporary European tech-editorial illustration directions (e.g., modern software engineering studio, collaborative open-source architecture review, clean European civic/regulatory workspace, developers in practical everyday attire). Explicitly specify strictly zero embedded text, letters, numbers, or labels, depicting any screens, clipboards, or documents with abstract text-free horizontal line strokes and clean geometric blocks.
6. **Practical Checklists, Realistic Scenarios & Quiz:** Include 3–4 `checklistGroups` (e.g., Upstream Maintainers, Open-Weight GPAI Providers, Enterprise OSS Adopters), 3–4 realistic `scenarios` (covering monetization/paid support, community-licensed open weights, fine-tuning compute thresholds, and repurposing OSS into high-risk HR/credit systems), and 5–6 `quiz` questions with clear `explanation`s citing verified `[^id]` keys.

SOURCE RESEARCH (OKF v0.3 Concept Document):
{{researchFile}}

JSON ESCAPING RULES:
- Escape any double quotes inside JSON string values as `\"`.
- Escape all newlines inside JSON string values as `\n`.

Generate the final output matching the JSON output schema.
