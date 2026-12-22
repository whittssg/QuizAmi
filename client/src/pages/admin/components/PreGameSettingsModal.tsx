import { useState } from 'react';
import { IntegerInput } from '@/components/Input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import type { AppConfig, GameSettings } from '../../../types';

/** Stored on the session when it's created, so every screen agrees on them. */
export interface SessionOptions {
  presentationMode: boolean;
  chooseQuizMaker: boolean;
}

interface Props {
  config: AppConfig;
  onConfirm: (settings: GameSettings, options: SessionOptions) => void;
  onCancel: () => void;
}

export function PreGameSettingsModal({ config, onConfirm, onCancel }: Props) {
  const [baseScore, setBaseScore] = useState(config.defaultBaseScore);
  const [streakEnabled, setStreakEnabled] = useState(config.streakBonusEnabled);
  const [streakBase, setStreakBase] = useState(config.streakBonusBase);
  const [passEnabled, setPassEnabled] = useState(false);
  const [fiftyFiftyEnabled, setFiftyFiftyEnabled] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [chooseQuizMaker, setChooseQuizMaker] = useState(true);
  const [teamCount, setTeamCount] = useState(0);
  const [autoAdvanceSec, setAutoAdvanceSec] = useState(config.resultsAutoAdvanceSec ?? 5);
  const [untimedMode, setUntimedMode] = useState(false);

  const defaultSettings: GameSettings = {
    baseScore: config.defaultBaseScore,
    streakBonusEnabled: config.streakBonusEnabled,
    streakBonusBase: config.streakBonusBase,
    jokersEnabled: { pass: false, fiftyFifty: false },
  };

  const currentSettings: GameSettings = {
    baseScore,
    streakBonusEnabled: streakEnabled,
    streakBonusBase: streakBase,
    teamCount,
    resultsAutoAdvanceSec: autoAdvanceSec,
    untimedMode,
    jokersEnabled: { pass: passEnabled, fiftyFifty: fiftyFiftyEnabled },
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-md sm:p-6">
      <Card className="z-[201] max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-border/60 bg-[var(--surface2)]/98 shadow-[0_28px_70px_-18px_rgba(15,23,42,0.35)]">
        <CardContent className="p-6 sm:p-7">
          <h2 className="mb-1 text-2xl font-black tracking-tight">Game Settings</h2>
          <p className="mb-5 text-sm text-muted-foreground">
            Customize this game night — won&apos;t change your saved defaults.
          </p>

          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <Checkbox
                id="presentation-mode"
                className="mt-0.5"
                checked={presentationMode}
                onCheckedChange={(v) => setPresentationMode(v === true)}
              />
              <div>
                <Label htmlFor="presentation-mode" className="font-semibold">
                  Presentation mode
                </Label>
                <p className="text-sm text-muted-foreground">
                  Show the game on a projector or TV. Players answer from their phones and you
                  control each step.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox
                id="choose-quiz-maker"
                className="mt-0.5"
                checked={chooseQuizMaker}
                onCheckedChange={(v) => setChooseQuizMaker(v === true)}
              />
              <div>
                <Label htmlFor="choose-quiz-maker" className="font-semibold">
                  Pick the next quiz maker
                </Label>
                <p className="text-sm text-muted-foreground">
                  On the final podium, randomly choose who makes the next quiz.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox
                id="untimed-mode"
                className="mt-0.5"
                checked={untimedMode}
                onCheckedChange={(v) => setUntimedMode(v === true)}
              />
              <div>
                <Label htmlFor="untimed-mode" className="font-semibold">
                  No time limit (pure knowledge)
                </Label>
                <p className="text-sm text-muted-foreground">
                  Questions stay open until everyone answers (or you click Finish). No speed bonus
                  points.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="font-semibold">Auto-advance (party mode)</Label>
              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { label: 'Manual', value: 0 },
                  { label: '5s', value: 5 },
                  { label: '8s', value: 8 },
                  { label: '12s', value: 12 },
                  { label: '15s', value: 15 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAutoAdvanceSec(opt.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      autoAdvanceSec === opt.value
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Automatically moves to the next question after showing results — even on the TV
                screen, so you can play along without clicking Next.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="font-semibold">Team mode</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Off', value: 0 },
                  { label: '2 teams', value: 2 },
                  { label: '3 teams', value: 3 },
                  { label: '4 teams', value: 4 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTeamCount(opt.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      teamCount === opt.value
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Splits players evenly into Red, Blue, Green, and Gold teams and shows team standings.
              </p>
            </div>

            <Separator />

            <IntegerInput
              id="pass-joker-score"
              label="Pass joker score"
              min={0}
              value={baseScore}
              onValueChange={setBaseScore}
              hint="Points awarded to each player when the Pass joker is used"
            />

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="streak-enabled"
                  checked={streakEnabled}
                  onCheckedChange={(v) => setStreakEnabled(v === true)}
                />
                <Label htmlFor="streak-enabled" className="font-semibold">
                  Enable streak bonus
                </Label>
              </div>
              {streakEnabled && (
                <div className="pl-7">
                  <IntegerInput
                    id="streak-base-score"
                    label="Points per streak level above minimum"
                    min={0}
                    value={streakBase}
                    onValueChange={setStreakBase}
                    noMargin
                  />
                </div>
              )}
            </div>

            <Separator />

            <div>
              <h3 className="mb-1 font-semibold">Jokers</h3>
              <p className="mb-4 text-sm text-muted-foreground">
                Activate jokers from the game control panel during gameplay. Each joker can be used
                once per game.
              </p>
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="pass-joker"
                    className="mt-0.5"
                    checked={passEnabled}
                    onCheckedChange={(v) => setPassEnabled(v === true)}
                  />
                  <div>
                    <Label htmlFor="pass-joker" className="font-semibold">
                      Pass
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Allow players to skip the current question and award base score once
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="fifty-fifty-joker"
                    className="mt-0.5"
                    checked={fiftyFiftyEnabled}
                    onCheckedChange={(v) => setFiftyFiftyEnabled(v === true)}
                  />
                  <div>
                    <Label htmlFor="fifty-fifty-joker" className="font-semibold">
                      50/50
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Allow players to eliminate 2 wrong answers once (multiple choice only)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() => onConfirm(defaultSettings, { presentationMode, chooseQuizMaker })}
            >
              Use defaults
            </Button>
            <Button
              type="button"
              variant="success"
              className="flex-1"
              onClick={() => onConfirm(currentSettings, { presentationMode, chooseQuizMaker })}
            >
              Start →
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
