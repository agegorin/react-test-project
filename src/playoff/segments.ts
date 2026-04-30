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
