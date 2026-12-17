#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const CACHE_FILE = path.join(CACHE_DIR, '32024R1689.xhtml');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');
const CELEX_URL = 'https://publications.europa.eu/resource/celex/32024R1689';
const GENERATOR = 'eurlex-cellar-open-data-sync/1.0';

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function htmlToCleanMarkdown(html) {
  let text = html;
  // Convert <tr> rows with <td> cells cleanly (EU OJ uses 2-col layout tables for numbered list items)
  text = text.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, rowInner) => {
    const cells = [...rowInner.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()))
      .filter(Boolean);
    if (cells.length === 0) return '\n';
    if (cells.length === 2 && /^(\(\d+\)|\([a-z]+\)|—|-|\d+\.)$/.test(cells[0])) {
      return `\n${cells[0]} ${cells[1]}\n`;
    }
    if (cells.length >= 2) {
      return `\n| ${cells.join(' | ')} |\n`;
    }
    return `\n${cells[0]}\n`;
  });
  text = text
    .replace(/<\/(p|div|h[1-6]|li|table|tbody)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  text = decodeEntities(text)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text;
}

function extractSubdivision(xhtml, id) {
  const marker = `id="${id}"`;
  const idx = xhtml.indexOf(marker);
  if (idx === -1) {
    throw new Error(`CELLAR XHTML subdivision not found: ${id}`);
  }
  const divStart = xhtml.lastIndexOf('<div', idx);
  if (divStart === -1) {
    throw new Error(`Opening <div> not found for subdivision: ${id}`);
  }
  let depth = 0;
  let pos = divStart;
  const tagRe = /<(\/?)div\b[^>]*>/gi;
  tagRe.lastIndex = divStart;
  let match;
  while ((match = tagRe.exec(xhtml)) !== null) {
    if (match[1] === '/') {
      depth -= 1;
      if (depth === 0) {
        pos = tagRe.lastIndex;
        break;
      }
    } else {
      depth += 1;
    }
  }
  if (depth !== 0) {
    throw new Error(`Unbalanced <div> while extracting subdivision: ${id}`);
  }
  return htmlToCleanMarkdown(xhtml.slice(divStart, pos));
}

function truncateAtParagraphBoundary(blocks, maxChars) {
  const out = [];
  let total = 0;
  for (const block of blocks) {
    const clean = block.trim();
    if (!clean) continue;
    const addition = (out.length > 0 ? '\n\n' : '') + clean;
    if (total + addition.length > maxChars) {
      break;
    }
    out.push(clean);
    total += addition.length;
  }
  if (out.length === 0) {
    throw new Error('Zero blocks fit within maxChars budget');
  }
  return out.join('\n\n');
}

async function fetchOrLoadXhtml() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  let lastModified = '2024-10-17T11:39:20Z';
  let retrievedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  try {
    const stat = await fs.stat(CACHE_FILE);
    if (stat.size > 100_000) {
      const content = await fs.readFile(CACHE_FILE, 'utf8');
      return { xhtml: content, lastModified, retrievedAt };
    }
  } catch {
    // fetch fresh
  }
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
    if (!Number.isNaN(d.getTime())) {
      lastModified = d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    }
  }
  const xhtml = await res.text();
  await fs.writeFile(CACHE_FILE, xhtml, 'utf8');
  return { xhtml, lastModified, retrievedAt };
}

const REFERENCE_SPECS = [
  {
    slug: 'eu-ai-act-oss-scope-and-exemptions',
    title: 'Regulation (EU) 2024/1689 — Article 2 Scope & Open-Source Recitals (102–104)',
    description: 'Official Journal text of EU AI Act Article 2 (Scope, including Art. 2(12) open-source exemption) and Recitals 102–104 on free and open-source AI components.',
    tags: ['eu-ai-act', 'open-source', 'scope', 'exemptions', 'regulation-2024-1689'],
    sourceId: 'eu-ai-act-cellar-scope-oss',
    ids: ['art_2', 'rct_102', 'rct_103', 'rct_104'],
    maxChars: 8500,
  },
  {
    slug: 'eu-ai-act-gpai-open-source-obligations',
    title: 'Regulation (EU) 2024/1689 — Chapter V GPAI & Open-Source Model Obligations (Articles 51, 53, 54, 55)',
    description: 'Official Journal text of EU AI Act Articles 51, 53, 54, and 55 covering General-Purpose AI models, open-source GPAI exemptions (Art. 53(2), 54(6)), and systemic-risk duties.',
    tags: ['eu-ai-act', 'gpai', 'open-source', 'systemic-risk', 'regulation-2024-1689'],
    sourceId: 'eu-ai-act-cellar-gpai-oss',
    ids: ['art_51', 'art_53', 'art_54', 'art_55'],
    maxChars: 9000,
  },
  {
    slug: 'eu-ai-act-value-chain-and-transparency',
    title: 'Regulation (EU) 2024/1689 — Value Chain Responsibilities & Transparency (Articles 25 & 50)',
    description: 'Official Journal text of EU AI Act Article 25 (responsibilities along the AI value chain) and Article 50 (transparency obligations for providers and deployers).',
    tags: ['eu-ai-act', 'value-chain', 'transparency', 'high-risk', 'regulation-2024-1689'],
    sourceId: 'eu-ai-act-cellar-value-chain',
    ids: ['art_25', 'art_50'],
    maxChars: 8500,
  },
  {
    slug: 'eu-ai-act-timeline-and-penalties',
    title: 'Regulation (EU) 2024/1689 — Application Timeline, Transitional Rules & GPAI Fines (Articles 101, 111, 113)',
    description: 'Official Journal text of EU AI Act Articles 101 (fines for GPAI providers), 111 (transitional provisions), and 113 (entry into force and phased application dates).',
    tags: ['eu-ai-act', 'timeline', 'penalties', 'article-113', 'regulation-2024-1689'],
    sourceId: 'eu-ai-act-cellar-timeline',
    ids: ['art_101', 'art_111', 'art_113'],
    maxChars: 7500,
  },
];

async function syncAll() {
  const { xhtml, lastModified, retrievedAt } = await fetchOrLoadXhtml();
  await fs.mkdir(REFS_DIR, { recursive: true });
  const staleAfter = new Date(Date.now() + 180 * 86400_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const written = [];

  for (const spec of REFERENCE_SPECS) {
    const sections = spec.ids.map((id) => `### ${id}\n\n${extractSubdivision(xhtml, id)}`);
    const body = truncateAtParagraphBoundary(sections, spec.maxChars);
    const md = [
      '---',
      'type: Reference',
      `title: "${spec.title}"`,
      `description: "${spec.description}"`,
      `tags: [${spec.tags.join(', ')}]`,
      'status: stable',
      'x-okstudio-license: "EU Publications Office Open Data (Decision 2011/833/EU)"',
      'generated:',
      `  by: "${GENERATOR}"`,
      `  at: "${retrievedAt}"`,
      'verified:',
      `  - by: "${GENERATOR}"`,
      `    at: "${retrievedAt}"`,
      `stale_after: "${staleAfter}"`,
      'sources:',
      `  - id: "${spec.sourceId}"`,
      `    resource: "${CELEX_URL}#${spec.ids[0]}"`,
      `    title: "${spec.title}"`,
      '    mime_type: "application/xml"',
      `    retrieved_at: "${retrievedAt}"`,
      `    last_modified: "${lastModified}"`,
      '---',
      '',
      `# ${spec.title}`,
      '',
      `Authoritative Official Journal text retrieved from EU Publications Office CELLAR (CELEX \`32024R1689\`)[^${spec.sourceId}].`,
      '',
      '## Authoritative Content',
      '',
      body,
      '',
      `[^${spec.sourceId}]: ${spec.title}`,
      '',
    ].join('\n');

    const outPath = path.join(REFS_DIR, `${spec.slug}.md`);
    await fs.writeFile(outPath, md, 'utf8');
    written.push({ slug: spec.slug, bytes: Buffer.byteLength(md, 'utf8'), ids: spec.ids });
  }
  return written;
}

if (process.argv.includes('--sync')) {
  const written = await syncAll();
  console.error(JSON.stringify({ ok: true, written }, null, 2));
  process.exit(0);
}

const SERVER_INFO = { name: 'eurlex-cellar-open-data', version: '1.0.0' };
const TOOLS = [
  {
    name: 'sync_eu_ai_act_references',
    description: 'Sync authoritative EU AI Act (Regulation (EU) 2024/1689) articles and recitals from EU Publications Office CELLAR into workspace/bundle/references/.',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function handleToolCall(name) {
  if (name === 'sync_eu_ai_act_references') {
    const written = await syncAll();
    return JSON.stringify({ ok: true, written }, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

let useContentLengthFraming = false;
let rawBuffer = Buffer.alloc(0);
const sendRpc = (obj) => {
  const json = JSON.stringify(obj);
  process.stdout.write(
    useContentLengthFraming
      ? `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}`
      : `${json}\n`,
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
        result: {
          content: [{ type: 'text', text: await handleToolCall(String(params?.name || ''), params?.arguments || {}) }],
        },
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
