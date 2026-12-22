import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { AvatarDisplay } from '@/components/AvatarPicker';
import { MedalIcon } from '@/components/game/MedalIcon';
import { cn } from '@/lib/utils';
import type { FinalLeaderboardEntry, LeaderboardEntry, TeamScoreEntry } from '@/types';

/** "You" pill shown next to the current player's leaderboard row. */
function YouBadge() {
  return (
    <span className="ml-1.5 inline-flex shrink-0 items-center rounded-full bg-primary/15 px-2 py-0.5 text-[0.65rem] font-extrabold tracking-wide text-primary uppercase">
      You
    </span>
  );
}

interface Props {
  entries: LeaderboardEntry[];
  limit?: number;
  highlightPlayerId?: number;
  highlightUsername?: string;
  showQuestionScore?: boolean;
  animate?: boolean;
  /** Allow toggling "Show all N players" when truncated by `limit`. */
  expandable?: boolean;
  /** Use 2-column grid layout on wide screens (great for 7+ players on TV). */
  columns?: 1 | 2;
  /** Tighter vertical row spacing for large rooms. */
  compact?: boolean;
  renderActions?: (entry: LeaderboardEntry) => ReactNode;
}

function rankRowClasses(rank: number, isHighlighted: boolean): string {
  if (isHighlighted) {
    return 'border-primary/50 bg-secondary/75 shadow-sm ring-1 ring-primary/25';
  }
  if (rank === 1) {
    return 'border-amber-400/50 bg-gradient-to-r from-amber-500/14 via-amber-400/6 to-transparent';
  }
  if (rank === 2) {
    return 'border-slate-400/40 bg-gradient-to-r from-slate-400/12 via-slate-300/5 to-transparent';
  }
  if (rank === 3) {
    return 'border-orange-400/40 bg-gradient-to-r from-orange-500/12 via-orange-400/5 to-transparent';
  }
  return 'border-border/50 bg-card/70';
}

export function LeaderboardList({
  entries,
  limit,
  highlightPlayerId,
  highlightUsername,
  showQuestionScore = false,
  animate = false,
  expandable = true,
  columns = 1,
  compact = false,
  renderActions,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const isTruncated = Boolean(limit && !expanded && entries.length > limit);
  const visible = isTruncated && limit ? entries.slice(0, limit) : entries;

  // If truncated and the current player is outside the top `limit`, pin their
  // row (plus the rival right above them) underneath a sleek divider so no one
  // in a 15-30 player party ever loses track of where they stand!
  const myIndex =
    highlightPlayerId !== undefined
      ? entries.findIndex((e) => e.playerId === highlightPlayerId)
      : highlightUsername !== undefined
        ? entries.findIndex((e) => e.username === highlightUsername)
        : -1;
  const pinnedOutside: LeaderboardEntry[] = [];
  if (isTruncated && limit && myIndex >= limit) {
    if (myIndex - 1 >= limit) pinnedOutside.push(entries[myIndex - 1]);
    pinnedOutside.push(entries[myIndex]);
  }

  const remainingCount = limit ? Math.max(0, entries.length - limit) : 0;

  function renderRow(e: LeaderboardEntry, idx: number) {
    const isHighlighted =
      (highlightPlayerId !== undefined && e.playerId === highlightPlayerId) ||
      (highlightUsername !== undefined && e.username === highlightUsername);
    return (
      <li
        key={e.playerId}
        className={cn(
          'flex items-center gap-2.5 rounded-2xl border transition-all',
          compact ? 'px-3 py-2' : 'px-3.5 py-2.5',
          rankRowClasses(e.rank, isHighlighted),
          animate && 'lb-slide',
        )}
        style={animate ? { animationDelay: `${Math.min(idx, 10) * 0.04}s` } : undefined}
      >
        <div className="flex w-7 shrink-0 items-center justify-center text-sm font-black text-muted-foreground tabular-nums">
          {e.rank <= 3 ? <MedalIcon place={e.rank} className="size-5" /> : e.rank}
        </div>
        <AvatarDisplay avatar={e.avatar} size={compact ? 28 : 32} />
        <div className="flex min-w-0 flex-1 items-center truncate text-sm font-bold text-foreground sm:text-[15px]">
          <span className="truncate">{e.username}</span>
          {isHighlighted && <YouBadge />}
        </div>
        {showQuestionScore && e.questionScore > 0 && (
          <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
            +{e.questionScore}
          </span>
        )}
        {showQuestionScore &&
          e.chosenIndex !== null &&
          e.chosenIndex !== -1 &&
          !e.isCorrect && (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-500">
              <X className="size-3.5 stroke-[2.75]" />
            </span>
          )}
        <div className="min-w-[52px] shrink-0 text-right font-mono text-sm font-black text-foreground tabular-nums sm:text-base">
          {e.totalScore.toLocaleString()}
        </div>
        {renderActions?.(e)}
      </li>
    );
  }

  return (
    <div>
      <ul
        className={cn(
          'grid gap-2',
          columns === 2 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1',
        )}
      >
        {visible.map((e, idx) => renderRow(e, idx))}
      </ul>

      {pinnedOutside.length > 0 && (
        <div className="mt-2">
          <div className="my-1.5 flex items-center gap-2 px-2 text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border/60" />
            <span>Your spot</span>
            <span className="h-px flex-1 bg-border/60" />
          </div>
          <ul className="grid grid-cols-1 gap-2">
            {pinnedOutside.map((e, idx) => renderRow(e, visible.length + idx))}
          </ul>
        </div>
      )}

      {limit && entries.length > limit && (
        <div className="mt-3 flex items-center justify-center">
          {expandable ? (
            <button
              type="button"
              onClick={() => setExpanded((x) => !x)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-3.5 py-1.5 text-xs font-bold text-foreground transition hover:bg-muted"
            >
              {expanded ? (
                <>
                  <ChevronUp className="size-3.5" /> Show top {limit}
                </>
              ) : (
                <>
                  <ChevronDown className="size-3.5" /> Show all {entries.length} players
                </>
              )}
            </button>
          ) : (
            <span className="rounded-full bg-muted/70 px-3.5 py-1 text-xs font-bold text-muted-foreground">
              +{remainingCount} more player{remainingCount === 1 ? '' : 's'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function TeamStandings({ teams }: { teams?: TeamScoreEntry[] }) {
  if (!teams || teams.length < 2) return null;
  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {teams.map((team, idx) => (
        <div
          key={team.teamIndex}
          className="flex flex-col gap-0.5 rounded-2xl border border-border/60 bg-card/85 px-3 py-2.5 text-center shadow-xs"
          style={{ borderTopWidth: 4, borderTopColor: team.color }}
        >
          <span className="truncate text-[0.68rem] font-extrabold tracking-wide text-muted-foreground uppercase">
            #{idx + 1} · {team.name}
          </span>
          <span className="text-lg font-black text-foreground tabular-nums">
            {team.totalScore.toLocaleString()}
          </span>
          <span className="text-[0.7rem] font-semibold text-muted-foreground">
            {team.memberCount} player{team.memberCount === 1 ? '' : 's'}
          </span>
        </div>
      ))}
    </div>
  );
}

interface ClosestProps {
  entries: LeaderboardEntry[];
  limit?: number;
  highlightPlayerId?: number;
  animate?: boolean;
}

export function ClosestGuessesList({
  entries,
  limit = 8,
  highlightPlayerId,
  animate = false,
}: ClosestProps) {
  return (
    <ul className="grid grid-cols-1 gap-2">
      {entries.slice(0, limit).map((e, idx) => (
        <li
          key={e.playerId}
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border border-border/60 bg-card/80 px-3.5 py-2.5',
            animate && 'lb-slide',
            highlightPlayerId === e.playerId && 'border-primary/50 bg-secondary/70 ring-1 ring-primary/25',
          )}
          style={animate ? { animationDelay: `${idx * 0.05}s` } : undefined}
        >
          <div className="flex w-6 shrink-0 items-center justify-center text-sm font-black text-muted-foreground tabular-nums">
            {idx + 1}
          </div>
          <AvatarDisplay avatar={e.avatar} size={28} />
          <div className="flex min-w-0 flex-1 items-center truncate text-sm font-bold">
            <span className="truncate">{e.username}</span>
            {highlightPlayerId === e.playerId && <YouBadge />}
          </div>
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-foreground tabular-nums">
            {e.chosenNumber}
            {e.distance != null && e.distance > 0 ? (
              <span className="text-muted-foreground"> (±{e.distance})</span>
            ) : (
              <Check className="ml-1 inline size-3.5 text-emerald-500" />
            )}
          </span>
          {e.questionScore > 0 && (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              +{e.questionScore}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

interface FinalProps {
  entries: FinalLeaderboardEntry[];
  highlightUsername?: string;
  footer?: ReactNode;
}

export function FinalLeaderboard({ entries, highlightUsername, footer }: FinalProps) {
  return (
    <>
      <ul className="grid max-h-[46dvh] grid-cols-1 gap-2 overflow-y-auto pr-0.5">
        {entries.map((e) => {
          const isMe = Boolean(highlightUsername && e.username === highlightUsername);
          return (
            <li
              key={`${e.rank}-${e.username}`}
              className={cn(
                'flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5',
                rankRowClasses(e.rank, isMe),
              )}
            >
              <div className="flex w-7 shrink-0 items-center justify-center text-sm font-black text-muted-foreground tabular-nums">
                {e.rank <= 3 ? <MedalIcon place={e.rank} className="size-5" /> : e.rank}
              </div>
              <AvatarDisplay avatar={e.avatar} size={30} />
              <div className="flex min-w-0 flex-1 items-center truncate text-sm font-bold">
                <span className="truncate">{e.username}</span>
                {isMe && <YouBadge />}
              </div>
              <div className="shrink-0 font-mono text-sm font-black tabular-nums">
                {e.totalScore.toLocaleString()}
              </div>
            </li>
          );
        })}
      </ul>
      {footer}
    </>
  );
}
