#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const CACHE_FILE = path.join(CACHE_DIR, '32024R1689.en.xhtml');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');
const CELEX_URL = 'https://publications.europa.eu/resource/celex/32024R1689';
const PRODUCER = 'eu-cellar-open-data-sync/1.0';
const SERVER_INFO = { name: 'eu-cellar-open-data', version: '1.0.0' };

const TOOLS = [
  {
    name: 'sync_eu_ai_act_oss_references',
    description: 'Fetch Regulation (EU) 2024/1689 (CELEX 32024R1689) from EU Publications Office CELLAR and distill OSS-relevant Articles and Recitals into OKF v0.3 Reference files in workspace/bundle/references/.',
    inputSchema: { type: 'object', properties: {} },
  },
];

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function htmlToMarkdown(html) {
  let s = html;
  // Convert tables to pipe rows before stripping tags
  s = s.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_, rowHtml) => {
    const cells = [...rowHtml.matchAll(/<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)]
      .map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));
    return cells.length ? `\n| ${cells.join(' | ')} |\n` : '\n';
  });
  s = s.replace(/<p[^>]*class="[^"]*oj-ti-art[^"]*"[^>]*>([\s\S]*?)<\/p>/gi, '\n### $1\n');
  s = s.replace(/<p[^>]*class="[^"]*oj-sti-art[^"]*"[^>]*>([\s\S]*?)<\/p>/gi, '**$1**\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n\n');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  s = s
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return s;
}

function extractDivById(xhtml, id) {
  const openRe = new RegExp(`<div\\b[^>]*\\bid="${id}"[^>]*>`, 'i');
  const m = openRe.exec(xhtml);
  if (!m) {
    throw new Error(`CELLAR XHTML missing expected element id="${id}"`);
  }
  const start = m.index;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = start;
  let depth = 0;
  let end = -1;
  let tm;
  while ((tm = tagRe.exec(xhtml)) !== null) {
    if (tm[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        end = tagRe.lastIndex;
        break;
      }
    } else {
      depth += 1;
    }
  }
  if (end === -1) {
    throw new Error(`Unclosed <div id="${id}"> in CELLAR XHTML`);
  }
  return xhtml.slice(start, end);
}

function truncateAtParagraphBoundary(text, maxChars) {
  if (text.length <= maxChars) return text;
  const paragraphs = text.split('\n\n');
  const kept = [];
  let len = 0;
  for (const p of paragraphs) {
    const nextLen = len + (kept.length ? 2 : 0) + p.length;
    if (nextLen > maxChars && kept.length > 0) break;
    kept.push(p);
    len = nextLen;
  }
  // Drop trailing unpunctuated heading if its body did not fit
  while (kept.length > 1 && (/^#{1,6}\s/.test(kept[kept.length - 1]) || /^\*\*[^*]+\*\*$/.test(kept[kept.length - 1]))) {
    kept.pop();
  }
  return kept.join('\n\n');
}

async function ensureCachedXhtml() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  let lastModified = '2024-10-17T11:39:20Z';
  const res = await fetch(CELEX_URL, {
    headers: {
      Accept: 'application/xhtml+xml, application/xml;q=0.9, text/html;q=0.8',
      'Accept-Language': 'eng',
    },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`CELLAR fetch failed: HTTP ${res.status} ${res.statusText}`);
  }
  const lm = res.headers.get('last-modified');
  if (lm) {
    const d = new Date(lm);
    if (!Number.isNaN(d.getTime())) lastModified = d.toISOString();
  }
  const xhtml = await res.text();
  fs.writeFileSync(CACHE_FILE, xhtml, 'utf8');
  return { xhtml, lastModified, finalUrl: res.url };
}

const REFERENCE_SPECS = [
  {
    slug: 'eu-ai-act-oss-scope-exemptions',
    title: 'Regulation (EU) 2024/1689 — Article 2 (Scope & Open-Source Exemption) and Recitals 102–104',
    description: 'Authoritative EU Official Journal text of Article 2 and Recitals 102–104 of Regulation (EU) 2024/1689 covering scope and open-source AI system exemptions.',
    tags: ['eu-ai-act', 'open-source', 'article-2', 'recitals-102-104', 'scope'],
    sourceId: 'eu-cellar-32024r1689-scope-oss',
    ids: ['art_2', 'rct_102', 'rct_103', 'rct_104'],
    maxChars: 8200,
  },
  {
    slug: 'eu-ai-act-gpai-open-source',
    title: 'Regulation (EU) 2024/1689 — Articles 51–55 (General-Purpose AI Models & Open-Source Exemptions)',
    description: 'Authoritative EU Official Journal text of Articles 51, 53, 54, and 55 of Regulation (EU) 2024/1689 governing GPAI model obligations, open-source exemptions, and systemic risk.',
    tags: ['eu-ai-act', 'gpai', 'open-source', 'article-53', 'article-54', 'systemic-risk'],
    sourceId: 'eu-cellar-32024r1689-gpai-oss',
    ids: ['art_51', 'art_53', 'art_54', 'art_55'],
    maxChars: 8200,
  },
  {
    slug: 'eu-ai-act-value-chain-modifiers',
    title: 'Regulation (EU) 2024/1689 — Article 25 (AI Value Chain Responsibilities & Open-Source Components)',
    description: 'Authoritative EU Official Journal text of Article 25 of Regulation (EU) 2024/1689 covering downstream modifiers, distributors, deployers, and open-source component exemptions.',
    tags: ['eu-ai-act', 'value-chain', 'article-25', 'open-source', 'downstream-modifiers'],
    sourceId: 'eu-cellar-32024r1689-value-chain',
    ids: ['art_25'],
    maxChars: 7500,
  },
  {
    slug: 'eu-ai-act-penalties-timeline',
    title: 'Regulation (EU) 2024/1689 — Articles 99, 101, and 113 (Penalties, GPAI Fines & Application Timeline)',
    description: 'Authoritative EU Official Journal text of Articles 99, 101, and 113 of Regulation (EU) 2024/1689 covering administrative fines and staggered application dates.',
    tags: ['eu-ai-act', 'penalties', 'article-99', 'article-101', 'article-113', 'timeline'],
    sourceId: 'eu-cellar-32024r1689-penalties-timeline',
    ids: ['art_99', 'art_101', 'art_113'],
    maxChars: 8200,
  },
];

async function syncAll() {
  const { xhtml, lastModified } = await ensureCachedXhtml();
  const nowIso = new Date().toISOString();
  const staleAfter = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  fs.mkdirSync(REFS_DIR, { recursive: true });

  const written = [];
  for (const spec of REFERENCE_SPECS) {
    const sections = spec.ids.map((id) => htmlToMarkdown(extractDivById(xhtml, id)));
    const combined = truncateAtParagraphBoundary(sections.join('\n\n---\n\n'), spec.maxChars);
    const md = [
      '---',
      'type: Reference',
      `title: "${spec.title.replace(/"/g, '\\"')}"`,
      `description: "${spec.description.replace(/"/g, '\\"')}"`,
      `tags: [${spec.tags.join(', ')}]`,
      'status: stable',
      'x-okstudio-license: "EU Publications Office Reuse Decision 2011/833/EU"',
      'generated:',
      `  by: "${PRODUCER}"`,
      `  at: "${nowIso}"`,
      'verified:',
      `  - by: "${PRODUCER}"`,
      `    at: "${nowIso}"`,
      `stale_after: "${staleAfter}"`,
      'sources:',
      `  - id: ${spec.sourceId}`,
      `    resource: "${CELEX_URL}#${spec.ids[0]}"`,
      `    title: "Regulation (EU) 2024/1689 (EU AI Act) — EU Publications Office CELLAR Official Journal XHTML (${spec.ids.join(', ')})"`,
      '    mime_type: "application/xhtml+xml"',
      `    retrieved_at: "${nowIso}"`,
      `    last_modified: "${lastModified}"`,
      '---',
      '',
      `# ${spec.title}`,
      '',
      `Source: Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 (CELEX \`32024R1689\`), retrieved keyless from the EU Publications Office CELLAR repository[^${spec.sourceId}].`,
      '',
      '## Authoritative Content',
      '',
      combined,
      '',
      `[^${spec.sourceId}]: Regulation (EU) 2024/1689 (EU AI Act) — EU Publications Office CELLAR Official Journal XHTML (${spec.ids.join(', ')})`,
      '',
    ].join('\n');

    const outPath = path.join(REFS_DIR, `${spec.slug}.md`);
    fs.writeFileSync(outPath, md, 'utf8');
    written.push({ slug: spec.slug, bytes: Buffer.byteLength(md, 'utf8') });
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

let useContentLengthFraming = false;
let rawBuffer = Buffer.alloc(0);
const sendRpc = (obj) => {
  const json = JSON.stringify(obj);
  process.stdout.write(
    useContentLengthFraming
      ? `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}`
      : `${json}\n`
  );
};
const dispatchRpc = async (msg) => {
  if (!msg || typeof msg !== 'object' || msg.id == null) return;
  const { id, method, params } = msg;
  try {
    if (method === 'initialize') {
      return sendRpc({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: String(params?.protocolVersion || '2024-11-05'),
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    }
    if (method === 'ping') return sendRpc({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return sendRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') {
      return sendRpc({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: await handleToolCall(String(params?.name || ''), params?.arguments || {}) }] },
      });
    }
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
      if (!lenMatch) {
        rawBuffer = rawBuffer.subarray(hdrEnd + 4);
        continue;
      }
      const total = hdrEnd + 4 + parseInt(lenMatch[1], 10);
      if (rawBuffer.length < total) break;
      const body = rawBuffer.subarray(hdrEnd + 4, total).toString('utf8');
      rawBuffer = rawBuffer.subarray(total);
      try {
        void dispatchRpc(JSON.parse(body));
      } catch {}
    } else {
      const nl = rawBuffer.indexOf('\n');
      if (nl === -1) break;
      const line = rawBuffer.subarray(0, nl).toString('utf8').trim();
      rawBuffer = rawBuffer.subarray(nl + 1);
      if (line) {
        try {
          void dispatchRpc(JSON.parse(line));
        } catch {}
      }
    }
  }
});
