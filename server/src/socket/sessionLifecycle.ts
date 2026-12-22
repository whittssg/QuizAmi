import type { Server as SocketServer } from 'socket.io';
import { db, getRankedPlayers } from '../db';
import {
  type ActiveSession,
  activeSessions,
  buildLeaderboard,
  buildTeamLeaderboard,
  getStateBySessionId,
  sessionIdToPin,
} from './gameState';

let io: SocketServer | null = null;

export function setSocketIo(server: SocketServer): void {
  io = server;
}

export function getSocketIo(): SocketServer | null {
  return io;
}

function clearSessionTimers(state: ActiveSession): void {
  if (state.questionTimer) {
    clearTimeout(state.questionTimer);
    state.questionTimer = null;
  }
  if (state.resultsTimer) {
    clearTimeout(state.resultsTimer);
    state.resultsTimer = null;
  }
}

export interface SuperlativeAward {
  id: 'speed' | 'streak' | 'sharp' | 'map';
  title: string;
  username: string;
  avatar?: string;
  stat: string;
}

async function computeSuperlativeAwards(
  state: ActiveSession,
  players: Awaited<ReturnType<typeof getRankedPlayers>>,
): Promise<SuperlativeAward[]> {
  const awards: SuperlativeAward[] = [];
  if (players.length === 0) return awards;

  const byId = new Map(players.map((p) => [p.id, p]));
  const answerRows = await db.all<
    Array<{ player_id: number; question_id: number; is_correct: number; score: number }>
  >('SELECT player_id, question_id, is_correct, score FROM answers WHERE session_id = ?', [
    state.sessionId,
  ]);

  // 1. Speed Demon — fastest average correct response time
  const speedSums = new Map<number, { total: number; count: number }>();
  for (const row of answerRows) {
    if (row.is_correct !== 1) continue;
    const ms = state.answerTimesMs.get(`${row.question_id}:${row.player_id}`);
    if (typeof ms !== 'number' || ms <= 0) continue;
    const cur = speedSums.get(row.player_id) ?? { total: 0, count: 0 };
    cur.total += ms;
    cur.count += 1;
    speedSums.set(row.player_id, cur);
  }
  let bestSpeed: { id: number; avgMs: number } | null = null;
  for (const [id, v] of speedSums) {
    const avg = v.total / v.count;
    if (!bestSpeed || avg < bestSpeed.avgMs) bestSpeed = { id, avgMs: avg };
  }
  if (bestSpeed) {
    const p = byId.get(bestSpeed.id);
    if (p) {
      awards.push({
        id: 'speed',
        title: 'Speed Demon',
        username: p.username,
        avatar: state.playerAvatars.get(p.id),
        stat: `${(bestSpeed.avgMs / 1000).toFixed(1)}s avg`,
      });
    }
  }

  // 2. Longest Streak — best consecutive correct answers (min 2)
  let bestStreak: { id: number; streak: number } | null = null;
  for (const [id, s] of state.bestStreaks) {
    if (s >= 2 && (!bestStreak || s > bestStreak.streak)) {
      bestStreak = { id, streak: s };
    }
  }
  if (bestStreak) {
    const p = byId.get(bestStreak.id);
    if (p) {
      awards.push({
        id: 'streak',
        title: 'Longest Streak',
        username: p.username,
        avatar: state.playerAvatars.get(p.id),
        stat: `${bestStreak.streak} in a row`,
      });
    }
  }

  // 3. Sharpest Mind — highest accuracy (at least 1 correct)
  const accStats = new Map<number, { correct: number; total: number }>();
  for (const row of answerRows) {
    const cur = accStats.get(row.player_id) ?? { correct: 0, total: 0 };
    cur.total += 1;
    if (row.is_correct === 1) cur.correct += 1;
    accStats.set(row.player_id, cur);
  }
  let bestAcc: { id: number; pct: number; correct: number } | null = null;
  for (const [id, v] of accStats) {
    if (v.correct === 0) continue;
    const pct = Math.round((v.correct / v.total) * 100);
    if (
      !bestAcc ||
      pct > bestAcc.pct ||
      (pct === bestAcc.pct && v.correct > bestAcc.correct)
    ) {
      bestAcc = { id, pct, correct: v.correct };
    }
  }
  if (bestAcc) {
    const p = byId.get(bestAcc.id);
    if (p) {
      awards.push({
        id: 'sharp',
        title: 'Sharpest Mind',
        username: p.username,
        avatar: state.playerAvatars.get(p.id),
        stat: `${bestAcc.pct}% accuracy`,
      });
    }
  }

  return awards;
}

export async function endActiveSession(state: ActiveSession): Promise<void> {
  if (!io) return;

  clearSessionTimers(state);
  state.status = 'finished';

  await db.run(
    "UPDATE sessions SET status = 'finished', finished_at = datetime('now') WHERE id = ?",
    state.sessionId,
  );

  const players = await getRankedPlayers(state.sessionId);
  const finalLeaderboard = buildLeaderboard(players, state.playerAvatars, state.playerTeams);
  const teamLeaderboard = buildTeamLeaderboard(state, players);
  const awards = await computeSuperlativeAwards(state, players);

  io.to(`session:${state.sessionId}`).emit('game:ended', {
    leaderboard: finalLeaderboard,
    teamLeaderboard,
    awards,
  });

  activeSessions.delete(state.pin);
  sessionIdToPin.delete(state.sessionId);
}

/** Ends a live in-memory session and/or marks the DB row finished. */
export async function terminateSessionById(sessionId: number): Promise<void> {
  const state = getStateBySessionId(sessionId);

  if (state) {
    await endActiveSession(state);
    return;
  }

  await db.run(
    "UPDATE sessions SET status = 'finished', finished_at = datetime('now') WHERE id = ? AND status != 'finished'",
    sessionId,
  );
}
