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
