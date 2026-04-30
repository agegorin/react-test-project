# Playoff Feature Refactor & Test Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move playoff files to `src/playoff/`, split into 5 focused modules, install Vitest, add TDD unit tests for all pure functions and a component smoke test, and apply 4 bug fixes.

**Architecture:** Pure layout logic is extracted into three files (`metrics.ts`, `segments.ts`, `layout.ts`) with no React dependency, making them trivially unit-testable. The React component (`PlayoffBracket.tsx`) imports from these and handles only rendering and gestures. A barrel `index.ts` exposes the public API.

**Tech Stack:** React 19, TypeScript, Vitest, jsdom, @testing-library/react, @testing-library/jest-dom

---

### Task 1: Install Vitest and configure test environment

**Files:**
- Modify: `vite.config.ts`
- Modify: `package.json`
- Create: `src/test-setup.ts`

- [ ] **Step 1: Install test dependencies**

```bash
pnpm add -D vitest jsdom @testing-library/react @testing-library/jest-dom
```

Expected: dependencies added to `package.json` devDependencies.

- [ ] **Step 2: Update `vite.config.ts`**

Full file after edit:
```ts
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
```

- [ ] **Step 3: Create `src/test-setup.ts`**

```ts
import '@testing-library/jest-dom'

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
```

- [ ] **Step 4: Add test script to `package.json`**

In the `"scripts"` section add:
```json
"test": "vitest"
```

- [ ] **Step 5: Verify setup with a dummy test**

Create `src/playoff/__tests__/setup.test.ts` (temporary):
```ts
import { describe, it, expect } from 'vitest'

describe('setup', () => {
  it('works', () => {
    expect(1 + 1).toBe(2)
  })
})
```

Run: `pnpm test --run`
Expected: 1 test passing.

- [ ] **Step 6: Delete the dummy test**

```bash
rm src/playoff/__tests__/setup.test.ts
```

- [ ] **Step 7: Commit**

```bash
git add vite.config.ts package.json pnpm-lock.yaml src/test-setup.ts
git commit -m "chore: install and configure Vitest with jsdom"
```

---

### Task 2: Create `src/playoff/types.ts`

**Files:**
- Create: `src/playoff/types.ts`

- [ ] **Step 1: Create `src/playoff/types.ts`**

```ts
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

export type LayoutMatch = PlayoffMatch & {
  x: number;
  y: number;
  centerY: number;
  roundTitle: string;
};

export type ConnectionSegment = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LayoutRoundTitle = {
  id: string;
  title: string;
  x: number;
};

export type PlayoffBracketOptions = {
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

export type PlayoffBracketMetrics = PlayoffBracketOptions & {
  contentWidth: number;
  matchWidth: number;
  columnStride: number;
};
```

- [ ] **Step 2: Commit**

```bash
git add src/playoff/types.ts
git commit -m "feat: create playoff/types.ts"
```

---

### Task 3: Create `src/playoff/metrics.ts` with tests

**Files:**
- Create: `src/playoff/metrics.ts`
- Create: `src/playoff/__tests__/metrics.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/playoff/__tests__/metrics.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { resolveMetrics, DEFAULT_OPTIONS, DEFAULT_CONTENT_WIDTH } from '../metrics'

describe('resolveMetrics', () => {
  it('falls back to DEFAULT_CONTENT_WIDTH when containerWidth is 0', () => {
    const metrics = resolveMetrics(DEFAULT_OPTIONS, 0)
    expect(metrics.contentWidth).toBe(DEFAULT_CONTENT_WIDTH)
  })

  it('uses the provided containerWidth when non-zero', () => {
    const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)
    expect(metrics.contentWidth).toBe(400)
  })

  it('computes matchWidth correctly for containerWidth 400', () => {
    // (400 - sidePadding:16 - columnGap*2:70 - nextRoundPeekWidth:10) / 2 = 304/2 = 152
    const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)
    expect(metrics.matchWidth).toBe(152)
  })

  it('computes columnStride as matchWidth + columnGap', () => {
    const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)
    expect(metrics.columnStride).toBe(152 + DEFAULT_OPTIONS.columnGap)
  })

  it('passes all options through to the returned metrics', () => {
    const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)
    expect(metrics.matchHeight).toBe(DEFAULT_OPTIONS.matchHeight)
    expect(metrics.lineWidth).toBe(DEFAULT_OPTIONS.lineWidth)
  })
})
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `pnpm test --run src/playoff/__tests__/metrics.test.ts`
Expected: FAIL — "Cannot find module '../metrics'"

- [ ] **Step 3: Create `src/playoff/metrics.ts`**

```ts
import type { PlayoffBracketOptions, PlayoffBracketMetrics } from './types'

const DEFAULT_MATCH_WIDTH = 148

export const DEFAULT_OPTIONS: PlayoffBracketOptions = {
  matchHeight: 72,
  columnGap: 35,
  baseGap: 16,
  sidePadding: 16,
  topPadding: 16,
  swipeThreshold: 48,
  lineWidth: 2,
  offscreenPairCenterGap: 18,
  nextRoundPeekWidth: 10,
}

export const DEFAULT_CONTENT_WIDTH =
  DEFAULT_OPTIONS.sidePadding +
  DEFAULT_MATCH_WIDTH * 2 +
  DEFAULT_OPTIONS.columnGap * 2 +
  DEFAULT_OPTIONS.nextRoundPeekWidth

export function resolveMetrics(
  options: PlayoffBracketOptions,
  containerWidth: number,
): PlayoffBracketMetrics {
  const contentWidth = containerWidth || DEFAULT_CONTENT_WIDTH
  const matchWidth = Math.max(
    1,
    (contentWidth -
      options.sidePadding -
      options.columnGap * 2 -
      options.nextRoundPeekWidth) /
      2,
  )

  return {
    ...options,
    contentWidth,
    matchWidth,
    columnStride: matchWidth + options.columnGap,
  }
}
```

- [ ] **Step 4: Run tests and verify they pass**

Run: `pnpm test --run src/playoff/__tests__/metrics.test.ts`
Expected: 5 tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/playoff/metrics.ts src/playoff/__tests__/metrics.test.ts
git commit -m "feat: extract resolveMetrics into metrics.ts with tests"
```

---

### Task 4: Create `src/playoff/segments.ts` with tests

**Files:**
- Create: `src/playoff/segments.ts`
- Create: `src/playoff/__tests__/segments.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/playoff/__tests__/segments.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { createHorizontalSegment, createVerticalSegment, createMergeSegments } from '../segments'
import { resolveMetrics, DEFAULT_OPTIONS } from '../metrics'
import type { LayoutMatch } from '../types'

const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)

describe('createHorizontalSegment', () => {
  it('returns correct geometry for a left-to-right segment', () => {
    const seg = createHorizontalSegment('seg-1', 10, 60, 100, metrics)
    expect(seg).toEqual({
      id: 'seg-1',
      x: 10,
      y: 100 - metrics.lineWidth / 2,
      width: 50,
      height: metrics.lineWidth,
    })
  })

  it('normalises reversed x coordinates', () => {
    const seg = createHorizontalSegment('seg-2', 60, 10, 100, metrics)
    expect(seg.x).toBe(10)
    expect(seg.width).toBe(50)
  })
})

describe('createVerticalSegment', () => {
  it('returns correct geometry for a top-to-bottom segment', () => {
    const seg = createVerticalSegment('seg-3', 100, 20, 80, metrics)
    expect(seg).toEqual({
      id: 'seg-3',
      x: 100 - metrics.lineWidth / 2,
      y: 20,
      width: metrics.lineWidth,
      height: 60,
    })
  })

  it('normalises reversed y coordinates', () => {
    const seg = createVerticalSegment('seg-4', 100, 80, 20, metrics)
    expect(seg.y).toBe(20)
    expect(seg.height).toBe(60)
  })
})

describe('createMergeSegments', () => {
  const sourceMatches: LayoutMatch[] = [
    { id: 'r0-m0', roundIndex: 0, matchIndex: 0, title: 'M1', x: 16, y: 16, centerY: 52, roundTitle: 'R1' },
    { id: 'r0-m1', roundIndex: 0, matchIndex: 1, title: 'M2', x: 16, y: 104, centerY: 140, roundTitle: 'R1' },
  ]
  const targetMatches: LayoutMatch[] = [
    { id: 'r1-m0', roundIndex: 1, matchIndex: 0, title: 'M3', x: 203, y: 60, centerY: 96, roundTitle: 'R2' },
  ]

  it('returns 4 segments per target match', () => {
    const segments = createMergeSegments(
      sourceMatches,
      targetMatches,
      (t) => t.x,
      (startX, endX) => (startX + endX) / 2,
      metrics,
    )
    expect(segments).toHaveLength(4)
  })

  it('names segments with correct id suffixes', () => {
    const segments = createMergeSegments(
      sourceMatches,
      targetMatches,
      (t) => t.x,
      (startX, endX) => (startX + endX) / 2,
      metrics,
    )
    expect(segments[0].id).toBe('r1-m0-source-a')
    expect(segments[1].id).toBe('r1-m0-source-b')
    expect(segments[2].id).toBe('r1-m0-join')
    expect(segments[3].id).toBe('r1-m0-target')
  })

  it('returns no segments when source matches are missing', () => {
    const segments = createMergeSegments(
      [],
      targetMatches,
      (t) => t.x,
      (startX, endX) => (startX + endX) / 2,
      metrics,
    )
    expect(segments).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `pnpm test --run src/playoff/__tests__/segments.test.ts`
Expected: FAIL — "Cannot find module '../segments'"

- [ ] **Step 3: Create `src/playoff/segments.ts`**

```ts
import type { LayoutMatch, ConnectionSegment, PlayoffBracketMetrics } from './types'

export function createHorizontalSegment(
  id: string,
  x1: number,
  x2: number,
  centerY: number,
  metrics: PlayoffBracketMetrics,
): ConnectionSegment {
  const x = Math.min(x1, x2)
  const width = Math.abs(x2 - x1)

  return {
    id,
    x,
    y: centerY - metrics.lineWidth / 2,
    width,
    height: metrics.lineWidth,
  }
}

export function createVerticalSegment(
  id: string,
  x: number,
  y1: number,
  y2: number,
  metrics: PlayoffBracketMetrics,
): ConnectionSegment {
  const y = Math.min(y1, y2)
  const height = Math.abs(y2 - y1)

  return {
    id,
    x: x - metrics.lineWidth / 2,
    y,
    width: metrics.lineWidth,
    height,
  }
}

export function createMergeSegments(
  sourceMatches: LayoutMatch[],
  targetMatches: LayoutMatch[],
  getEndX: (targetMatch: LayoutMatch) => number,
  getMiddleX: (startX: number, endX: number) => number,
  metrics: PlayoffBracketMetrics,
): ConnectionSegment[] {
  return targetMatches.flatMap((targetMatch): ConnectionSegment[] => {
    const sourceA = sourceMatches[targetMatch.matchIndex * 2]
    const sourceB = sourceMatches[targetMatch.matchIndex * 2 + 1]

    if (!sourceA || !sourceB) return []

    const startX = sourceA.x + metrics.matchWidth
    const endX = getEndX(targetMatch)
    const middleX = getMiddleX(startX, endX)

    const y1 = sourceA.centerY
    const y2 = sourceB.centerY
    const y3 = targetMatch.centerY

    return [
      createHorizontalSegment(`${targetMatch.id}-source-a`, startX, middleX, y1, metrics),
      createHorizontalSegment(`${targetMatch.id}-source-b`, startX, middleX, y2, metrics),
      createVerticalSegment(`${targetMatch.id}-join`, middleX, y1, y2, metrics),
      createHorizontalSegment(`${targetMatch.id}-target`, middleX, endX, y3, metrics),
    ]
  })
}
```

- [ ] **Step 4: Run tests and verify they pass**

Run: `pnpm test --run src/playoff/__tests__/segments.test.ts`
Expected: 7 tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/playoff/segments.ts src/playoff/__tests__/segments.test.ts
git commit -m "feat: extract segment helpers into segments.ts with tests"
```

---

### Task 5: Create `src/playoff/layout.ts` with tests (bug fixes #1, #2, #4)

**Files:**
- Create: `src/playoff/layout.ts`
- Create: `src/playoff/__tests__/layout.test.ts`

Bug fix #1 — remove duplicate `createExtraRoundLayout` call: `contentHeight` is computed from `matches` (which already includes extra matches), eliminating the separate `heightMatches` variable.
Bug fix #2 — `Math.max(0, ...values)` instead of `Math.max(...values) || 0`.
Bug fix #4 — `roundIndex >= activeRoundIndex + 2` instead of `=== activeRoundIndex + 2` in `getRoundTitleX`.

- [ ] **Step 1: Write failing tests**

Create `src/playoff/__tests__/layout.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { calculateSlidingLayout } from '../layout'
import { resolveMetrics, DEFAULT_OPTIONS } from '../metrics'
import type { PlayoffRound } from '../types'

const metrics = resolveMetrics(DEFAULT_OPTIONS, 400)

function makeRound(roundIndex: number, title: string, count: number): PlayoffRound {
  return {
    id: `round-${roundIndex}`,
    title,
    matches: Array.from({ length: count }, (_, matchIndex) => ({
      id: `r${roundIndex}-m${matchIndex}`,
      roundIndex,
      matchIndex,
      title: `Match ${matchIndex + 1}`,
    })),
  }
}

describe('calculateSlidingLayout', () => {
  it('returns contentHeight 0 when rounds array is empty', () => {
    const layout = calculateSlidingLayout([], 0, metrics)
    expect(layout.contentHeight).toBe(0)
  })

  it('returns contentHeight 0 when activeRoundIndex has no matching round', () => {
    const layout = calculateSlidingLayout([], 5, metrics)
    expect(layout.contentHeight).toBe(0)
  })

  it('returns correct contentHeight for a 2-round bracket', () => {
    // Round 0: 2 matches — y[0]=topPadding(16), y[1]=16+matchHeight(72)+baseGap(16)=104
    // Round 1: 1 match  — centerY=(52+140)/2=96, y=96-36=60
    // contentHeight = max(0, 16+72+16, 104+72+16, 60+72+16) = max(0,104,192,148) = 192
    const rounds = [makeRound(0, 'R1', 2), makeRound(1, 'R2', 1)]
    const layout = calculateSlidingLayout(rounds, 0, metrics)
    expect(layout.contentHeight).toBe(192)
  })

  it('appends extra matches after main round matches', () => {
    const rounds: PlayoffRound[] = [
      makeRound(0, 'R1', 2),
      {
        ...makeRound(1, 'Final', 1),
        extraMatches: [{ id: 'r1-extra', roundIndex: 1, matchIndex: 1, title: 'Third place' }],
      },
    ]
    const layout = calculateSlidingLayout(rounds, 0, metrics)
    const extraMatch = layout.matches.find((m) => m.id === 'r1-extra')
    expect(extraMatch).toBeDefined()
  })

  it('positions all peek rounds (>= activeRoundIndex+2) at contentWidth in roundTitles', () => {
    // rounds[2] is activeRoundIndex+2, rounds[3] is activeRoundIndex+3
    // Old code used `=== activeRoundIndex+2` so rounds[3] got getRoundX(3)=577, not contentWidth
    // Fixed code uses `>= activeRoundIndex+2` so both get contentWidth (400)
    const rounds = [
      makeRound(0, 'R1', 8),
      makeRound(1, 'R2', 4),
      makeRound(2, 'R3', 2),
      makeRound(3, 'R4', 1),
    ]
    const layout = calculateSlidingLayout(rounds, 0, metrics)
    const titleR3 = layout.roundTitles.find((t) => t.id === 'round-2')
    const titleR4 = layout.roundTitles.find((t) => t.id === 'round-3')
    expect(titleR3?.x).toBe(metrics.contentWidth)
    expect(titleR4?.x).toBe(metrics.contentWidth)
  })
})
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `pnpm test --run src/playoff/__tests__/layout.test.ts`
Expected: FAIL — "Cannot find module '../layout'"

- [ ] **Step 3: Create `src/playoff/layout.ts`**

```ts
import type {
  PlayoffRound,
  LayoutMatch,
  LayoutRoundTitle,
  ConnectionSegment,
  PlayoffBracketMetrics,
} from './types'
import { createMergeSegments } from './segments'

function createCompactRoundLayout(
  round: PlayoffRound,
  x: number,
  metrics: PlayoffBracketMetrics,
): LayoutMatch[] {
  return round.matches.map((match, index): LayoutMatch => {
    const y = metrics.topPadding + index * (metrics.matchHeight + metrics.baseGap)

    return {
      ...match,
      x,
      y,
      centerY: y + metrics.matchHeight / 2,
      roundTitle: round.title,
    }
  })
}

function createRoundLayoutFromSources(
  round: PlayoffRound,
  sourceMatches: LayoutMatch[],
  x: number,
  metrics: PlayoffBracketMetrics,
): LayoutMatch[] {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const sourceA = sourceMatches[match.matchIndex * 2]
    const sourceB = sourceMatches[match.matchIndex * 2 + 1]

    if (!sourceA || !sourceB) return []

    const centerY = (sourceA.centerY + sourceB.centerY) / 2
    const y = centerY - metrics.matchHeight / 2

    return [{ ...match, x, y, centerY, roundTitle: round.title }]
  })
}

function createRoundLayoutFromTargets(
  round: PlayoffRound,
  targetMatches: LayoutMatch[],
  x: number,
  metrics: PlayoffBracketMetrics,
): LayoutMatch[] {
  return round.matches.flatMap((match): LayoutMatch[] => {
    const targetMatch = targetMatches[Math.floor(match.matchIndex / 2)]

    if (!targetMatch) return []

    const pairOffset =
      match.matchIndex % 2 === 0
        ? -metrics.offscreenPairCenterGap / 2
        : metrics.offscreenPairCenterGap / 2
    const centerY = targetMatch.centerY + pairOffset
    const y = centerY - metrics.matchHeight / 2

    return [{ ...match, x, y, centerY, roundTitle: round.title }]
  })
}

function createExtraRoundLayout(
  round: PlayoffRound,
  roundMatches: LayoutMatch[],
  x: number,
  metrics: PlayoffBracketMetrics,
): LayoutMatch[] {
  const anchorMatch = roundMatches[roundMatches.length - 1]

  if (!anchorMatch) return []

  return (round.extraMatches ?? []).map((match, index): LayoutMatch => {
    const y = anchorMatch.y + (index + 1) * (metrics.matchHeight + metrics.baseGap)

    return {
      ...match,
      x,
      y,
      centerY: y + metrics.matchHeight / 2,
      roundTitle: round.title,
    }
  })
}

type SlidingLayout = {
  leftRound: PlayoffRound | undefined
  rightRound: PlayoffRound | undefined
  matches: LayoutMatch[]
  roundTitles: LayoutRoundTitle[]
  connectionSegments: ConnectionSegment[]
  contentHeight: number
  contentWidth: number
  matchWidth: number
  matchHeight: number
}

export function calculateSlidingLayout(
  rounds: PlayoffRound[],
  activeRoundIndex: number,
  metrics: PlayoffBracketMetrics,
): SlidingLayout {
  const leftRound = rounds[activeRoundIndex]
  const rightRound = rounds[activeRoundIndex + 1]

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
    }
  }

  const firstRenderedRoundIndex = Math.max(0, activeRoundIndex - 2)
  const lastRenderedRoundIndex = Math.min(rounds.length - 1, activeRoundIndex + 3)
  const renderedRoundIndexes = Array.from(
    { length: lastRenderedRoundIndex - firstRenderedRoundIndex + 1 },
    (_, index) => firstRenderedRoundIndex + index,
  )
  const matchesByRoundIndex = new Map<number, LayoutMatch[]>()
  const getRoundX = (roundIndex: number) =>
    metrics.sidePadding + (roundIndex - activeRoundIndex) * metrics.columnStride
  const getRoundTitleX = (roundIndex: number) =>
    roundIndex >= activeRoundIndex + 2 ? metrics.contentWidth : getRoundX(roundIndex)

  matchesByRoundIndex.set(
    activeRoundIndex,
    createCompactRoundLayout(leftRound, getRoundX(activeRoundIndex), metrics),
  )

  for (
    let roundIndex = activeRoundIndex + 1;
    roundIndex <= lastRenderedRoundIndex;
    roundIndex += 1
  ) {
    const round = rounds[roundIndex]
    const sourceMatches = matchesByRoundIndex.get(roundIndex - 1)

    if (!sourceMatches) {
      matchesByRoundIndex.set(roundIndex, [])
      continue
    }

    matchesByRoundIndex.set(
      roundIndex,
      createRoundLayoutFromSources(round, sourceMatches, getRoundX(roundIndex), metrics),
    )
  }

  for (
    let roundIndex = activeRoundIndex - 1;
    roundIndex >= firstRenderedRoundIndex;
    roundIndex -= 1
  ) {
    const round = rounds[roundIndex]
    const targetMatches = matchesByRoundIndex.get(roundIndex + 1)

    if (!targetMatches) {
      matchesByRoundIndex.set(roundIndex, [])
      continue
    }

    matchesByRoundIndex.set(
      roundIndex,
      createRoundLayoutFromTargets(round, targetMatches, getRoundX(roundIndex), metrics),
    )
  }

  const matches = renderedRoundIndexes.flatMap((roundIndex) => {
    const roundMatches = matchesByRoundIndex.get(roundIndex) ?? []

    return [
      ...roundMatches,
      ...createExtraRoundLayout(rounds[roundIndex], roundMatches, getRoundX(roundIndex), metrics),
    ]
  })

  const roundTitles: LayoutRoundTitle[] = renderedRoundIndexes.map((roundIndex) => ({
    id: rounds[roundIndex].id,
    title: rounds[roundIndex].title,
    x: getRoundTitleX(roundIndex),
  }))

  const connectionSegments = renderedRoundIndexes.flatMap((roundIndex) => {
    const sourceMatches = matchesByRoundIndex.get(roundIndex)
    const targetMatches = matchesByRoundIndex.get(roundIndex + 1)

    if (!sourceMatches || !targetMatches) return []

    return createMergeSegments(
      sourceMatches,
      targetMatches,
      (targetMatch) => targetMatch.x,
      (startX, endX) => (startX + endX) / 2,
      metrics,
    )
  })

  const contentHeight = Math.max(
    0,
    ...matches
      .filter((m) => m.x >= getRoundX(activeRoundIndex))
      .map((m) => m.y + metrics.matchHeight + metrics.topPadding),
  )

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
  }
}
```

- [ ] **Step 4: Run tests and verify they pass**

Run: `pnpm test --run src/playoff/__tests__/layout.test.ts`
Expected: 5 tests passing.

- [ ] **Step 5: Commit**

```bash
git add src/playoff/layout.ts src/playoff/__tests__/layout.test.ts
git commit -m "feat: extract layout logic into layout.ts with tests; fix contentHeight, Math.max, and roundTitleX bugs"
```

---

### Task 6: Create `src/playoff/PlayoffBracket.tsx` with smoke test (bug fix #3)

**Files:**
- Create: `src/playoff/PlayoffBracket.tsx`
- Create: `src/playoff/__tests__/PlayoffBracket.test.tsx`

Bug fix #3 — add `onPointerLeave` to clear `dragStartX` when the pointer exits the container.

- [ ] **Step 1: Write failing smoke test**

Create `src/playoff/__tests__/PlayoffBracket.test.tsx`:
```tsx
import { describe, it } from 'vitest'
import { render } from '@testing-library/react'
import { PlayoffBracket } from '../PlayoffBracket'

describe('PlayoffBracket', () => {
  it('renders without throwing given minimal valid props', () => {
    const rounds = [
      {
        id: 'round-0',
        title: 'Round 1',
        matches: [{ id: 'r0-m0', roundIndex: 0, matchIndex: 0, title: 'Match 1' }],
      },
    ]
    render(
      <PlayoffBracket
        rounds={rounds}
        activeRoundIndex={0}
        onActiveRoundIndexChange={() => {}}
      />
    )
  })
})
```

- [ ] **Step 2: Run test and verify it fails**

Run: `pnpm test --run src/playoff/__tests__/PlayoffBracket.test.tsx`
Expected: FAIL — "Cannot find module '../PlayoffBracket'"

- [ ] **Step 3: Create `src/playoff/PlayoffBracket.tsx`**

```tsx
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PlayoffRound } from './types'
import { DEFAULT_OPTIONS, resolveMetrics } from './metrics'
import { calculateSlidingLayout } from './layout'

type PlayoffBracketProps = {
  rounds: PlayoffRound[]
  activeRoundIndex: number
  onActiveRoundIndexChange: (activeRoundIndex: number) => void
  matchHeight?: number
  columnGap?: number
  baseGap?: number
  sidePadding?: number
  topPadding?: number
  swipeThreshold?: number
  lineWidth?: number
  offscreenPairCenterGap?: number
  nextRoundPeekWidth?: number
}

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
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const dragStartX = useRef<number | null>(null)
  const maxActiveRoundIndex = Math.max(0, rounds.length - 2)
  const safeActiveRoundIndex = Math.min(Math.max(activeRoundIndex, 0), maxActiveRoundIndex)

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
  )

  useLayoutEffect(() => {
    const container = containerRef.current

    if (!container) return

    const updateWidth = () => {
      setContainerWidth(container.getBoundingClientRect().width)
    }
    const observer = new ResizeObserver(updateWidth)

    updateWidth()
    observer.observe(container)

    return () => {
      observer.disconnect()
    }
  }, [])

  const metrics = useMemo(() => resolveMetrics(options, containerWidth), [containerWidth, options])

  const layout = useMemo(
    () => calculateSlidingLayout(rounds, safeActiveRoundIndex, metrics),
    [rounds, safeActiveRoundIndex, metrics],
  )

  const canGoPrev = safeActiveRoundIndex > 0
  const canGoNext = safeActiveRoundIndex < maxActiveRoundIndex

  const goPrev = () => {
    onActiveRoundIndexChange(Math.max(0, safeActiveRoundIndex - 1))
  }

  const goNext = () => {
    onActiveRoundIndexChange(Math.min(maxActiveRoundIndex, safeActiveRoundIndex + 1))
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = event.clientX
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return

    const deltaX = event.clientX - dragStartX.current
    dragStartX.current = null

    if (deltaX < -metrics.swipeThreshold && canGoNext) {
      goNext()
      return
    }

    if (deltaX > metrics.swipeThreshold && canGoPrev) {
      goPrev()
    }
  }

  if (!layout.leftRound) {
    return null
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
          dragStartX.current = null
        }}
        onPointerLeave={() => {
          dragStartX.current = null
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
            <div className="text-xs font-medium text-neutral-500">{match.roundTitle}</div>
            <div className="mt-1 text-sm font-semibold">{match.title}</div>
            <div className="mt-1 h-2 w-20 rounded-full bg-neutral-100" />
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test and verify it passes**

Run: `pnpm test --run src/playoff/__tests__/PlayoffBracket.test.tsx`
Expected: 1 test passing.

- [ ] **Step 5: Commit**

```bash
git add src/playoff/PlayoffBracket.tsx src/playoff/__tests__/PlayoffBracket.test.tsx
git commit -m "feat: extract PlayoffBracket component with smoke test; fix onPointerLeave bug"
```

---

### Task 7: Move Playoff.tsx, create index.ts, update App.tsx, delete old files

**Files:**
- Create: `src/playoff/Playoff.tsx`
- Create: `src/playoff/index.ts`
- Modify: `src/App.tsx`
- Delete: `src/Playoff.tsx`
- Delete: `src/PlayoffBracket.tsx`

- [ ] **Step 1: Create `src/playoff/Playoff.tsx`**

```tsx
import { useState } from 'react'
import { PlayoffBracket } from './PlayoffBracket'
import type { PlayoffRound } from './types'

function createRound(roundIndex: number, title: string, count: number): PlayoffRound {
  return {
    id: `round-${roundIndex}`,
    title,
    matches: Array.from({ length: count }, (_, matchIndex) => ({
      id: `r${roundIndex}-m${matchIndex}`,
      roundIndex,
      matchIndex,
      title: `Match ${matchIndex + 1}`,
    })),
  }
}

const demoRounds: PlayoffRound[] = [
  createRound(0, '1/16 final', 16),
  createRound(1, '1/8 final', 8),
  createRound(2, 'Quarter-final', 4),
  createRound(3, 'Semi-final', 2),
  {
    ...createRound(4, 'Final', 1),
    extraMatches: [
      {
        id: 'r4-third-place',
        roundIndex: 4,
        matchIndex: 1,
        title: 'Third place match',
      },
    ],
  },
]

export function Playoff() {
  const [activeRoundIndex, setActiveRoundIndex] = useState(0)
  const maxActiveRoundIndex = Math.max(0, demoRounds.length - 2)
  const canGoPrev = activeRoundIndex > 0
  const canGoNext = activeRoundIndex < maxActiveRoundIndex

  const goPrev = () => {
    setActiveRoundIndex((index) => Math.max(0, index - 1))
  }

  const goNext = () => {
    setActiveRoundIndex((index) => Math.min(maxActiveRoundIndex, index + 1))
  }

  const leftRound = demoRounds[activeRoundIndex]
  const rightRound = demoRounds[activeRoundIndex + 1]

  return (
    <div className="min-h-screen bg-neutral-100 p-4 text-neutral-950">
      <div className="mx-auto max-w-[620px]">
        <div className="mb-4">
          <h1 className="text-xl font-semibold underline">Playoff bracket mobile demo</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Swipe horizontally or use buttons. The right column becomes the left one, and its
            vertical gaps collapse into the base layout.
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
  )
}
```

- [ ] **Step 2: Create `src/playoff/index.ts`**

```ts
export { PlayoffBracket } from './PlayoffBracket'
export type { PlayoffMatch, PlayoffRound } from './types'
```

- [ ] **Step 3: Update `src/App.tsx`**

```tsx
import { Playoff } from './playoff/Playoff'

function App() {
  return (
    <main className="min-h-dvh bg-zinc-950 px-6 py-10 text-zinc-100">
      <Playoff />
    </main>
  )
}

export default App
```

- [ ] **Step 4: Delete old source files**

```bash
rm src/Playoff.tsx src/PlayoffBracket.tsx
```

- [ ] **Step 5: Run all tests and verify they pass**

Run: `pnpm test --run`
Expected: 18 tests passing, no errors. (5 metrics + 7 segments + 5 layout + 1 smoke)

- [ ] **Step 6: Run TypeScript check**

Run: `pnpm typecheck`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add src/playoff/Playoff.tsx src/playoff/index.ts src/App.tsx
git rm src/Playoff.tsx src/PlayoffBracket.tsx
git commit -m "feat: complete playoff refactor - move Playoff.tsx, add index.ts barrel, update App.tsx"
```
