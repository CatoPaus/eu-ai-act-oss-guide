import fs from 'node:fs/promises';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..');
const CACHE_DIR = path.join(REPO_ROOT, '.cache', 'open-data');
const CACHE_FILE = path.join(CACHE_DIR, '32024R1689.xhtml');
const REFS_DIR = path.join(REPO_ROOT, 'workspace', 'bundle', 'references');
const CELEX_URL = 'https://publications.europa.eu/resource/celex/32024R1689';

const SERVER_INFO = { name: 'eu-cellar-open-data', version: '1.0.0' };
const TOOLS = [
  {
    name: 'sync_eu_ai_act_oss_references',
    description: 'Fetch Regulation (EU) 2024/1689 from EU Publications Office Cellar and distill OSS-relevant articles and recitals into OKF v0.3 reference files.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
];

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function extractDivById(xhtml, id) {
  const marker = `id="${id}"`;
  const idx = xhtml.indexOf(marker);
  if (idx === -1) {
    throw new Error(`Element with ${marker} not found in Cellar XHTML.`);
  }
  const start = xhtml.lastIndexOf('<div', idx);
  if (start === -1) {
    throw new Error(`Opening <div for ${marker} not found.`);
  }
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = tagRe.exec(xhtml)) !== null) {
    if (match[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return xhtml.slice(start, tagRe.lastIndex);
      }
    } else if (!match[0].endsWith('/>')) {
      depth += 1;
    }
  }
  throw new Error(`Unbalanced <div> for ${marker}.`);
}

function xhtmlBlockToMarkdown(fragment) {
  // Convert tables to markdown pipe rows before stripping tags
  let s = fragment.replace(/<table[\s\S]*?<\/table>/gi, (tableHtml) => {
    const rows = [...tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => {
      const cells = [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
        decodeHtmlEntities(c[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
      );
      return cells.length ? `| ${cells.join(' | ')} |` : '';
    }).filter(Boolean);
    return rows.length ? `\n${rows.join('\n')}\n` : '';
  });

  s = s
    .replace(/<p[^>]*class="oj-ti-art"[^>]*>([\s\S]*?)<\/p>/gi, (_, t) => `\n### ${decodeHtmlEntities(t.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()}\n`)
    .replace(/<p[^>]*class="oj-sti-art"[^>]*>([\s\S]*?)<\/p>/gi, (_, t) => `**${decodeHtmlEntities(t.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()}**\n\n`)
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const lines = decodeHtmlEntities(s)
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));

  return lines.join('\n').trim();
}

async function fetchCellarXhtml() {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const res = await fetch(CELEX_URL, {
    headers: {
      Accept: 'application/xhtml+xml, application/xml;q=0.9, text/html;q=0.8',
      'Accept-Language': 'eng',
    },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Cellar fetch failed: HTTP ${res.status}`);
  }
  const lastModifiedHeader = res.headers.get('last-modified');
  const lastModified = lastModifiedHeader ? new Date(lastModifiedHeader).toISOString() : '2024-10-17T11:39:20.000Z';
  const text = await res.text();
  await fs.writeFile(CACHE_FILE, text, 'utf8');
  return { xhtml: text, lastModified, retrievedAt: new Date().toISOString() };
}

function buildReferenceDoc({ slug, title, description, tags, fragmentId, sectionBody, retrievedAt, lastModified }) {
  const now = retrievedAt;
  const staleAfter = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const sourceId = `eu-ai-act-${slug}`;
  return `---
type: Reference
title: "${title}"
description: "${description}"
tags: [${tags.join(', ')}]
status: stable
x-license: "EU Official Journal Public Domain / CC BY 4.0 (Publications Office of the EU)"
generated:
  by: "eu-cellar-open-data-sync/1.0"
  at: "${now}"
verified:
  - by: "eu-cellar-open-data-sync/1.0"
    at: "${now}"
stale_after: "${staleAfter}"
sources:
  - id: "${sourceId}"
    resource: "${CELEX_URL}#${fragmentId}"
    title: "Regulation (EU) 2024/1689 (EU AI Act) — Official Journal XHTML via EU Publications Office Cellar"
    mime_type: "application/xhtml+xml"
    retrieved_at: "${now}"
    last_modified: "${lastModified}"
---

# ${title}

## Authoritative Content

${sectionBody}

[^${sourceId}]: Regulation (EU) 2024/1689 (EU AI Act) — Official Journal XHTML via EU Publications Office Cellar
`;
}

async function syncAll() {
  const { xhtml, lastModified, retrievedAt } = await fetchCellarXhtml();
  await fs.mkdir(REFS_DIR, { recursive: true });

  const specs = [
    {
      slug: 'eu-ai-act-oss-scope-exemptions',
      title: 'EU AI Act: Open-Source Scope and Exemptions (Recital 102, Recital 103, Recital 104, Article 2)',
      description: 'Official Journal text of Regulation (EU) 2024/1689 Recitals 102–104 and Article 2 (Scope and free and open-source licence exemption).',
      tags: ['eu-ai-act', 'open-source', 'scope', 'exemptions'],
      fragmentId: 'art_2',
      ids: ['rct_102', 'rct_103', 'rct_104', 'art_2'],
    },
    {
      slug: 'eu-ai-act-value-chain',
      title: 'EU AI Act: Responsibilities Along the AI Value Chain (Article 25)',
      description: 'Official Journal text of Regulation (EU) 2024/1689 Article 25 governing when downstream modifiers, deployers, or integrators become providers.',
      tags: ['eu-ai-act', 'open-source', 'value-chain', 'provider-obligations'],
      fragmentId: 'art_25',
      ids: ['art_25'],
    },
    {
      slug: 'eu-ai-act-gpai-oss-obligations',
      title: 'EU AI Act: General-Purpose AI (GPAI) Models and Open-Source Exemptions (Articles 53–55)',
      description: 'Official Journal text of Regulation (EU) 2024/1689 Articles 53, 54, and 55 covering GPAI provider duties, open-source GPAI exemptions, and systemic risk obligations.',
      tags: ['eu-ai-act', 'gpai', 'open-source', 'systemic-risk', 'copyright'],
      fragmentId: 'art_53',
      ids: ['art_53', 'art_54', 'art_55'],
    },
    {
      slug: 'eu-ai-act-entry-into-force',
      title: 'EU AI Act: Entry into Force and Application Timeline (Article 113)',
      description: 'Official Journal text of Regulation (EU) 2024/1689 Article 113 setting phased enforcement dates across prohibited practices, GPAI, and high-risk AI systems.',
      tags: ['eu-ai-act', 'timeline', 'enforcement', 'compliance-deadlines'],
      fragmentId: 'art_113',
      ids: ['art_113'],
    },
  ];

  const written = [];
  for (const spec of specs) {
    const blocks = spec.ids.map((id) => {
      const md = xhtmlBlockToMarkdown(extractDivById(xhtml, id));
      return id.startsWith('rct_') ? `### Recital ${id.slice(4)}\n\n${md}` : md;
    });
    const sectionBody = blocks.join('\n\n---\n\n');
    const doc = buildReferenceDoc({ ...spec, sectionBody, retrievedAt, lastModified });
    const outPath = path.join(REFS_DIR, `${spec.slug}.md`);
    await fs.writeFile(outPath, doc, 'utf8');
    written.push({ file: outPath, chars: doc.length });
  }
  return written;
}

async function handleToolCall(name) {
  if (name === 'sync_eu_ai_act_oss_references') {
    const res = await syncAll();
    return JSON.stringify({ ok: true, written: res }, null, 2);
  }
  throw new Error(`Unknown tool: ${name}`);
}

if (process.argv.includes('--sync')) {
  const res = await syncAll();
  console.log(JSON.stringify({ ok: true, written: res }, null, 2));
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
    if (method === 'initialize') {
      return sendRpc({
        jsonrpc: '2.0',
        id,
        result: { protocolVersion: String(params?.protocolVersion || '2024-11-05'), capabilities: { tools: {} }, serverInfo: SERVER_INFO },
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
