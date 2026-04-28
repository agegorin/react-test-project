import { useState } from "react";

import { PlayoffBracket, type PlayoffRound } from "./PlayoffBracket";

function createRound(
  roundIndex: number,
  title: string,
  count: number,
): PlayoffRound {
  return {
    id: `round-${roundIndex}`,
    title,
    matches: Array.from({ length: count }, (_, matchIndex) => ({
      id: `r${roundIndex}-m${matchIndex}`,
      roundIndex,
      matchIndex,
      title: `Match ${matchIndex + 1}`,
    })),
  };
}

const demoRounds: PlayoffRound[] = [
  createRound(0, "1/16 final", 16),
  createRound(1, "1/8 final", 8),
  createRound(2, "Quarter-final", 4),
  createRound(3, "Semi-final", 2),
  {
    ...createRound(4, "Final", 1),
    extraMatches: [
      {
        id: "r4-third-place",
        roundIndex: 4,
        matchIndex: 1,
        title: "Third place match",
      },
    ],
  },
];

export function Playoff() {
  const [activeRoundIndex, setActiveRoundIndex] = useState(0);
  const maxActiveRoundIndex = Math.max(0, demoRounds.length - 2);
  const canGoPrev = activeRoundIndex > 0;
  const canGoNext = activeRoundIndex < maxActiveRoundIndex;

  const goPrev = () => {
    setActiveRoundIndex((index) => Math.max(0, index - 1));
  };

  const goNext = () => {
    setActiveRoundIndex((index) => Math.min(maxActiveRoundIndex, index + 1));
  };

  const leftRound = demoRounds[activeRoundIndex];
  const rightRound = demoRounds[activeRoundIndex + 1];

  return (
    <div className="min-h-screen bg-neutral-100 p-4 text-neutral-950">
      <div className="mx-auto max-w-[620px]">
        <div className="mb-4">
          <h1 className="text-xl font-semibold underline">
            Playoff bracket mobile demo
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Swipe horizontally or use buttons. The right column becomes the left
            one, and its vertical gaps collapse into the base layout.
          </p>
        </div>

        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={!canGoPrev}
            className="rounded-xl bg-white px-3 py-2 text-sm shadow-sm disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!canGoNext}
            className="rounded-xl bg-white px-3 py-2 text-sm shadow-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>

        <PlayoffBracket
          rounds={demoRounds}
          activeRoundIndex={activeRoundIndex}
          onActiveRoundIndexChange={setActiveRoundIndex}
        />

        <div className="mt-3 text-xs text-neutral-500">
          Active pair: {leftRound.title} → {rightRound?.title}
        </div>
      </div>
    </div>
  );
}
