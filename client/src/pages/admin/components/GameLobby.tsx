import { Copy, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LobbyPlayers } from '@/components/game/LobbyPlayers';
import { QuizIntroCard } from '@/components/game/QuizIntroCard';
import { MainContent } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { PlayerInfo, QuizIntro } from '@/types';

interface Props {
  quizTitle?: string;
  questionCount: number;
  intro?: QuizIntro | null;
  pin: string;
  shareUrl: string;
  players: PlayerInfo[];
  onStart: () => void;
  onDiscard: () => void;
  onCopyLink: () => void;
}

export function GameLobby({
  quizTitle,
  questionCount,
  intro,
  pin,
  shareUrl,
  players,
  onStart,
  onDiscard,
  onCopyLink,
}: Props) {
  let joinHost = shareUrl;
  try {
    joinHost = new URL(shareUrl).host;
  } catch {
    /* keep raw shareUrl */
  }

  return (
    <MainContent>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Game Lobby
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onDiscard}>
          Discard
        </Button>
      </div>

      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* Left column: Clean Quiz Summary + Players + Start */}
        <div className="flex min-w-0 flex-col gap-5">
          {intro ? (
            <QuizIntroCard
              intro={intro}
              layout="row"
              typesHeading="Question types"
              className="bg-[var(--surface2)] shadow-xs"
            />
          ) : (
            <div className="rounded-2xl border border-border bg-[var(--surface2)] p-6 shadow-xs">
              <h1 className="text-2xl font-bold">{quizTitle}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {questionCount} question{questionCount !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          {/* Players card */}
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-[var(--surface2)] p-6 text-center shadow-xs">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Users className="size-4 text-brand" />
              <span>
                {players.length} player{players.length !== 1 ? 's' : ''} joined
              </span>
            </div>

            <LobbyPlayers players={players} />

            <Button
              type="button"
              size="lg"
              onClick={onStart}
              disabled={players.length === 0}
              className="mt-2 rounded-2xl border-none bg-gradient-to-br from-brand-strong to-brand px-10 py-4 text-[16px] font-bold text-primary-foreground shadow-sm hover:opacity-95"
            >
              Start game →
            </Button>
          </div>
        </div>

        {/* Right column: QR Code + PIN + Quick Join Link */}
        <div className="flex h-full flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-[var(--surface2)] p-6 text-center shadow-xs">
          <div className="flex w-full flex-col items-center gap-3">
            <div className="text-xs font-bold tracking-[0.2em] text-brand uppercase">
              Scan to join
            </div>

            <div className="w-full max-w-[230px] rounded-2xl border border-border/70 bg-white p-3 shadow-xs">
              <QRCodeSVG
                value={shareUrl}
                title={`Join link: ${shareUrl}`}
                level="M"
                size={220}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>

            <div className="text-sm text-muted-foreground">
              or go to <strong className="text-foreground">{joinHost}</strong>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3">
            <div className="w-full rounded-xl border-2 border-dashed border-primary/40 bg-secondary/35 px-4 py-3">
              <div className="text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                Game PIN
              </div>
              <div className="mt-0.5 font-mono text-4xl font-bold tracking-[0.18em] text-primary tabular-nums">
                {pin}
              </div>
            </div>

            <div className="flex w-full gap-1.5">
              <Input
                readOnly
                value={shareUrl}
                className="h-9 flex-1 text-xs"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 shrink-0"
                onClick={onCopyLink}
              >
                <Copy className="size-3.5" />
                Copy
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MainContent>
  );
}
