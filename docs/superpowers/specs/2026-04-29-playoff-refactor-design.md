# Playoff Feature Refactor & Test Setup

**Date:** 2026-04-29

## Goal

Move `Playoff.tsx` and `PlayoffBracket.tsx` into a dedicated `src/playoff/` folder, split `PlayoffBracket.tsx` into focused files, install Vitest, and add unit tests covering all pure logic plus a component smoke test. Apply the four bug fixes identified in code review during the same pass.

---

## Folder Structure

```
src/
  playoff/
    types.ts              # all TS types (public + internal)
    metrics.ts            # DEFAULT_OPTIONS, DEFAULT_CONTENT_WIDTH, resolveMetrics()
    segments.ts           # createHorizontalSegment, createVerticalSegment, createMergeSegments
    layout.ts             # create*Layout functions + calculateSlidingLayout
    PlayoffBracket.tsx    # React component only (no logic)
    Playoff.tsx           # demo container (moved, import paths updated)
    index.ts              # barrel: PlayoffBracket, PlayoffMatch, PlayoffRound
    __tests__/
      metrics.test.ts
      segments.test.ts
      layout.test.ts
      PlayoffBracket.test.tsx
```

`App.tsx` import updated: `./Playoff` → `./playoff/Playoff`.

---

## File Responsibilities

| File | Exports |
|---|---|
| `types.ts` | `PlayoffMatch`, `PlayoffRound`, `LayoutMatch`, `ConnectionSegment`, `LayoutRoundTitle`, `PlayoffBracketOptions`, `PlayoffBracketMetrics` |
| `metrics.ts` | `DEFAULT_OPTIONS`, `DEFAULT_CONTENT_WIDTH`, `resolveMetrics` |
| `segments.ts` | `createHorizontalSegment`, `createVerticalSegment`, `createMergeSegments` |
| `layout.ts` | `createCompactRoundLayout`, `createRoundLayoutFromSources`, `createRoundLayoutFromTargets`, `createExtraRoundLayout`, `calculateSlidingLayout` |
| `PlayoffBracket.tsx` | `PlayoffBracket` component |
| `Playoff.tsx` | `Playoff` demo component |
| `index.ts` | Re-exports `PlayoffBracket`, `PlayoffMatch`, `PlayoffRound` |

---

## Vitest Setup

Install as dev deps: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.

Extend `vite.config.ts`:

```ts
test: {
  environment: 'jsdom',
  setupFiles: ['./src/test-setup.ts'],
}
```

Add `src/test-setup.ts` importing `@testing-library/jest-dom`.

Add `"test": "vitest"` to `package.json` scripts.

---

## Test Coverage

### `metrics.test.ts`
- `resolveMetrics` falls back to `DEFAULT_CONTENT_WIDTH` when `containerWidth` is 0
- `resolveMetrics` computes correct `matchWidth` and `columnStride` for a known container width

### `segments.test.ts`
- `createHorizontalSegment` returns correct `x`, `y`, `width`, `height`
- `createVerticalSegment` returns correct `x`, `y`, `width`, `height`
- `createMergeSegments` returns 4 segments per target match (two horizontal from sources, one vertical join, one horizontal to target)

### `layout.test.ts`
- `calculateSlidingLayout` returns `contentHeight: 0` when rounds array is empty
- `calculateSlidingLayout` returns correct `contentHeight` for a minimal 2-round bracket
- Extra matches are appended after main round matches in the output
- `contentHeight` is derived from already-computed `matches` (no duplicate `createExtraRoundLayout` call)

### `PlayoffBracket.test.tsx`
- Component renders without throwing given minimal valid props (1 round, 1 match)

---

## Bug Fixes (applied during refactor)

1. **Duplicate `createExtraRoundLayout`** — `contentHeight` computed from `matches` already in scope; the separate `heightMatches` variable and its extra layout calls are removed.
2. **`Math.max` with empty array** — change `Math.max(...values) || 0` to `Math.max(0, ...values)` to make the empty-array default explicit.
3. **Missing `onPointerLeave`** — add `onPointerLeave={() => { dragStartX.current = null; }}` to the swipe container so stale drag state is cleared if the pointer leaves.
4. **Round title x for peek rounds** — change `roundIndex === activeRoundIndex + 2` condition to `roundIndex >= activeRoundIndex + 2` so all peek rounds are pushed off-screen, not just the first.
