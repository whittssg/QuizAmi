import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { avatarsDir, initAvatars, listAvatars } from './avatars';
import { config } from './config';
import { initDb } from './db';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { mediaRouter } from './routes/media';
import { playRouter } from './routes/play';
import { questionBankRouter } from './routes/questionBank';
import { usersRouter } from './routes/users';
import { setupSockets } from './socket/index';

const app = express();
const httpServer = http.createServer(app);

app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());

/** Best-guess LAN IPv4 address for local-network play (skips loopback & link-local). */
function getLanIp(): string {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];
  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const net of entries) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
        candidates.push(net.address);
      }
    }
  }
  const preferred =
    candidates.find((ip) => ip.startsWith('192.168.')) ??
    candidates.find((ip) => ip.startsWith('10.')) ??
    candidates.find((ip) => /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) ??
    candidates[0];
  return preferred ?? '';
}

const lanIp = getLanIp();

// ── Public config (no auth) ───────────────────────────────────────────────────
app.get('/api/public', (_req, res) =>
  res.json({
    appName: config.appName ?? '',
    appSubtitle: config.appSubtitle ?? '',
    allowedDomain: config.allowedDomain ?? '',
    publicUrl: config.publicUrl ?? '',
    lanIp: getLanIp() || lanIp,
    defaultTheme: config.defaultTheme ?? 'indigo-light',
  }),
);

// ── Avatars ──────────────────────────────────────────────────────────────────
initAvatars();
app.use('/avatars', express.static(avatarsDir));
app.get('/api/avatars', (_req, res) => res.json(listAvatars()));

app.use('/api/admin/question-bank', questionBankRouter);
app.use('/api/admin', adminRouter);
app.use('/api/admin/users', usersRouter);
app.use('/api/auth', authRouter);
app.use('/api/media', mediaRouter);
app.use('/api/play', playRouter);

// In production serve the built React app
const clientDist = path.join(process.cwd(), '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('/{*path}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));

initDb().then(() => {
  setupSockets(httpServer);
  httpServer.listen(config.port, '0.0.0.0', () => {
    const ip = getLanIp() || lanIp;
    console.log(`\n🎯  QuizAmi — http://localhost:${config.port}`);
    if (ip) console.log(`    Network : http://${ip}:${config.port}`);
    console.log(`    Admin   : http://localhost:${config.port}/admin`);
    console.log(`    Play    : http://localhost:${config.port}/play\n`);
  });
});
