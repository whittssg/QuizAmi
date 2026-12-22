import { QRCodeSVG } from 'qrcode.react';
import { LobbyPlayers } from '@/components/game/LobbyPlayers';
import { QuizIntroCard } from '@/components/game/QuizIntroCard';
import { useApp } from '@/context/AppContext';
import { publicBaseUrl } from '@/helpers';
import type { PlayerInfo, QuizIntro } from '@/types';

interface Props {
  pin: string;
  title: string;
  questionCount: number;
  intro?: QuizIntro;
  players: PlayerInfo[];
}

export function ScreenLobby({ pin, title, questionCount, intro, players }: Props) {
  const { publicUrl, lanIp } = useApp();
  const baseUrl = publicBaseUrl(publicUrl, lanIp);
  const joinUrl = `${baseUrl}/play/${pin}`;

  return (
    <div className="mx-auto grid w-full max-w-[1800px] flex-1 items-center gap-8 p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:p-10">
      <div className="flex min-w-0 flex-col items-center gap-4 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1 text-sm font-black tracking-widest text-emerald-500 uppercase shadow-sm">
          <span className="size-2.5 animate-pulse rounded-full bg-emerald-400" />
          Live Lobby · Scan to join
        </span>
        <div className="w-full max-w-[min(46vh,420px)] rounded-[2rem] border-4 border-white/80 bg-white p-5 shadow-[0_24px_70px_-15px_rgba(79,70,229,0.45)] transition-transform hover:scale-[1.015]">
          <QRCodeSVG
            value={joinUrl}
            title={`Join link: ${joinUrl}`}
            level="M"
            size={380}
            style={{ width: '100%', height: 'auto' }}
          />
        </div>
        <div className="text-xl text-muted-foreground">
          or go to{' '}
          <strong className="font-extrabold text-foreground">
            {baseUrl.replace(/^https?:\/\//, '')}
          </strong>{' '}
          and enter
        </div>
        <div className="pin-display rounded-2xl border-2 border-primary/30 bg-card/85 px-8 py-2 shadow-xl backdrop-blur-md">
          {pin}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        {intro ? (
          <QuizIntroCard intro={intro} layout="row" className="screen-intro shadow-xl" />
        ) : (
          <div className="text-center">
            <h1
              className="font-black tracking-tight"
              style={{ fontSize: 'clamp(2rem, 4vw, 4.5rem)' }}
            >
              {title}
            </h1>
            <p className="mt-1 text-xl font-semibold text-muted-foreground">
              {questionCount} question{questionCount === 1 ? '' : 's'}
            </p>
          </div>
        )}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-1.5 text-xl font-extrabold text-secondary-foreground shadow-sm">
            {players.length} player{players.length === 1 ? '' : 's'} joined
          </div>
          <LobbyPlayers players={players} />
        </div>
      </div>
    </div>
  );
}
