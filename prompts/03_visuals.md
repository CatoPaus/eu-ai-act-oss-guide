---
model: gemini-nano-banana-3
aspectRatio: "16:9"
imageSize: "1K"
visualQa: true
output:
  format: image
---
Create a clean 16:9 modern European editorial illustration for "{{slotTitle}}" ({{courseTitle}}).
Scene direction: {{visualPrompt}}
{{#if visualContext}}Regional & cultural context: {{visualContext}}{{/if}}
Strictly zero embedded text, letters, numbers, signs, labels, pseudo-text scribbles, or watermarks inside the image; depict any documents, clipboards, checklists, binders, screens, forms, or whiteboards using only abstract text-free horizontal line strokes and clean geometric blocks.
