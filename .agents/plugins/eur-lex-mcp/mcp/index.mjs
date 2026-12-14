import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');
const CELEX = '32024R1689';
const CELLAR_URL = `https://publications.europa.eu/resource/celex/${CELEX}`;
const CACHE_FILE = path.join(CACHE_DIR, `${CELEX}.xhtml`);

const SERVER_INFO = { name: 'eur-lex-open-data', version: '1.0.0' };
const TOOLS = [
  {
    name: 'sync_eu_ai_act_oss_references',
    description: 'Fetch Regulation (EU) 2024/1689 (CELEX 32024R1689) from EU Publications Office Cellar and distill OSS-relevant recitals and articles into OKF v0.3 references.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
];

async function ensureCachedXhtml() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  let lastModified = '2024-10-17T11:39:20Z';
  const res = await fetch(CELLAR_URL, {
    headers: {
      Accept: 'application/xhtml+xml, application/xml;q=0.9, text/html;q=0.8',
      'Accept-Language': 'eng',
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`Cellar fetch failed: HTTP ${res.status}`);
  const lm = res.headers.get('last-modified');
  if (lm) {
    const parsed = new Date(lm);
    if (!Number.isNaN(parsed.getTime())) lastModified = parsed.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  const html = await res.text();
  fs.writeFileSync(CACHE_FILE, html, 'utf8');
  return { html, lastModified };
}

function extractDivById(html, id) {
  const marker = `id="${id}"`;
  const idx = html.indexOf(marker);
  if (idx === -1) throw new Error(`Element ${marker} not found in ${CELEX}.xhtml`);
  const start = html.lastIndexOf('<div', idx);
  if (start === -1) throw new Error(`Opening <div not found for ${marker}`);
  let depth = 0;
  let pos = start;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = start;
  let match;
  while ((match = tagRe.exec(html)) !== null) {
    if (match[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) return html.slice(start, tagRe.lastIndex);
    } else if (!match[0].endsWith('/>')) {
      depth += 1;
    }
    pos = tagRe.lastIndex;
  }
  throw new Error(`Unbalanced <div> for ${marker} near offset ${pos}`);
}

function xhtmlToMarkdown(fragment) {
  let s = fragment
    .replace(/<tr\b[^>]*>/gi, '\n| ')
    .replace(/<\/t[hd]>\s*<t[hd]\b[^>]*>/gi, ' | ')
    .replace(/<\/tr>/gi, ' |\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x2018;|&#x2019;|&#8216;|&#8217;/g, "'")
    .replace(/&#x201C;|&#x201D;|&#8220;|&#8221;/g, '"')
    .replace(/&#x2013;|&#8211;/g, '–')
    .replace(/&#x2014;|&#8212;/g, '—')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return s;
}

function buildRefDoc({ title, description, tags, sourceId, lastModified, retrievedAt, sections }) {
  const staleAfter = new Date(Date.now() + 90 * 86400 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const fm = [
    '---',
    'type: Reference',
    `title: "${title.replace(/"/g, '\\"')}"`,
    `description: "${description.replace(/"/g, '\\"')}"`,
    `tags: [${tags.join(', ')}]`,
    'status: stable',
    'x-license: "EU Commission Reuse Notice (Decision 2011/833/EU)"',
    'generated:',
    '  by: eur-lex-open-data-sync/1.0',
    `  at: "${retrievedAt}"`,
    'verified:',
    '  - by: eur-lex-open-data-sync/1.0',
    `    at: "${retrievedAt}"`,
    `stale_after: "${staleAfter}"`,
    'sources:',
    `  - id: ${sourceId}`,
    `    resource: "${CELLAR_URL}"`,
    `    title: "Regulation (EU) 2024/1689 (EU AI Act) — Official Journal XHTML (CELEX 32024R1689)"`,
    '    mime_type: "application/xhtml+xml"',
    `    retrieved_at: "${retrievedAt}"`,
    `    last_modified: "${lastModified}"`,
    '---',
    '',
  ].join('\n');

  const body = sections
    .map(({ heading, text }) => `## ${heading}\n\n${text}[^${sourceId}]\n`)
    .join('\n');

  const footer = `\n[^${sourceId}]: Regulation (EU) 2024/1689 (EU AI Act) — Official Journal XHTML (CELEX 32024R1689)\n`;
  return fm + body + footer;
}

async function syncAll() {
  const { html, lastModified } = await ensureCachedXhtml();
  const retrievedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  fs.mkdirSync(REFS_DIR, { recursive: true });

  const refs = [
    {
      slug: 'eu-ai-act-oss-scope-exemptions.md',
      title: 'Regulation (EU) 2024/1689 — Open-Source Scope & Exemptions (Article 2(12) & Recitals 102–104)',
      description: 'Authoritative statutory text of Article 2 and Recitals 102–104 of Regulation (EU) 2024/1689 governing free and open-source AI systems, components, and monetization boundaries.',
      tags: ['eu-ai-act', 'open-source', 'article-2', 'recitals-102-104'],
      sourceId: 'eu-ai-act-celex-32024r1689-scope',
      ids: [
        { id: 'rct_102', heading: 'Recital 102 — Free and Open-Source AI Components' },
        { id: 'rct_103', heading: 'Recital 103 — Monetisation and Open-Source Exemptions' },
        { id: 'rct_104', heading: 'Recital 104 — Open-Source General-Purpose AI Models' },
        { id: 'art_2', heading: 'Article 2 — Scope' },
      ],
    },
    {
      slug: 'eu-ai-act-gpai-oss-obligations.md',
      title: 'Regulation (EU) 2024/1689 — GPAI Model Obligations & Open-Source Carve-Outs (Articles 51, 53, 54, 55)',
      description: 'Authoritative statutory text of Articles 51, 53, 54, and 55 of Regulation (EU) 2024/1689 covering general-purpose AI models, open-source documentation exemptions, copyright, training data summaries, and systemic risk.',
      tags: ['eu-ai-act', 'gpai', 'open-source', 'articles-51-55'],
      sourceId: 'eu-ai-act-celex-32024r1689-gpai',
      ids: [
        { id: 'art_51', heading: 'Article 51 — Classification of General-Purpose AI Models as Models with Systemic Risk' },
        { id: 'art_53', heading: 'Article 53 — Obligations for Providers of General-Purpose AI Models' },
        { id: 'art_54', heading: 'Article 54 — Authorised Representatives of Providers of General-Purpose AI Models' },
        { id: 'art_55', heading: 'Article 55 — Obligations for Providers of General-Purpose AI Models with Systemic Risk' },
      ],
    },
    {
      slug: 'eu-ai-act-oss-timelines-penalties.md',
      title: 'Regulation (EU) 2024/1689 — Application Timelines & GPAI Penalties (Articles 101 & 113)',
      description: 'Authoritative statutory text of Articles 101 and 113 of Regulation (EU) 2024/1689 covering enforcement dates and GPAI administrative fines.',
      tags: ['eu-ai-act', 'timelines', 'penalties', 'article-113'],
      sourceId: 'eu-ai-act-celex-32024r1689-timelines',
      ids: [
        { id: 'art_113', heading: 'Article 113 — Entry into Force and Application' },
        { id: 'art_101', heading: 'Article 101 — Fines for Providers of General-Purpose AI Models' },
      ],
    },
  ];

  const written = [];
  for (const ref of refs) {
    const sections = ref.ids.map(({ id, heading }) => ({
      heading,
      text: xhtmlToMarkdown(extractDivById(html, id)),
    }));
    const content = buildRefDoc({ ...ref, lastModified, retrievedAt, sections });
    const outPath = path.join(REFS_DIR, ref.slug);
    fs.writeFileSync(outPath, content, 'utf8');
    written.push({ file: ref.slug, bytes: Buffer.byteLength(content, 'utf8') });
  }
  return written;
}

async function handleToolCall(name) {
  if (name === 'sync_eu_ai_act_oss_references') {
    const written = await syncAll();
    return JSON.stringify({ status: 'ok', written }, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

if (process.argv.includes('--sync')) {
  const written = await syncAll();
  console.log(JSON.stringify({ status: 'ok', written }, null, 2));
  process.exit(0);
}

let useContentLengthFraming = false, rawBuffer = Buffer.alloc(0);
const sendRpc = (obj) => {
  const json = JSON.stringify(obj);
  process.stdout.write(useContentLengthFraming ? `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}` : `${json}\n`);
};
const dispatchRpc = async (msg) => {
  if (!msg || typeof msg !== 'object' || msg.id == null) return;
  const { id, method, params } = msg;
  try {
    if (method === 'initialize') return sendRpc({ jsonrpc: '2.0', id, result: { protocolVersion: String(params?.protocolVersion || '2024-11-05'), capabilities: { tools: {} }, serverInfo: SERVER_INFO } });
    if (method === 'ping') return sendRpc({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return sendRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') return sendRpc({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: await handleToolCall(String(params?.name || ''), params?.arguments || {}) }] } });
    sendRpc({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (err) {
    sendRpc({ jsonrpc: '2.0', id, error: { code: -32603, message: err?.message || String(err) } });
  }
};
process.stdin.on('data', (chunk) => {
  rawBuffer = Buffer.concat([rawBuffer, Buffer.from(chunk)]);
  while (rawBuffer.length > 0) {
    if (/^Content-Length:/i.test(rawBuffer.subarray(0, 64).toString('utf8'))) {
      useContentLengthFraming = true;
      const hdrEnd = rawBuffer.indexOf('\r\n\r\n');
      if (hdrEnd === -1) break;
      const lenMatch = rawBuffer.subarray(0, hdrEnd).toString('utf8').match(/Content-Length:\s*(\d+)/i);
      if (!lenMatch) { rawBuffer = rawBuffer.subarray(hdrEnd + 4); continue; }
      const total = hdrEnd + 4 + parseInt(lenMatch[1], 10);
      if (rawBuffer.length < total) break;
      const body = rawBuffer.subarray(hdrEnd + 4, total).toString('utf8');
      rawBuffer = rawBuffer.subarray(total);
      try { void dispatchRpc(JSON.parse(body)); } catch {}
    } else {
      const nl = rawBuffer.indexOf('\n');
      if (nl === -1) break;
      const line = rawBuffer.subarray(0, nl).toString('utf8').trim();
      rawBuffer = rawBuffer.subarray(nl + 1);
      if (line) { try { void dispatchRpc(JSON.parse(line)); } catch {} }
    }
  }
});
