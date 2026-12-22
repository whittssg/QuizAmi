import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AmbientEffect } from '@/components/AmbientEffect';
import { ReactionBar } from '@/components/game/PartyWidgets';
import { SlideDisplay } from '@/components/game/SlideDisplay';
import { StreakBadge } from '@/components/game/StreakBadge';
import { PageVCenter } from '@/components/layout';
import { MuteToggle } from '@/components/MuteToggle';
import { useAuth } from '@/context/AuthContext';
import { clearPlayerSession, loadPlayerSession } from '@/helpers/playerSession';
import { useApplyTheme } from '@/hooks/useApplyTheme';
import { useCountdown } from '@/hooks/useCountdown';
import { useQuestionClock } from '@/hooks/useQuestionClock';
import { sound } from '@/lib/sound';
import { getSocket, useSocketEvent } from '../../hooks/useSocket';
import type {
  GameEndedPayload,
  QuestionPayload,
  QuestionResults,
  QuizIntro,
  SlidePayload,
} from '../../types';
import { AnsweredScreen } from './components/AnsweredScreen';
import { CountdownScreen } from './components/CountdownScreen';
import { EndedScreen } from './components/EndedScreen';
import { PodiumScreen } from './components/PodiumScreen';
import { QuestionScreen } from './components/QuestionScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { WaitingScreen } from './components/WaitingScreen';

type Phase =
  | 'waiting'
  | 'countdown'
  | 'question'
  | 'answered'
  | 'results'
  | 'slide'
  | 'podium'
  | 'ended';

export default function Game() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const socket = getSocket();
  const { token } = useAuth();

  const [storedSession] = useState(loadPlayerSession);
  const playerId = Number(storedSession.playerId);
  const username = storedSession.username ?? 'Player';
  const myAvatar = storedSession.avatar ?? '🎮';

  const [phase, setPhase] = useState<Phase>('waiting');
  const [reconnecting, setReconnecting] = useState(() =>
    Boolean(storedSession.playerId && storedSession.pin),
  );
  const [question, setQuestion] = useState<QuestionPayload | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [multiSelectSubmitted, setMultiSelectSubmitted] = useState(false);
  const [openTextInput, setOpenTextInput] = useState('');
  const [openTextSubmitted, setOpenTextSubmitted] = useState(false);
  const [closestValue, setClosestValue] = useState(50);
  const [closestSubmitted, setClosestSubmitted] = useState(false);
  const [answerResult, setAnswerResult] = useState<{
    isCorrect: boolean;
    score: number;
    wasPassJoker?: boolean;
    streak?: number;
  } | null>(null);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [jokersEnabled, setJokersEnabled] = useState({ pass: false, fiftyFifty: false });
  const [jokersUsed, setJokersUsed] = useState({ pass: false, fiftyFifty: false });
  const [results, setResults] = useState<QuestionResults | null>(null);
  const [slide, setSlide] = useState<SlidePayload | null>(null);
  const [finalBoard, setFinalBoard] = useState<GameEndedPayload['leaderboard']>([]);
  const [finalAwards, setFinalAwards] = useState<GameEndedPayload['awards']>(undefined);
  const [countdownSec, setCountdownSec] = useState(3);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [quizIntro, setQuizIntro] = useState<QuizIntro | null>(null);
  const [streak, setStreak] = useState(0);
  const [presentationMode, setPresentationMode] = useState(false);
  // The big screen shows the base language, so translated players keep the text here.

  const questionTimer = useQuestionClock();
  const autoAdvanceTimer = useCountdown(0);

  const effectiveSessionId = Number(sessionId) || Number(storedSession.sessionId) || 0;

  // Phones are controllers in a presentation game: the big screen is the speaker.
  useEffect(() => {
    sound.setSuppressed(presentationMode);
    return () => sound.setSuppressed(false);
  }, [presentationMode]);

  // Apply per-quiz theme, background style, and sound pack during the session.
  useApplyTheme(quizIntro?.theme, quizIntro?.bgStyle);

  useEffect(() => {
    if (!playerId) navigate('/play', { replace: true });
  }, [navigate, playerId]);

  useSocketEvent<{ jokersEnabled: { pass: boolean; fiftyFifty: boolean } }>(
    'game:started',
    (data) => {
      if (data?.jokersEnabled) setJokersEnabled(data.jokersEnabled);
      setStreak(0);
    },
  );

  useSocketEvent<{ quizIntro?: QuizIntro; presentationMode?: boolean }>('player:joined', (data) => {
    if (data.quizIntro) setQuizIntro(data.quizIntro);
    setPresentationMode(!!data.presentationMode);
    // We're connected and in the lobby now — clear the initial "reconnecting" flag.
    setReconnecting(false);
  });

  useSocketEvent<{ seconds: number }>('game:countdown', (data) => {
    setCountdownSec(data.seconds);
    setPhase('countdown');
  });

  useSocketEvent<{
    jokersEnabled: { pass: boolean; fiftyFifty: boolean };
    jokersUsed: { pass: boolean; fiftyFifty: boolean };
  }>('player:joker-state', (data) => {
    setJokersEnabled(data.jokersEnabled);
    setJokersUsed(data.jokersUsed);
  });

  useSocketEvent<{ eliminatedIndices: number[] }>('player:joker-5050-applied', (data) => {
    setEliminatedIndices(data.eliminatedIndices);
    setJokersUsed((prev) => ({ ...prev, fiftyFifty: true }));
    sound.play('joker');
  });

  useSocketEvent<{ answeredCount: number; totalPlayers: number }>('game:answer-count', (data) => {
    setAnsweredCount(data.answeredCount);
    setTotalPlayers(data.totalPlayers);
  });

  useSocketEvent<QuestionPayload>('game:question', (data) => {
    setReconnecting(false);
    setQuestion(data);
    setSelectedIndex(null);
    setSelectedIndices([]);
    setMultiSelectSubmitted(false);
    setOpenTextInput('');
    setOpenTextSubmitted(false);
    setClosestSubmitted(false);
    if (data.questionType === 'closest_to') {
      const min = data.rangeMin ?? 0;
      const max = data.rangeMax ?? 100;
      setClosestValue(Math.round((min + max) / 2));
    }
    setAnswerResult(null);
    setResults(null);
    setEliminatedIndices([]);
    setAnsweredCount(0);
    setPhase('question');
    autoAdvanceTimer.stop();
    questionTimer.begin(data);
    sound.play(data.isDoublePoints ? 'doublePoints' : 'whoosh');
  });

  useSocketEvent<{ isCorrect: boolean; score: number; wasPassJoker?: boolean; streak?: number }>(
    'player:answer-received',
    (data) => {
      setReconnecting(false);
      setAnswerResult(data);
      setPhase('answered');
      questionTimer.stop();
      sound.play(data.wasPassJoker ? 'joker' : 'lock');
    },
  );

  useSocketEvent<QuestionResults>('game:question-results', (data) => {
    setReconnecting(false);
    setResults(data);
    setPhase('results');
    questionTimer.stop();
    autoAdvanceTimer.start(data.autoAdvanceSec);
  });

  useSocketEvent<SlidePayload>('game:slide', (data) => {
    setReconnecting(false);
    setSlide(data);
    setPhase('slide');
    questionTimer.stop();
    autoAdvanceTimer.stop();
  });

  useSocketEvent<{ remainingSec: number }>('game:timer-paused', (data) => {
    questionTimer.pause(data.remainingSec);
    sound.play('pause');
  });
  useSocketEvent<{ remainingSec: number }>('game:timer-resumed', (data) => {
    questionTimer.resume(data.remainingSec);
    sound.play('resume');
  });
  useSocketEvent<{ remainingSec: number; paused: boolean }>('game:timer-extended', (data) => {
    if (data.paused) questionTimer.pause(data.remainingSec);
    else questionTimer.resume(data.remainingSec);
    sound.play('extend');
  });

  useSocketEvent<GameEndedPayload>('game:ended', (data) => {
    setFinalBoard(data.leaderboard);
    setFinalAwards(data.awards);
    questionTimer.stop();
    autoAdvanceTimer.stop();
    setReconnecting(false);
    setPhase('podium');
  });

  useEffect(() => {
    const { pin: storedPin, avatar: storedAvatar } = loadPlayerSession();
    if (!playerId || !username || !storedPin) return;

    function rejoin() {
      socket.emit('player:join', {
        pin: storedPin,
        username,
        avatar: storedAvatar ?? '',
        playerId,
        authToken: token ?? undefined,
      });
    }

    if (!socket.connected) socket.connect();
    socket.on('connect', rejoin);
    if (socket.connected) rejoin();

    const onDisconnect = () => setReconnecting(true);
    socket.on('disconnect', onDisconnect);

    // Re-sync immediately when a player returns from switching tabs or apps.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (!socket.connected) {
        setReconnecting(true);
        socket.connect();
      } else {
        rejoin();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      socket.off('connect', rejoin);
      socket.off('disconnect', onDisconnect);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [socket, playerId, username, token]);

  function submitAnswer(chosenIndex: number) {
    if (!question || phase !== 'question' || !effectiveSessionId) return;
    setSelectedIndex(chosenIndex);
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex,
      playerId,
    });
  }

  function submitOpenText() {
    if (!question || phase !== 'question' || openTextSubmitted) return;
    setOpenTextSubmitted(true);
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -1,
      playerId,
      chosenText: openTextInput.trim(),
    });
  }

  function submitClosestTo() {
    if (!question || phase !== 'question' || closestSubmitted) return;
    setClosestSubmitted(true);
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -4,
      playerId,
      chosenText: String(closestValue),
    });
  }

  function toggleMultiSelectIndex(index: number) {
    if (multiSelectSubmitted) return;
    setSelectedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  }

  function submitMultiSelect() {
    if (!question || phase !== 'question' || multiSelectSubmitted) return;
    setMultiSelectSubmitted(true);
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -3,
      chosenIndices: selectedIndices,
      playerId,
    });
  }

  function submitFill(answers: string[]) {
    if (!question || phase !== 'question') return;
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -5,
      playerId,
      chosenText: JSON.stringify(answers),
    });
  }

  function submitOrder(order: number[]) {
    if (!question || phase !== 'question') return;
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -6,
      chosenIndices: order,
      playerId,
    });
  }

  function submitGeo(lat: number, lng: number) {
    if (!question || phase !== 'question') return;
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -7,
      playerId,
      chosenText: JSON.stringify({ lat, lng }),
    });
  }

  function submitMatching(links: Array<number | null>) {
    if (!question || phase !== 'question') return;
    socket.emit('player:answer', {
      sessionId: effectiveSessionId,
      questionId: question.questionId,
      chosenIndex: -8,
      chosenIndices: links,
      playerId,
    });
  }

  function commitStreakOnReveal() {
    if (!answerResult || answerResult.wasPassJoker) return;
    const next = answerResult.isCorrect ? (answerResult.streak ?? 0) : 0;
    setStreak(next);
    if (answerResult.isCorrect && next >= 2) {
      sound.play('streak');
    }
  }

  const showStreak = phase === 'question' || phase === 'answered' || phase === 'results';

  function renderScreen() {
    if (phase === 'waiting')
      return (
        <WaitingScreen
          username={username}
          avatar={myAvatar}
          reconnecting={reconnecting}
          intro={quizIntro}
          sessionId={effectiveSessionId}
          playerId={playerId}
          presentationMode={presentationMode}
        />
      );

    if (phase === 'countdown') return <CountdownScreen seconds={countdownSec} />;

    if (phase === 'question' && question)
      return (
        <QuestionScreen
          question={question}
          controller={presentationMode}
          timeLeft={questionTimer.seconds}
          reading={questionTimer.reading}
          readLeft={questionTimer.readLeft}
          selectedIndex={selectedIndex}
          selectedIndices={selectedIndices}
          multiSelectSubmitted={multiSelectSubmitted}
          openTextInput={openTextInput}
          openTextSubmitted={openTextSubmitted}
          closestValue={closestValue}
          closestSubmitted={closestSubmitted}
          eliminatedIndices={eliminatedIndices}
          answeredCount={answeredCount}
          totalPlayers={totalPlayers}
          jokersEnabled={jokersEnabled}
          jokersUsed={jokersUsed}
          onAnswer={submitAnswer}
          onToggleMultiSelect={toggleMultiSelectIndex}
          onMultiSelectSubmit={submitMultiSelect}
          onOpenTextChange={setOpenTextInput}
          onOpenTextSubmit={submitOpenText}
          onClosestChange={setClosestValue}
          onClosestSubmit={submitClosestTo}
          onPassJoker={() => {
            if (jokersUsed.pass) return;
            setJokersUsed((prev) => ({ ...prev, pass: true }));
            socket.emit('player:joker-pass', { sessionId: effectiveSessionId, playerId });
          }}
          onFiftyFiftyJoker={() => {
            if (jokersUsed.fiftyFifty) return;
            socket.emit('player:joker-5050', { sessionId: effectiveSessionId, playerId });
          }}
          onFillSubmit={submitFill}
          onOrderSubmit={submitOrder}
          onGeoSubmit={submitGeo}
          onMatchingSubmit={submitMatching}
        />
      );

    if (phase === 'answered' && answerResult)
      return (
        <AnsweredScreen
          isCorrect={answerResult.isCorrect}
          score={answerResult.score}
          wasPassJoker={answerResult.wasPassJoker}
          answeredCount={answeredCount}
          totalPlayers={totalPlayers}
        />
      );

  function sendReaction(emoji: string) {
    if (!effectiveSessionId || !playerId) return;
    socket.emit('player:reaction', {
      sessionId: effectiveSessionId,
      playerId,
      emoji,
    });
  }

    if (phase === 'results' && results)
      return (
        <>
          <ResultsScreen
            results={results}
            playerId={playerId}
            autoAdvanceLeft={autoAdvanceTimer.seconds}
            onReveal={commitStreakOnReveal}
          />
          <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center">
            <ReactionBar onReact={sendReaction} />
          </div>
        </>
      );

    if (phase === 'slide' && slide)
      return (
        <PageVCenter>
          <SlideDisplay slide={slide} playerId={playerId} />
        </PageVCenter>
      );

    if (phase === 'podium')
      return (
        <>
          <PodiumScreen
            leaderboard={finalBoard}
            awards={finalAwards}
            onContinue={() => setPhase('ended')}
          />
          <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center">
            <ReactionBar onReact={sendReaction} />
          </div>
        </>
      );

    if (phase === 'ended')
      return (
        <EndedScreen
          leaderboard={finalBoard}
          username={username}
          onPlayAgain={() => {
            clearPlayerSession();
            navigate('/play');
          }}
        />
      );

    return null;
  }

  return (
    <>
      <AmbientEffect effect={quizIntro?.ambientEffect} bgImage={quizIntro?.bgImage} />
      {reconnecting && phase !== 'waiting' && (
        <div className="fixed inset-x-0 top-3 z-[300] flex justify-center px-4">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-900 shadow-lg"
          >
            Reconnecting… Tap to refresh &amp; rejoin
          </button>
        </div>
      )}
      {renderScreen()}
      {/* Hidden while answering: it would sit on top of the bottom-left choice. */}
      {!presentationMode && phase !== 'question' && (
        <MuteToggle className="fixed left-3 bottom-3 z-50" />
      )}
      {showStreak && (
        <div key={streak} className="fixed top-3 right-3 z-40">
          <StreakBadge streak={streak} />
        </div>
      )}
    </>
  );
}
