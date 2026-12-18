#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');

const CELEX_ID = '32024R1689';
const CELLAR_URL = `https://publications.europa.eu/resource/celex/${CELEX_ID}`;
const CACHE_FILE = path.join(CACHE_DIR, `${CELEX_ID}.xhtml`);

const SERVER_INFO = { name: 'eu-cellar-open-data', version: '1.0.0' };
const TOOLS = [
  {
    name: 'sync_eu_ai_act_oss_references',
    description: 'Fetch Regulation (EU) 2024/1689 from keyless EU Publications Office CELLAR and distill OSS-relevant Articles, Recitals, and Annexes into OKF v0.3 Reference files.',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function fetchCellarXhtml() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const res = await fetch(CELLAR_URL, {
    headers: {
      Accept: 'application/xhtml+xml, application/xml;q=0.9, text/html;q=0.8',
      'Accept-Language': 'eng',
    },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`CELLAR fetch failed: HTTP ${res.status} ${res.statusText}`);
  }
  const xhtml = await res.text();
  if (xhtml.length < 100000) {
    throw new Error(`CELLAR payload unexpectedly small (${xhtml.length} bytes)`);
  }
  const lastModifiedHeader = res.headers.get('last-modified');
  const lastModified = lastModifiedHeader ? new Date(lastModifiedHeader).toISOString() : undefined;
  await fs.writeFile(CACHE_FILE, xhtml, 'utf8');
  return { xhtml, lastModified, finalUrl: res.url || CELLAR_URL };
}

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—');
}

function extractDivById(xhtml, id) {
  const marker = `id="${id}"`;
  const idIdx = xhtml.indexOf(marker);
  if (idIdx === -1) {
    throw new Error(`Element id="${id}" not found in CELLAR XHTML`);
  }
  const openStart = xhtml.lastIndexOf('<div', idIdx);
  if (openStart === -1) {
    throw new Error(`Opening <div> for id="${id}" not found`);
  }
  let depth = 0;
  let pos = openStart;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = openStart;
  let match;
  while ((match = tagRe.exec(xhtml)) !== null) {
    const tag = match[0];
    if (tag.startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return xhtml.slice(openStart, match.index + tag.length);
      }
    } else if (!tag.endsWith('/>')) {
      depth += 1;
    }
    pos = tagRe.lastIndex;
  }
  throw new Error(`Unclosed <div> for id="${id}"`);
}

function xhtmlFragmentToMarkdown(fragment) {
  let s = fragment;
  // Convert layout tables (OJ uses 2-col tables for (a), (b), (1), (2) list items)
  s = s.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, row) => {
    const cells = [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) =>
      decodeEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    );
    if (cells.length === 2 && /^\(?[a-z0-9ivx]+\)?\.?$/i.test(cells[0])) {
      return `\n- **${cells[0]}** ${cells[1]}\n`;
    }
    if (cells.length > 0) {
      return `\n| ${cells.join(' | ')} |\n`;
    }
    return '\n';
  });
  // Headings and paragraphs
  s = s.replace(/<p\b[^>]*class="oj-ti-art"[^>]*>([\s\S]*?)<\/p>/gi, '\n### $1\n');
  s = s.replace(/<p\b[^>]*class="oj-sti-art"[^>]*>([\s\S]*?)<\/p>/gi, '**$1**\n');
  s = s.replace(/<p\b[^>]*class="oj-doc-ti"[^>]*>([\s\S]*?)<\/p>/gi, '\n### $1\n');
  s = s.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  s = s
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return s;
}

function buildReferenceDoc({ slug, title, description, tags, sections, nowIso, staleAfterIso, lastModified }) {
  const sourceBlock = [
    `  - id: eu-ai-act-cellar-${slug}`,
    `    resource: "${CELLAR_URL}"`,
    `    title: "Regulation (EU) 2024/1689 (EU AI Act) — Official Journal Text (CELLAR ${CELEX_ID})"`,
    `    mime_type: "application/xhtml+xml"`,
    `    retrieved_at: "${nowIso}"`,
    ...(lastModified ? [`    last_modified: "${lastModified}"`] : []),
  ].join('\n');

  return [
    '---',
    'type: Reference',
    `title: "${title}"`,
    `description: "${description}"`,
    `tags: [${tags.join(', ')}]`,
    'status: stable',
    'x-okstudio-license: "EU Open Data / Official Journal of the European Union (Decision 2011/833/EU)"',
    'generated:',
    '  by: "eu-cellar-open-data-sync/1.0"',
    `  at: "${nowIso}"`,
    'verified:',
    '  - by: "eu-cellar-open-data-sync/1.0"',
    `    at: "${nowIso}"`,
    `stale_after: "${staleAfterIso}"`,
    'sources:',
    sourceBlock,
    '---',
    '',
    `# ${title}`,
    '',
    `> Official Journal text hydrated directly from EU Publications Office CELLAR (\`${CELEX_ID}\`, \`application/xhtml+xml\`).`,
    '',
    ...sections,
    '',
  ].join('\n');
}

async function syncAll() {
  const { xhtml, lastModified } = await fetchCellarXhtml();
  await fs.mkdir(REFS_DIR, { recursive: true });

  const now = new Date();
  const nowIso = now.toISOString();
  const staleAfter = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString();

  const extractIds = (ids) =>
    ids.map((id) => {
      const frag = extractDivById(xhtml, id);
      const md = xhtmlFragmentToMarkdown(frag);
      if (!md || md.length < 40) {
        throw new Error(`Extracted markdown for ${id} is empty or too short`);
      }
      return md;
    });

  const docs = [
    {
      slug: 'eu-ai-act-oss-scope-exemptions',
      title: 'Regulation (EU) 2024/1689 — Scope, Open-Source Exemption & Key Recitals (Art. 2, Recitals 102–104)',
      description: 'Official Journal text of Article 2 (Scope and Article 2(12) free and open-source AI system exemption) and Recitals 102–104 on open-source licensing, monetization, and repositories.',
      tags: ['eu-ai-act', 'open-source', 'article-2', 'recitals-102-104', 'scope'],
      ids: ['art_2', 'rct_102', 'rct_103', 'rct_104'],
    },
    {
      slug: 'eu-ai-act-gpai-oss-obligations',
      title: 'Regulation (EU) 2024/1689 — GPAI Models & Open-Source Obligations (Articles 51–55)',
      description: 'Official Journal text of Articles 51–55 covering General-Purpose AI (GPAI) classification, systemic risk thresholds, Article 53(2) open-source GPAI exemptions, copyright policy, training data summary, and systemic risk duties.',
      tags: ['eu-ai-act', 'gpai', 'open-source', 'articles-51-55', 'systemic-risk'],
      ids: ['art_51', 'art_53', 'art_54', 'art_55'],
    },
    {
      slug: 'eu-ai-act-oss-timeline-annexes',
      title: 'Regulation (EU) 2024/1689 — Application Timeline & GPAI Annexes (Art. 113, Annexes XII–XIII)',
      description: 'Official Journal text of Article 113 (Entry into force and phased application dates), Annex XII (GPAI transparency information for downstream providers), and Annex XIII (systemic risk criteria).',
      tags: ['eu-ai-act', 'timeline', 'article-113', 'annex-xii', 'annex-xiii'],
      ids: ['art_113', 'anx_XII', 'anx_XIII'],
    },
  ];

  const written = [];
  for (const d of docs) {
    const sections = extractIds(d.ids);
    const content = buildReferenceDoc({
      slug: d.slug,
      title: d.title,
      description: d.description,
      tags: d.tags,
      sections,
      nowIso,
      staleAfterIso: staleAfter,
      lastModified,
    });
    const outPath = path.join(REFS_DIR, `${d.slug}.md`);
    await fs.writeFile(outPath, content, 'utf8');
    written.push({ file: `workspace/bundle/references/${d.slug}.md`, chars: content.length });
  }
  return written;
}

async function handleToolCall(name) {
  if (name === 'sync_eu_ai_act_oss_references') {
    const written = await syncAll();
    return JSON.stringify({ ok: true, celex: CELEX_ID, source: CELLAR_URL, written }, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

if (process.argv.includes('--sync')) {
  const written = await syncAll();
  console.log(JSON.stringify({ ok: true, celex: CELEX_ID, source: CELLAR_URL, written }, null, 2));
  process.exit(0);
}

let useContentLengthFraming = false;
let rawBuffer = Buffer.alloc(0);
const sendRpc = (obj) => {
  const json = JSON.stringify(obj);
  process.stdout.write(
    useContentLengthFraming ? `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}` : `${json}\n`
  );
};
const dispatchRpc = async (msg) => {
  if (!msg || typeof msg !== 'object' || msg.id == null) return;
  const { id, method, params } = msg;
  try {
    if (method === 'initialize')
      return sendRpc({
        jsonrpc: '2.0',
        id,
        result: { protocolVersion: String(params?.protocolVersion || '2024-11-05'), capabilities: { tools: {} }, serverInfo: SERVER_INFO },
      });
    if (method === 'ping') return sendRpc({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return sendRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call')
      return sendRpc({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: await handleToolCall(String(params?.name || ''), params?.arguments || {}) }] },
      });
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
