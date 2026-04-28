import React, { useLayoutEffect, useMemo, useRef, useState } from "react";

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

type PlayoffBracketOptions = {
  matchHeight: number;
  columnGap: number;
  baseGap: number;
  sidePadding: number;
  topPadding: number;
  swipeThreshold: number;
  lineWidth: number;
  offscreenPairCenterGap: number;
  nextRoundPeekWidth: number;
};

type PlayoffBracketMetrics = PlayoffBracketOptions & {
  contentWidth: number;
  matchWidth: number;
  columnStride: number;
};

const DEFAULT_MATCH_WIDTH = 148;
const DEFAULT_OPTIONS: PlayoffBracketOptions = {
  matchHeight: 72,
  columnGap: 35,
  baseGap: 16,
  sidePadding: 16,
  topPadding: 16,
  swipeThreshold: 48,
  lineWidth: 2,
  offscreenPairCenterGap: 18,
  nextRoundPeekWidth: 10,
};
const DEFAULT_CONTENT_WIDTH =
  DEFAULT_OPTIONS.sidePadding +
  DEFAULT_MATCH_WIDTH * 2 +
  DEFAULT_OPTIONS.columnGap * 2 +
  DEFAULT_OPTIONS.nextRoundPeekWidth;

function resolveMetrics(
  options: PlayoffBracketOptions,
  containerWidth: number,
): PlayoffBracketMetrics {
  const contentWidth = containerWidth || DEFAULT_CONTENT_WIDTH;
  const matchWidth = Math.max(
    1,
    (contentWidth -
      options.sidePadding -
      options.columnGap * 2 -
      options.nextRoundPeekWidth) /
      2,
  );

  return {
    ...options,
    contentWidth,
    matchWidth,
    columnStride: matchWidth + options.columnGap,
  };
}

function createCompactRoundLayout(
  round: PlayoffRound,
  x: number,
  metrics: PlayoffBracketMetrics,
) {
  return round.matches.map((match, index): LayoutMatch => {
    const y =
      metrics.topPadding + index * (metrics.matchHeight + metrics.baseGap);

    return {
      ...match,
      x,
      y,
      centerY: y + metrics.matchHeight / 2,
      roundTitle: round.title,
    };
  });
}

function createRoundLayoutFromSources(
  round: PlayoffRound,
  sourceMatches: LayoutMatch[],
  x: number,
  metrics: PlayoffBracketMetrics,
) {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const sourceA = sourceMatches[match.matchIndex * 2];
    const sourceB = sourceMatches[match.matchIndex * 2 + 1];

    if (!sourceA || !sourceB) return [];

    const centerY = (sourceA.centerY + sourceB.centerY) / 2;
    const y = centerY - metrics.matchHeight / 2;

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
  metrics: PlayoffBracketMetrics,
) {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const targetMatch = targetMatches[Math.floor(match.matchIndex / 2)];

    if (!targetMatch) return [];

    const pairOffset =
      match.matchIndex % 2 === 0
        ? -metrics.offscreenPairCenterGap / 2
        : metrics.offscreenPairCenterGap / 2;
    const centerY = targetMatch.centerY + pairOffset;
    const y = centerY - metrics.matchHeight / 2;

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
  metrics: PlayoffBracketMetrics,
) {
  const anchorMatch = roundMatches[roundMatches.length - 1];

  if (!anchorMatch) return [];

  return (round.extraMatches ?? []).map((match, index): LayoutMatch => {
    const y =
      anchorMatch.y + (index + 1) * (metrics.matchHeight + metrics.baseGap);

    return {
      ...match,
      x,
      y,
      centerY: y + metrics.matchHeight / 2,
      roundTitle: round.title,
    };
  });
}

function createHorizontalSegment(
  id: string,
  x1: number,
  x2: number,
  centerY: number,
  metrics: PlayoffBracketMetrics,
): ConnectionSegment {
  const x = Math.min(x1, x2);
  const width = Math.abs(x2 - x1);

  return {
    id,
    x,
    y: centerY - metrics.lineWidth / 2,
    width,
    height: metrics.lineWidth,
  };
}

function createVerticalSegment(
  id: string,
  x: number,
  y1: number,
  y2: number,
  metrics: PlayoffBracketMetrics,
): ConnectionSegment {
  const y = Math.min(y1, y2);
  const height = Math.abs(y2 - y1);

  return {
    id,
    x: x - metrics.lineWidth / 2,
    y,
    width: metrics.lineWidth,
    height,
  };
}

function createMergeSegments(
  sourceMatches: LayoutMatch[],
  targetMatches: LayoutMatch[],
  getEndX: (targetMatch: LayoutMatch) => number,
  getMiddleX: (startX: number, endX: number) => number,
  metrics: PlayoffBracketMetrics,
) {
  return targetMatches.flatMap((targetMatch): ConnectionSegment[] => {
    const sourceA = sourceMatches[targetMatch.matchIndex * 2];
    const sourceB = sourceMatches[targetMatch.matchIndex * 2 + 1];

    if (!sourceA || !sourceB) return [];

    const startX = sourceA.x + metrics.matchWidth;
    const endX = getEndX(targetMatch);
    const middleX = getMiddleX(startX, endX);

    const y1 = sourceA.centerY;
    const y2 = sourceB.centerY;
    const y3 = targetMatch.centerY;

    return [
      createHorizontalSegment(
        `${targetMatch.id}-source-a`,
        startX,
        middleX,
        y1,
        metrics,
      ),
      createHorizontalSegment(
        `${targetMatch.id}-source-b`,
        startX,
        middleX,
        y2,
        metrics,
      ),
      createVerticalSegment(`${targetMatch.id}-join`, middleX, y1, y2, metrics),
      createHorizontalSegment(
        `${targetMatch.id}-target`,
        middleX,
        endX,
        y3,
        metrics,
      ),
    ];
  });
}

function calculateSlidingLayout(
  rounds: PlayoffRound[],
  activeRoundIndex: number,
  metrics: PlayoffBracketMetrics,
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
      contentWidth: metrics.contentWidth,
      matchWidth: metrics.matchWidth,
      matchHeight: metrics.matchHeight,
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
  const getRoundX = (roundIndex: number) =>
    metrics.sidePadding +
    (roundIndex - activeRoundIndex) * metrics.columnStride;
  const getRoundTitleX = (roundIndex: number) =>
    roundIndex === activeRoundIndex + 2
      ? metrics.contentWidth
      : getRoundX(roundIndex);

  matchesByRoundIndex.set(
    activeRoundIndex,
    createCompactRoundLayout(leftRound, getRoundX(activeRoundIndex), metrics),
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
      createRoundLayoutFromSources(
        round,
        sourceMatches,
        getRoundX(roundIndex),
        metrics,
      ),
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
      createRoundLayoutFromTargets(
        round,
        targetMatches,
        getRoundX(roundIndex),
        metrics,
      ),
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
          metrics,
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
      metrics,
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
          metrics,
        ),
      ];
    });
  const contentHeight =
    Math.max(
      ...heightMatches.map(
        (match) => match.y + metrics.matchHeight + metrics.topPadding,
      ),
    ) || 0;

  return {
    leftRound,
    rightRound,
    matches,
    roundTitles,
    connectionSegments,
    contentHeight,
    contentWidth: metrics.contentWidth,
    matchWidth: metrics.matchWidth,
    matchHeight: metrics.matchHeight,
  };
}

type PlayoffBracketProps = {
  rounds: PlayoffRound[];
  activeRoundIndex: number;
  onActiveRoundIndexChange: (activeRoundIndex: number) => void;
  matchHeight?: number;
  columnGap?: number;
  baseGap?: number;
  sidePadding?: number;
  topPadding?: number;
  swipeThreshold?: number;
  lineWidth?: number;
  offscreenPairCenterGap?: number;
  nextRoundPeekWidth?: number;
};

export function PlayoffBracket({
  rounds,
  activeRoundIndex,
  onActiveRoundIndexChange,
  matchHeight = DEFAULT_OPTIONS.matchHeight,
  columnGap = DEFAULT_OPTIONS.columnGap,
  baseGap = DEFAULT_OPTIONS.baseGap,
  sidePadding = DEFAULT_OPTIONS.sidePadding,
  topPadding = DEFAULT_OPTIONS.topPadding,
  swipeThreshold = DEFAULT_OPTIONS.swipeThreshold,
  lineWidth = DEFAULT_OPTIONS.lineWidth,
  offscreenPairCenterGap = DEFAULT_OPTIONS.offscreenPairCenterGap,
  nextRoundPeekWidth = DEFAULT_OPTIONS.nextRoundPeekWidth,
}: PlayoffBracketProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const maxActiveRoundIndex = Math.max(0, rounds.length - 2);
  const safeActiveRoundIndex = Math.min(
    Math.max(activeRoundIndex, 0),
    maxActiveRoundIndex,
  );

  const options = useMemo(
    () => ({
      matchHeight,
      columnGap,
      baseGap,
      sidePadding,
      topPadding,
      swipeThreshold,
      lineWidth,
      offscreenPairCenterGap,
      nextRoundPeekWidth,
    }),
    [
      matchHeight,
      columnGap,
      baseGap,
      sidePadding,
      topPadding,
      swipeThreshold,
      lineWidth,
      offscreenPairCenterGap,
      nextRoundPeekWidth,
    ],
  );

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const updateWidth = () => {
      setContainerWidth(container.getBoundingClientRect().width);
    };
    const observer = new ResizeObserver(updateWidth);

    updateWidth();
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  const metrics = useMemo(
    () => resolveMetrics(options, containerWidth),
    [containerWidth, options],
  );

  const layout = useMemo(
    () => calculateSlidingLayout(rounds, safeActiveRoundIndex, metrics),
    [rounds, safeActiveRoundIndex, metrics],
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

    if (deltaX < -metrics.swipeThreshold && canGoNext) {
      goNext();
      return;
    }

    if (deltaX > metrics.swipeThreshold && canGoPrev) {
      goPrev();
    }
  };

  if (!layout.leftRound) {
    return null;
  }

  return (
    <div ref={containerRef} className="w-full">
      <div
        className="relative mb-2 h-4 max-w-full overflow-hidden text-xs font-medium uppercase tracking-wide text-neutral-500"
        style={{ width: layout.contentWidth }}
      >
        {layout.roundTitles.map((roundTitle) => (
          <div
            key={roundTitle.id}
            className="absolute top-0 transition-transform duration-300 ease-in-out"
            style={{
              width: layout.matchWidth,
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
              width: layout.matchWidth,
              height: layout.matchHeight,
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
    </div>
  );
}
