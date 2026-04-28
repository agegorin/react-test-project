import React, { useMemo, useRef } from "react";

export type PlayoffMatch = {
  id: string;
  roundIndex: number;
  matchIndex: number;
  title: string;
};

export type PlayoffRound = {
  id: string;
  title: string;
  matches: PlayoffMatch[];
  extraMatches?: PlayoffMatch[];
};

type LayoutMatch = PlayoffMatch & {
  x: number;
  y: number;
  centerY: number;
  roundTitle: string;
};

type ConnectionSegment = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type LayoutRoundTitle = {
  id: string;
  title: string;
  x: number;
};

const MATCH_WIDTH = 148;
const MATCH_HEIGHT = 72;
const COLUMN_GAP = 35;
const COLUMN_STRIDE = MATCH_WIDTH + COLUMN_GAP;
const BASE_GAP = 16;
const SIDE_PADDING = 16;
const TOP_PADDING = 16;
const SWIPE_THRESHOLD = 48;
const LINE_WIDTH = 2;
const OFFSCREEN_PAIR_CENTER_GAP = 18;
const NEXT_ROUND_PEEK_WIDTH = 10;
const CONTENT_WIDTH =
  SIDE_PADDING + MATCH_WIDTH * 2 + COLUMN_GAP * 2 + NEXT_ROUND_PEEK_WIDTH;

function createCompactRoundLayout(round: PlayoffRound, x: number) {
  return round.matches.map((match, index): LayoutMatch => {
    const y = TOP_PADDING + index * (MATCH_HEIGHT + BASE_GAP);

    return {
      ...match,
      x,
      y,
      centerY: y + MATCH_HEIGHT / 2,
      roundTitle: round.title,
    };
  });
}

function createRoundLayoutFromSources(
  round: PlayoffRound,
  sourceMatches: LayoutMatch[],
  x: number,
) {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const sourceA = sourceMatches[match.matchIndex * 2];
    const sourceB = sourceMatches[match.matchIndex * 2 + 1];

    if (!sourceA || !sourceB) return [];

    const centerY = (sourceA.centerY + sourceB.centerY) / 2;
    const y = centerY - MATCH_HEIGHT / 2;

    return [
      {
        ...match,
        x,
        y,
        centerY,
        roundTitle: round.title,
      },
    ];
  });
}

function createRoundLayoutFromTargets(
  round: PlayoffRound,
  targetMatches: LayoutMatch[],
  x: number,
) {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const targetMatch = targetMatches[Math.floor(match.matchIndex / 2)];

    if (!targetMatch) return [];

    const pairOffset =
      match.matchIndex % 2 === 0
        ? -OFFSCREEN_PAIR_CENTER_GAP / 2
        : OFFSCREEN_PAIR_CENTER_GAP / 2;
    const centerY = targetMatch.centerY + pairOffset;
    const y = centerY - MATCH_HEIGHT / 2;

    return [
      {
        ...match,
        x,
        y,
        centerY,
        roundTitle: round.title,
      },
    ];
  });
}

function createExtraRoundLayout(
  round: PlayoffRound,
  roundMatches: LayoutMatch[],
  x: number,
) {
  const anchorMatch = roundMatches[roundMatches.length - 1];

  if (!anchorMatch) return [];

  return (round.extraMatches ?? []).map((match, index): LayoutMatch => {
    const y = anchorMatch.y + (index + 1) * (MATCH_HEIGHT + BASE_GAP);

    return {
      ...match,
      x,
      y,
      centerY: y + MATCH_HEIGHT / 2,
      roundTitle: round.title,
    };
  });
}

function createHorizontalSegment(
  id: string,
  x1: number,
  x2: number,
  centerY: number,
): ConnectionSegment {
  const x = Math.min(x1, x2);
  const width = Math.abs(x2 - x1);

  return {
    id,
    x,
    y: centerY - LINE_WIDTH / 2,
    width,
    height: LINE_WIDTH,
  };
}

function createVerticalSegment(
  id: string,
  x: number,
  y1: number,
  y2: number,
): ConnectionSegment {
  const y = Math.min(y1, y2);
  const height = Math.abs(y2 - y1);

  return {
    id,
    x: x - LINE_WIDTH / 2,
    y,
    width: LINE_WIDTH,
    height,
  };
}

function createMergeSegments(
  sourceMatches: LayoutMatch[],
  targetMatches: LayoutMatch[],
  getEndX: (targetMatch: LayoutMatch) => number,
  getMiddleX: (startX: number, endX: number) => number,
) {
  return targetMatches.flatMap((targetMatch): ConnectionSegment[] => {
    const sourceA = sourceMatches[targetMatch.matchIndex * 2];
    const sourceB = sourceMatches[targetMatch.matchIndex * 2 + 1];

    if (!sourceA || !sourceB) return [];

    const startX = sourceA.x + MATCH_WIDTH;
    const endX = getEndX(targetMatch);
    const middleX = getMiddleX(startX, endX);

    const y1 = sourceA.centerY;
    const y2 = sourceB.centerY;
    const y3 = targetMatch.centerY;

    return [
      createHorizontalSegment(`${targetMatch.id}-source-a`, startX, middleX, y1),
      createHorizontalSegment(`${targetMatch.id}-source-b`, startX, middleX, y2),
      createVerticalSegment(`${targetMatch.id}-join`, middleX, y1, y2),
      createHorizontalSegment(`${targetMatch.id}-target`, middleX, endX, y3),
    ];
  });
}

function calculateSlidingLayout(
  rounds: PlayoffRound[],
  activeRoundIndex: number,
) {
  const leftRound = rounds[activeRoundIndex];
  const rightRound = rounds[activeRoundIndex + 1];

  if (!leftRound) {
    return {
      leftRound,
      rightRound,
      matches: [],
      roundTitles: [],
      connectionSegments: [],
      contentHeight: 0,
      contentWidth: CONTENT_WIDTH,
    };
  }

  const firstRenderedRoundIndex = Math.max(0, activeRoundIndex - 2);
  const lastRenderedRoundIndex = Math.min(
    rounds.length - 1,
    activeRoundIndex + 3,
  );
  const renderedRoundIndexes = Array.from(
    { length: lastRenderedRoundIndex - firstRenderedRoundIndex + 1 },
    (_, index) => firstRenderedRoundIndex + index,
  );
  const matchesByRoundIndex = new Map<number, LayoutMatch[]>();
  const contentWidth = CONTENT_WIDTH;
  const getRoundX = (roundIndex: number) =>
    SIDE_PADDING + (roundIndex - activeRoundIndex) * COLUMN_STRIDE;
  const getRoundTitleX = (roundIndex: number) =>
    roundIndex === activeRoundIndex + 2 ? contentWidth : getRoundX(roundIndex);

  matchesByRoundIndex.set(
    activeRoundIndex,
    createCompactRoundLayout(leftRound, getRoundX(activeRoundIndex)),
  );

  for (
    let roundIndex = activeRoundIndex + 1;
    roundIndex <= lastRenderedRoundIndex;
    roundIndex += 1
  ) {
    const round = rounds[roundIndex];
    const sourceMatches = matchesByRoundIndex.get(roundIndex - 1);

    if (!sourceMatches) {
      matchesByRoundIndex.set(roundIndex, []);
      continue;
    }

    matchesByRoundIndex.set(
      roundIndex,
      createRoundLayoutFromSources(round, sourceMatches, getRoundX(roundIndex)),
    );
  }

  for (
    let roundIndex = activeRoundIndex - 1;
    roundIndex >= firstRenderedRoundIndex;
    roundIndex -= 1
  ) {
    const round = rounds[roundIndex];
    const targetMatches = matchesByRoundIndex.get(roundIndex + 1);

    if (!targetMatches) {
      matchesByRoundIndex.set(roundIndex, []);
      continue;
    }

    matchesByRoundIndex.set(
      roundIndex,
      createRoundLayoutFromTargets(round, targetMatches, getRoundX(roundIndex)),
    );
  }

  const matches = renderedRoundIndexes.flatMap(
    (roundIndex) => {
      const roundMatches = matchesByRoundIndex.get(roundIndex) ?? [];

      return [
        ...roundMatches,
        ...createExtraRoundLayout(
          rounds[roundIndex],
          roundMatches,
          getRoundX(roundIndex),
        ),
      ];
    },
  );
  const roundTitles: LayoutRoundTitle[] = renderedRoundIndexes.map(
    (roundIndex) => ({
      id: rounds[roundIndex].id,
      title: rounds[roundIndex].title,
      x: getRoundTitleX(roundIndex),
    }),
  );
  const connectionSegments = renderedRoundIndexes.flatMap((roundIndex) => {
    const sourceMatches = matchesByRoundIndex.get(roundIndex);
    const targetMatches = matchesByRoundIndex.get(roundIndex + 1);

    if (!sourceMatches || !targetMatches) return [];

    return createMergeSegments(
      sourceMatches,
      targetMatches,
      (targetMatch) => targetMatch.x,
      (startX, endX) => {
        return (startX + endX) / 2;
      },
    );
  });
  const heightMatches = renderedRoundIndexes
    .filter((roundIndex) => roundIndex >= activeRoundIndex)
    .flatMap((roundIndex) => {
      const roundMatches = matchesByRoundIndex.get(roundIndex) ?? [];

      return [
        ...roundMatches,
        ...createExtraRoundLayout(
          rounds[roundIndex],
          roundMatches,
          getRoundX(roundIndex),
        ),
      ];
    });
  const contentHeight =
    Math.max(
      ...heightMatches.map((match) => match.y + MATCH_HEIGHT + TOP_PADDING),
    ) || 0;

  return {
    leftRound,
    rightRound,
    matches,
    roundTitles,
    connectionSegments,
    contentHeight,
    contentWidth,
  };
}

type PlayoffBracketProps = {
  rounds: PlayoffRound[];
  activeRoundIndex: number;
  onActiveRoundIndexChange: (activeRoundIndex: number) => void;
};

export function PlayoffBracket({
  rounds,
  activeRoundIndex,
  onActiveRoundIndexChange,
}: PlayoffBracketProps) {
  const dragStartX = useRef<number | null>(null);
  const maxActiveRoundIndex = Math.max(0, rounds.length - 2);
  const safeActiveRoundIndex = Math.min(
    Math.max(activeRoundIndex, 0),
    maxActiveRoundIndex,
  );

  const layout = useMemo(
    () => calculateSlidingLayout(rounds, safeActiveRoundIndex),
    [rounds, safeActiveRoundIndex],
  );

  const canGoPrev = safeActiveRoundIndex > 0;
  const canGoNext = safeActiveRoundIndex < maxActiveRoundIndex;

  const goPrev = () => {
    onActiveRoundIndexChange(Math.max(0, safeActiveRoundIndex - 1));
  };

  const goNext = () => {
    onActiveRoundIndexChange(
      Math.min(maxActiveRoundIndex, safeActiveRoundIndex + 1),
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = event.clientX;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;

    const deltaX = event.clientX - dragStartX.current;
    dragStartX.current = null;

    if (deltaX < -SWIPE_THRESHOLD && canGoNext) {
      goNext();
      return;
    }

    if (deltaX > SWIPE_THRESHOLD && canGoPrev) {
      goPrev();
    }
  };

  if (!layout.leftRound) {
    return null;
  }

  return (
    <>
      <div
        className="relative mb-2 h-4 max-w-full overflow-hidden text-xs font-medium uppercase tracking-wide text-neutral-500"
        style={{ width: layout.contentWidth }}
      >
        {layout.roundTitles.map((roundTitle) => (
          <div
            key={roundTitle.id}
            className="absolute top-0 transition-transform duration-300 ease-in-out"
            style={{
              width: MATCH_WIDTH,
              transform: `translate3d(${roundTitle.x}px, 0, 0)`,
            }}
          >
            {roundTitle.title}
          </div>
        ))}
      </div>

      <div
        className="relative max-w-full overflow-hidden rounded-2xl bg-white shadow-sm transition-[height] duration-300 ease-in-out touch-pan-y select-none"
        style={{ width: layout.contentWidth, height: layout.contentHeight }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
      >
        {layout.connectionSegments.map((segment) => (
          <div
            key={segment.id}
            className="absolute z-0 rounded-full bg-neutral-300 transition-all duration-300 ease-in-out"
            style={{
              width: segment.width,
              height: segment.height,
              transform: `translate3d(${segment.x}px, ${segment.y}px, 0)`,
            }}
          />
        ))}

        {layout.matches.map((match) => (
          <div
            key={match.id}
            className="absolute z-10 rounded-xl border border-neutral-200 bg-white p-3 shadow-sm transition-transform duration-300 ease-in-out"
            style={{
              width: MATCH_WIDTH,
              height: MATCH_HEIGHT,
              transform: `translate3d(${match.x}px, ${match.y}px, 0)`,
            }}
          >
            <div className="text-xs font-medium text-neutral-500">
              {match.roundTitle}
            </div>
            <div className="mt-1 text-sm font-semibold">{match.title}</div>
            <div className="mt-1 h-2 w-20 rounded-full bg-neutral-100" />
          </div>
        ))}
      </div>
    </>
  );
}
