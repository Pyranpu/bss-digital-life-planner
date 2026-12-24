#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BSS_ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const PORT = portIdx !== -1 && args[portIdx + 1] ? Number(args[portIdx + 1]) : 9496;
const HOST = '127.0.0.1';
const DATA_FILE = path.join(__dirname, 'planner-data.json');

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

function getBssContext() {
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
    version: plugin.version || '0.7.2',
    description: plugin.description || '',
    skillsCount: skills.length,
    skills,
    hasStudyPanel: fs.existsSync(path.join(__dirname, 'bss-study-panel.html')),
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
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 10 * 1024 * 1024) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
          return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
        } catch {
          return sendJson(res, 400, { error: 'Invalid JSON payload' });
        }
      });
      return;
    }

    if (req.method === 'DELETE') {
      if (fs.existsSync(DATA_FILE)) fs.unlinkSync(DATA_FILE);
      return sendJson(res, 200, { ok: true, reset: true });
    }
  }

  const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const resolved = path.normalize(path.join(__dirname, safePath));
  if (!resolved.startsWith(__dirname) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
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
