import { ArrowRight, Trophy } from 'lucide-react';
import { useState } from 'react';
import { Confetti } from '@/components/game/Confetti';
import { SuperlativeAwardsGrid } from '@/components/game/PartyWidgets';
import { Podium } from '@/components/game/Podium';
import { Button } from '@/components/ui/button';
import type { GameEndedPayload } from '@/types';

interface Props {
  leaderboard: GameEndedPayload['leaderboard'];
  awards?: GameEndedPayload['awards'];
  onContinue: () => void;
}

export function PodiumScreen({ leaderboard, awards, onContinue }: Props) {
  const [celebrate, setCelebrate] = useState(false);
  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center gap-5 overflow-hidden px-4 py-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 size-96 -translate-x-1/2 rounded-full bg-amber-400/20 blur-3xl" />
      </div>

      {celebrate && <Confetti count={44} spread="center" durationRange={[0.6, 2]} />}

      <div className="relative z-10 text-center">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-extrabold tracking-wider text-amber-600 uppercase dark:text-amber-400">
          <Trophy className="size-3.5" /> Game Complete
        </span>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Final Podium</h1>
      </div>

      <div className="relative z-10 w-full max-w-xl">
        <Podium
          leaderboard={leaderboard}
          columnClassName="podium-column"
          sequenced
          onSequenceEnd={() => setCelebrate(true)}
        />
      </div>

      {celebrate && (
        <div className="relative z-10 w-full max-w-xl">
          <SuperlativeAwardsGrid awards={awards} />
        </div>
      )}

      <Button
        type="button"
        variant="default"
        size="lg"
        className="relative z-10 w-full max-w-xs"
        onClick={onContinue}
      >
        <span className="inline-flex items-center gap-1.5">
          See Full Results <ArrowRight className="size-4" />
        </span>
      </Button>
    </div>
  );
}
