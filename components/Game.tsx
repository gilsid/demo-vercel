"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  formatDexNumber,
  makeRound,
  pokemonName,
  RECENT_HISTORY_LIMIT,
  spriteUrl,
  type Round,
} from "@/lib/pokemon";

const BEST_STREAK_KEY = "tebak-pokemon-best-streak";
const bestStreakListeners = new Set<() => void>();

function subscribeBestStreak(callback: () => void): () => void {
  bestStreakListeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    bestStreakListeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function readBestStreak(): number {
  try {
    const raw = window.localStorage.getItem(BEST_STREAK_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestStreak(value: number): void {
  try {
    window.localStorage.setItem(BEST_STREAK_KEY, String(value));
  } catch {
    // Ignore storage errors (e.g., private browsing quota restrictions)
  }
  bestStreakListeners.forEach((listener) => listener());
}

function emptySubscribe(): () => void {
  return () => {};
}

function preloadSprite(id: number): void {
  const img = new window.Image();
  img.src = spriteUrl(id);
}

interface GameViewProps {
  round: Round | null;
  picked: number | null;
  loadedId: number | null;
  errorId: number | null;
  correct: number;
  played: number;
  streak: number;
  bestStreak: number;
  onLoaded: (id: number) => void;
  onError: (id: number) => void;
  onPick: (choiceId: number) => void;
  onNext: () => void;
  onReroll: () => void;
}

function GameView({
  round,
  picked,
  loadedId,
  errorId,
  correct,
  played,
  streak,
  bestStreak,
  onLoaded,
  onError,
  onPick,
  onNext,
  onReroll,
}: GameViewProps) {
  const isRevealed = round !== null && picked !== null;
  const isCorrect = isRevealed && picked === round.id;
  const isLoaded = round !== null && loadedId === round.id;
  const hasError = round !== null && errorId === round.id;

  return (
    <section
      aria-label="Permainan Tebak Pokémon"
      className="bg-dex-red border-[3px] border-ink rounded-2xl shadow-[8px_8px_0_#1C1A33] p-4 sm:p-6 md:p-7"
    >
      {/* Top Pokédex Header Strip */}
      <header className="flex items-center gap-3 sm:gap-4 border-b-[3px] border-ink/25 pb-4 mb-5">
        <div
          aria-hidden="true"
          className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#38BDF8] border-[3px] border-ink ring-[3px] ring-shell-cream shrink-0"
        >
          <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-white/90" />
        </div>

        <div aria-hidden="true" className="hidden sm:flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#EF4444] border-2 border-ink" />
          <span className="w-3 h-3 rounded-full bg-volt border-2 border-ink" />
          <span className="w-3 h-3 rounded-full bg-[#22C55E] border-2 border-ink" />
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-shell-cream leading-tight [text-shadow:2px_2px_0_#1C1A33]">
          Siapa Pokémon Ini?
        </h1>
      </header>

      {/* Main 2-Column Body */}
      <div className="grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-5 md:gap-6 items-stretch">
        {/* Left Column: LCD Bezel & Screen */}
        <div className="bg-bezel border-[3px] border-ink rounded-xl p-3 sm:p-4 shadow-[4px_4px_0_#1C1A33] flex flex-col">
          <div
            aria-hidden="true"
            className="flex items-center justify-center gap-3 mb-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-dex-red border border-ink" />
            <span className="w-2 h-2 rounded-full bg-dex-red border border-ink" />
          </div>

          <div
            className={`relative flex-1 min-h-[260px] sm:min-h-[340px] border-[3px] border-ink rounded-lg overflow-hidden flex flex-col items-center justify-center p-4 transition-colors duration-300 ${
              isRevealed ? "lcd-revealed" : "lcd-hidden"
            }`}
          >
            {(!round || (!isLoaded && !hasError)) && (
              <span
                aria-hidden="true"
                className="font-display text-6xl sm:text-7xl font-bold text-lcd-shade animate-pixel-blink select-none"
              >
                ?
              </span>
            )}

            {hasError && (
              <div className="flex flex-col items-center gap-3 text-center px-3">
                <p className="font-display text-lg font-bold text-lcd-shade">
                  Gambar gagal dimuat
                </p>
                <button
                  type="button"
                  onClick={onReroll}
                  className="bg-volt text-ink font-display font-bold text-base border-[3px] border-ink rounded-xl px-4 py-2 shadow-[4px_4px_0_#1C1A33] hover:bg-[#FFD83D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1C1A33] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ink cursor-pointer"
                >
                  Ganti Pokémon
                </button>
              </div>
            )}

            {round && !hasError && (
              <Image
                key={round.id}
                src={spriteUrl(round.id)}
                width={96}
                height={96}
                unoptimized
                draggable={false}
                alt={isRevealed ? pokemonName(round.id) : "Pokémon misterius"}
                onLoad={() => onLoaded(round.id)}
                onError={() => onError(round.id)}
                ref={(img) => {
                  if (!img || !img.complete) return;
                  const targetId = round.id;
                  queueMicrotask(() => {
                    if (img.naturalWidth > 0) {
                      onLoaded(targetId);
                    } else {
                      onError(targetId);
                    }
                  });
                }}
                className={`w-[192px] h-[192px] sm:w-[288px] sm:h-[288px] [image-rendering:pixelated] select-none sprite-reveal-transition transition-[filter] duration-[450ms] ${
                  isLoaded ? "opacity-100" : "opacity-0 absolute"
                } ${
                  isRevealed
                    ? "brightness-100 animate-sprite-hop"
                    : "brightness-0"
                }`}
              />
            )}

            {/* Left-aligned LCD Readout */}
            <div className="absolute bottom-3 left-3 text-left">
              {isRevealed ? (
                <p className="font-display text-lg sm:text-xl font-bold text-ink bg-shell-cream/95 px-2.5 py-0.5 rounded border-2 border-ink">
                  {formatDexNumber(round.id)} {pokemonName(round.id)}
                </p>
              ) : (
                <p className="font-display text-base sm:text-lg font-semibold text-lcd-shade">
                  No. ???
                </p>
              )}
            </div>
          </div>

          {/* Bottom Bezel Detail */}
          <div
            aria-hidden="true"
            className="flex items-center justify-between mt-3 px-1"
          >
            <span className="w-3.5 h-3.5 rounded-full bg-dex-red border-2 border-ink" />
            <div className="flex flex-col gap-1">
              <span className="block w-8 h-[3px] rounded-full bg-ink" />
              <span className="block w-8 h-[3px] rounded-full bg-ink" />
              <span className="block w-8 h-[3px] rounded-full bg-ink" />
            </div>
          </div>
        </div>

        {/* Right Column: Score HUD, Choice Keys & Feedback */}
        <div className="flex flex-col justify-between">
          <div>
            {/* Score HUD */}
            <div className="bg-ink text-shell-cream border-[3px] border-ink rounded-xl px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-xs text-white/75 leading-none">Skor</span>
                <span className="font-display text-lg sm:text-xl font-bold tabular-nums mt-1 leading-none">
                  {correct}/{played}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-white/75 leading-none">
                  Beruntun
                </span>
                <span
                  className={`font-display text-lg sm:text-xl font-bold tabular-nums mt-1 leading-none ${
                    streak > 0 ? "text-volt" : "text-shell-cream"
                  }`}
                >
                  {streak}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs text-white/75 leading-none">
                  Terbaik
                </span>
                <span className="font-display text-lg sm:text-xl font-bold tabular-nums mt-1 leading-none">
                  {bestStreak}
                </span>
              </div>
            </div>

            {/* 4 Choice Buttons */}
            <div className="flex flex-col gap-3 mt-4">
              {round === null
                ? [1, 2, 3, 4].map((slot) => (
                    <div
                      key={slot}
                      aria-hidden="true"
                      className="flex items-center gap-3 bg-shell-cream/70 border-[3px] border-ink rounded-xl px-3.5 py-3 shadow-[4px_4px_0_#1C1A33]"
                    >
                      <span className="w-7 h-7 rounded-md border-2 border-ink bg-bezel text-ink font-sans text-sm font-bold flex items-center justify-center shrink-0">
                        {slot}
                      </span>
                      <span className="h-5 w-28 rounded bg-ink/15" />
                    </div>
                  ))
                : round.choices.map((choiceId, idx) => {
                    const isAnswer = choiceId === round.id;
                    const isPickedWrong =
                      isRevealed && picked === choiceId && !isAnswer;

                    let buttonStyle =
                      "bg-shell-cream text-ink border-ink shadow-[4px_4px_0_#1C1A33] hover:bg-[#FFF6CC] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1C1A33] cursor-pointer";
                    let keycapStyle = "bg-bezel text-ink border-ink";

                    if (isRevealed) {
                      if (isAnswer) {
                        buttonStyle =
                          "bg-volt text-ink border-ink shadow-[4px_4px_0_#1C1A33] cursor-default";
                        keycapStyle = "bg-shell-cream text-ink border-ink";
                      } else if (isPickedWrong) {
                        buttonStyle =
                          "bg-dex-red text-white border-ink shadow-[4px_4px_0_#1C1A33] animate-pixel-shake cursor-default";
                        keycapStyle = "bg-white/20 text-white border-ink";
                      } else {
                        buttonStyle =
                          "bg-shell-cream/75 text-ink/60 border-ink/60 shadow-none cursor-default";
                        keycapStyle = "bg-bezel/70 text-ink/50 border-ink/60";
                      }
                    }

                    return (
                      <button
                        key={choiceId}
                        type="button"
                        disabled={isRevealed || hasError}
                        onClick={() => onPick(choiceId)}
                        className={`flex items-center gap-3 w-full text-left border-[3px] rounded-xl px-3.5 py-3 transition-transform duration-75 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-volt disabled:cursor-default ${buttonStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-md border-2 font-sans text-sm font-bold flex items-center justify-center shrink-0 ${keycapStyle}`}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-display text-lg sm:text-xl font-semibold leading-tight">
                          {pokemonName(choiceId)}
                        </span>
                      </button>
                    );
                  })}
            </div>
          </div>

          {/* Feedback & Next Row */}
          <div className="mt-4 min-h-[60px] flex items-center justify-between gap-3">
            {isRevealed ? (
              <>
                <p
                  aria-live="polite"
                  className="bg-shell-cream border-[3px] border-ink rounded-xl px-3.5 py-2 text-sm sm:text-base font-medium text-ink flex-1"
                >
                  {isCorrect ? "Benar! Itu " : "Yah, salah. Itu "}
                  <strong className="font-display font-bold">
                    {pokemonName(round.id)}
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={onNext}
                  className="bg-volt text-ink font-display font-bold text-base sm:text-lg border-[3px] border-ink rounded-xl px-4 py-2.5 shadow-[4px_4px_0_#1C1A33] hover:bg-[#FFD83D] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1C1A33] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-shell-cream cursor-pointer shrink-0 flex items-center gap-2"
                >
                  <span>Lanjut</span>
                  <kbd className="hidden sm:inline-block text-xs font-sans font-semibold px-1.5 py-0.5 rounded border-2 border-ink bg-shell-cream">
                    Enter
                  </kbd>
                </button>
              </>
            ) : (
              <p
                aria-live="polite"
                className="bg-dex-red-dark/90 text-shell-cream rounded-lg px-3.5 py-2.5 text-xs sm:text-sm w-full border-2 border-ink/25"
              >
                Pilih nama atau tekan tombol 1–4.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function GameSession() {
  const bestStreak = useSyncExternalStore(
    subscribeBestStreak,
    readBestStreak,
    () => 0
  );

  const [round, setRound] = useState<Round>(() => makeRound([]));
  const [picked, setPicked] = useState<number | null>(null);
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const [errorId, setErrorId] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [played, setPlayed] = useState(0);
  const [streak, setStreak] = useState(0);

  const historyRef = useRef<number[]>([]);
  const queuedRoundRef = useRef<Round | null>(null);

  useEffect(() => {
    if (historyRef.current.length === 0) {
      historyRef.current = [round.id];
    }
    if (!queuedRoundRef.current) {
      const next = makeRound(historyRef.current);
      queuedRoundRef.current = next;
      preloadSprite(next.id);
    }
  }, [round.id]);

  const hasError = errorId === round.id;

  const advanceRound = useCallback((nextRound: Round) => {
    const updatedHistory = [
      ...historyRef.current.slice(-(RECENT_HISTORY_LIMIT - 1)),
      nextRound.id,
    ];
    historyRef.current = updatedHistory;

    const afterNext = makeRound(updatedHistory);
    queuedRoundRef.current = afterNext;
    preloadSprite(afterNext.id);

    setRound(nextRound);
    setPicked(null);
    setErrorId(null);
  }, []);

  const handlePick = useCallback(
    (choiceId: number) => {
      if (picked !== null || hasError) return;
      setPicked(choiceId);
      setPlayed((prev) => prev + 1);

      if (choiceId === round.id) {
        const nextStreak = streak + 1;
        setCorrect((prev) => prev + 1);
        setStreak(nextStreak);
        if (nextStreak > bestStreak) {
          saveBestStreak(nextStreak);
        }
      } else {
        setStreak(0);
      }
    },
    [picked, hasError, round.id, streak, bestStreak]
  );

  const handleNext = useCallback(() => {
    const next = queuedRoundRef.current ?? makeRound(historyRef.current);
    queuedRoundRef.current = null;
    advanceRound(next);
  }, [advanceRound]);

  const handleReroll = useCallback(() => {
    setErrorId(null);
    advanceRound(makeRound(historyRef.current));
  }, [advanceRound]);

  const handleLoaded = useCallback((id: number) => {
    setLoadedId((prev) => (prev === id ? prev : id));
  }, []);

  const handleError = useCallback((id: number) => {
    setErrorId((prev) => (prev === id ? prev : id));
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) {
        return;
      }

      if (picked === null && !hasError) {
        const index = Number(event.key) - 1;
        if (
          event.key >= "1" &&
          event.key <= "4" &&
          index >= 0 &&
          index < round.choices.length
        ) {
          event.preventDefault();
          handlePick(round.choices[index]);
        }
        return;
      }

      if (picked !== null && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        handleNext();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [round.choices, picked, hasError, handlePick, handleNext]);

  return (
    <GameView
      round={round}
      picked={picked}
      loadedId={loadedId}
      errorId={errorId}
      correct={correct}
      played={played}
      streak={streak}
      bestStreak={bestStreak}
      onLoaded={handleLoaded}
      onError={handleError}
      onPick={handlePick}
      onNext={handleNext}
      onReroll={handleReroll}
    />
  );
}

const noop = () => {};

export function Game() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <GameView
        round={null}
        picked={null}
        loadedId={null}
        errorId={null}
        correct={0}
        played={0}
        streak={0}
        bestStreak={0}
        onLoaded={noop}
        onError={noop}
        onPick={noop}
        onNext={noop}
        onReroll={noop}
      />
    );
  }

  return <GameSession />;
}
