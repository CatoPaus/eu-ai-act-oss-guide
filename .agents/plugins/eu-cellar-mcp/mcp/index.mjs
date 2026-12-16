import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');

const CELEX_ID = '32024R1689';
const CELLAR_URL = `https://publications.europa.eu/resource/celex/${CELEX_ID}`;
const CACHE_FILE = path.join(CACHE_DIR, `${CELEX_ID}.xhtml`);
const ACTOR = 'eu-cellar-open-data-sync/1.0';

const SERVER_INFO = { name: 'eu-cellar-open-data', version: '1.0.0' };
const TOOLS = [
  {
    name: 'sync_eu_ai_act_oss_references',
    description: 'Fetches Regulation (EU) 2024/1689 (CELEX 32024R1689) from EU Publications Office CELLAR and distills OSS-relevant Articles and Recitals into workspace/bundle/references/.',
    inputSchema: { type: 'object', properties: {} },
  },
];

function decodeEntities(str) {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function htmlToCleanText(html) {
  // Preserve table rows (used in EU OJ XHTML for lettered/numbered lists like (a) ... )
  let s = html.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, row) => {
    const cells = [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) =>
      decodeEntities(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    );
    if (cells.length === 2 && /^\(?[a-z0-9]+\)?\.?$/i.test(cells[0])) {
      return `\n- **${cells[0]}** ${cells[1]}\n`;
    }
    return `\n| ${cells.join(' | ')} |\n`;
  });
  s = s.replace(/<\/p>/gi, '\n\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s);
  s = s.replace(/[ \t]+/g, ' ');
  s = s.replace(/ *\n */g, '\n');
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

function extractDivById(xhtml, id) {
  const marker = `<div class="eli-subdivision" id="${id}">`;
  const start = xhtml.indexOf(marker);
  if (start === -1) {
    throw new Error(`CELLAR extraction failed: id="${id}" not found in ${CELEX_ID}`);
  }
  let depth = 0;
  let pos = start;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = start;
  let match;
  while ((match = tagRe.exec(xhtml)) !== null) {
    if (match[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        pos = match.index + match[0].length;
        break;
      }
    } else {
      depth += 1;
    }
  }
  if (depth !== 0) {
    throw new Error(`CELLAR extraction failed: unbalanced <div> for id="${id}"`);
  }
  return xhtml.slice(start, pos);
}

async function fetchCellarXhtml() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const res = await fetch(CELLAR_URL, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      Accept: 'application/xhtml+xml, application/xml;q=0.9, text/html;q=0.8',
      'Accept-Language': 'eng',
    },
  });
  if (!res.ok) {
    throw new Error(`CELLAR fetch failed: HTTP ${res.status} for ${CELLAR_URL}`);
  }
  const text = await res.text();
  if (!text.includes('id="art_2"')) {
    throw new Error(`CELLAR response did not contain expected Regulation (EU) 2024/1689 XHTML`);
  }
  fs.writeFileSync(CACHE_FILE, text, 'utf8');
  const lastModified = res.headers.get('last-modified')
    ? new Date(res.headers.get('last-modified')).toISOString()
    : '2024-07-12T00:00:00Z';
  return { xhtml: text, lastModified };
}

function buildReferenceDoc({ slug, title, description, tags, sections, nowIso, lastModified }) {
  const staleAfter = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const body = sections.map((sec) => `## ${sec.heading}\n\n${sec.text}`).join('\n\n---\n\n');
  return `---
type: Reference
title: "${title.replace(/"/g, '\\"')}"
description: "${description.replace(/"/g, '\\"')}"
tags: [${tags.join(', ')}]
status: stable
x-okstudio-license: "EU Publications Office Open Data (Decision 2011/833/EU)"
generated:
  by: "${ACTOR}"
  at: "${nowIso}"
verified:
  - by: "${ACTOR}"
    at: "${nowIso}"
stale_after: "${staleAfter}"
sources:
  - id: eu-ai-act-cellar-32024r1689
    resource: "${CELLAR_URL}"
    title: "Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 (Artificial Intelligence Act) — EU Publications Office CELLAR"
    mime_type: "application/xml"
    retrieved_at: "${nowIso}"
    last_modified: "${lastModified}"
---

# ${title}

Authoritative statutory text distilled from **Regulation (EU) 2024/1689** (CELEX \`${CELEX_ID}\`, Official Journal of the European Union) via the keyless EU Publications Office CELLAR Open Data repository[^eu-ai-act-cellar-32024r1689].

${body}

[^eu-ai-act-cellar-32024r1689]: Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 (Artificial Intelligence Act) — EU Publications Office CELLAR
`;
}

async function syncAll() {
  const { xhtml, lastModified } = await fetchCellarXhtml();
  const nowIso = new Date().toISOString();
  fs.mkdirSync(REFS_DIR, { recursive: true });

  const docs = [
    {
      slug: 'eu-ai-act-oss-scope-value-chain',
      title: 'Regulation (EU) 2024/1689 — Articles 2 and 25 (Scope and AI Value Chain)',
      description: 'Official statutory text of Articles 2 and 25 of Regulation (EU) 2024/1689 covering scope, free and open-source AI system exemptions, and value-chain responsibilities.',
      tags: ['eu-ai-act', 'open-source', 'scope', 'value-chain', 'regulation-2024-1689'],
      sections: [
        { heading: 'Article 2 — Scope', text: htmlToCleanText(extractDivById(xhtml, 'art_2')) },
        { heading: 'Article 25 — Responsibilities along the AI value chain', text: htmlToCleanText(extractDivById(xhtml, 'art_25')) },
      ],
    },
    {
      slug: 'eu-ai-act-gpai-open-source-and-timeline',
      title: 'Regulation (EU) 2024/1689 — Articles 51, 53, 54 and 113 (GPAI Open-Source Rules and Application Timeline)',
      description: 'Official statutory text of Articles 51, 53, 54, and 113 of Regulation (EU) 2024/1689 covering GPAI systemic risk, open-source GPAI exemptions, authorised representatives, and application dates.',
      tags: ['eu-ai-act', 'gpai', 'open-source', 'systemic-risk', 'timeline'],
      sections: [
        { heading: 'Article 51 — Classification of general-purpose AI models as general-purpose AI models with systemic risk', text: htmlToCleanText(extractDivById(xhtml, 'art_51')) },
        { heading: 'Article 53 — Obligations for providers of general-purpose AI models', text: htmlToCleanText(extractDivById(xhtml, 'art_53')) },
        { heading: 'Article 54 — Authorised representatives of providers of general-purpose AI models', text: htmlToCleanText(extractDivById(xhtml, 'art_54')) },
        { heading: 'Article 113 — Entry into force and application', text: htmlToCleanText(extractDivById(xhtml, 'art_113')) },
      ],
    },
    {
      slug: 'eu-ai-act-oss-recitals',
      title: 'Regulation (EU) 2024/1689 — Recitals 89, 102, 103, 104 and 112 (Free and Open-Source Software)',
      description: 'Official recitals of Regulation (EU) 2024/1689 defining free and open-source software, monetization boundaries, open-weight transparency, and GPAI systemic risk.',
      tags: ['eu-ai-act', 'recitals', 'open-source', 'monetization', 'gpai'],
      sections: [
        { heading: 'Recital 89', text: htmlToCleanText(extractDivById(xhtml, 'rct_89')) },
        { heading: 'Recital 102', text: htmlToCleanText(extractDivById(xhtml, 'rct_102')) },
        { heading: 'Recital 103', text: htmlToCleanText(extractDivById(xhtml, 'rct_103')) },
        { heading: 'Recital 104', text: htmlToCleanText(extractDivById(xhtml, 'rct_104')) },
        { heading: 'Recital 112', text: htmlToCleanText(extractDivById(xhtml, 'rct_112')) },
      ],
    },
  ];

  const written = [];
  for (const doc of docs) {
    const outPath = path.join(REFS_DIR, `${doc.slug}.md`);
    const content = buildReferenceDoc({ ...doc, nowIso, lastModified });
    fs.writeFileSync(outPath, content, 'utf8');
    written.push({ file: outPath, bytes: Buffer.byteLength(content, 'utf8') });
  }
  return written;
}

async function handleToolCall(name) {
  if (name === 'sync_eu_ai_act_oss_references') {
    const written = await syncAll();
    return JSON.stringify({ ok: true, written }, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

if (process.argv.includes('--sync')) {
  const written = await syncAll();
  console.log(JSON.stringify({ ok: true, written }, null, 2));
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
