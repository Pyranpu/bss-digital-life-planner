#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const PORT = portIdx !== -1 && args[portIdx + 1] ? Number(args[portIdx + 1]) : 9496;
const bssRootIdx = args.indexOf('--bss-root');
const rawBssRoot = bssRootIdx !== -1 && args[bssRootIdx + 1]
  ? args[bssRootIdx + 1]
  : (process.env.BSS_ROOT || '');
const BSS_ROOT = rawBssRoot.trim() ? path.resolve(rawBssRoot.trim()) : null;
const HOST = '127.0.0.1';
const DATA_FILE = path.join(__dirname, 'planner-data.json');
const MAX_STATE_BYTES = 10 * 1024 * 1024;
const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const ALLOWED_ORIGINS = new Set([`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

function isAllowedMutationRequest(req) {
  const host = String(req.headers.host || '').toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) return false;

  const origin = req.headers.origin;
  if (origin !== undefined) {
    return ALLOWED_ORIGINS.has(origin);
  }

  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite !== undefined && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }

  const referer = req.headers.referer;
  if (referer !== undefined) {
    try {
      return ALLOWED_ORIGINS.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return true;
}

function getBssContext() {
  const hasStudyPanel = fs.existsSync(path.join(__dirname, 'bss-study-panel.html'));
  if (!BSS_ROOT) {
    return {
      name: 'Brightspace Study Sync',
      version: '0.7.5',
      description: '',
      skillsCount: 0,
      skills: [],
      hasStudyPanel,
      pipelineStatus: 'standalone',
      pipelineMessage: 'Standalone local planner mode',
      lastRefinedAt: null,
    };
  }
  const plugin = readJsonSafe(path.join(BSS_ROOT, 'plugin.json')) || {};
  const geminiState = readJsonSafe(path.join(BSS_ROOT, '.brightspace-sync', 'gemini_state.json')) || {};
  const skillsDir = path.join(BSS_ROOT, 'skills');
  let skills = [];
  try {
    if (fs.existsSync(skillsDir)) {
      skills = fs.readdirSync(skillsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort();
    }
  } catch {}
  return {
    name: plugin.displayName || plugin.name || 'Brightspace Study Sync',
    version: plugin.version || '0.7.5',
    description: plugin.description || '',
    skillsCount: skills.length,
    skills,
    hasStudyPanel,
    pipelineStatus: geminiState.status || 'ready',
    pipelineMessage: geminiState.status_message || 'Connected to local BSS workspace',
    lastRefinedAt: geminiState.last_refined_at || null,
  };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);

  if (url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      mode: 'standalone-desktop-browser',
      port: PORT,
      storage: DATA_FILE,
      timestamp: new Date().toISOString(),
    });
  }

  if (url.pathname === '/api/bss-context') {
    return sendJson(res, 200, getBssContext());
  }

  if (url.pathname === '/api/state') {
    if (req.method === 'GET') {
      if (!fs.existsSync(DATA_FILE)) {
        return sendJson(res, 200, { exists: false, data: null });
      }
      try {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        return sendJson(res, 200, { exists: true, data: JSON.parse(raw) });
      } catch (err) {
        return sendJson(res, 500, { error: String(err) });
      }
    }

    if (req.method === 'POST') {
      if (!isAllowedMutationRequest(req)) {
        return sendJson(res, 403, { error: 'Forbidden cross-origin request' });
      }
      const chunks = [];
      let byteLen = 0;
      let tooLarge = false;
      req.on('data', (chunk) => {
        if (tooLarge) return;
        byteLen += chunk.length;
        if (byteLen > MAX_STATE_BYTES) {
          tooLarge = true;
          sendJson(res, 413, { error: 'Payload too large' });
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        if (tooLarge) return;
        let parsed;
        try {
          parsed = JSON.parse(Buffer.concat(chunks).toString('utf-8'));
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON payload' });
        }
        const tmpFile = `${DATA_FILE}.tmp`;
        try {
          fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), 'utf-8');
          fs.renameSync(tmpFile, DATA_FILE);
          return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
        } catch {
          try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch {}
          return sendJson(res, 500, { error: 'Failed to save planner state' });
        }
      });
      return;
    }

    if (req.method === 'DELETE') {
      if (!isAllowedMutationRequest(req)) {
        return sendJson(res, 403, { error: 'Forbidden cross-origin request' });
      }
      try {
        if (fs.existsSync(DATA_FILE)) fs.unlinkSync(DATA_FILE);
        return sendJson(res, 200, { ok: true, reset: true });
      } catch {
        return sendJson(res, 500, { error: 'Failed to reset planner state' });
      }
    }
  }

  const rawPathname = (req.url || '/').split('?')[0];
  let safePath;
  try {
    safePath = decodeURIComponent(rawPathname === '/' ? '/index.html' : rawPathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  if (safePath.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  const segments = safePath.split(/[\\/]+/).filter(Boolean);
  const blocked = segments.some((seg) => {
    const low = seg.toLowerCase();
    return seg.startsWith('.') || low === 'planner-data.json' || low === 'planner-data.json.tmp';
  });
  if (blocked) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  const resolved = path.resolve(__dirname, '.' + safePath);
  if (!resolved.startsWith(__dirname + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(resolved).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`BSS Life Planner Demo (Standalone Desktop Browser Mode) running at http://${HOST}:${PORT}`);
  console.log(`Local disk persistence: ${DATA_FILE}`);
});
