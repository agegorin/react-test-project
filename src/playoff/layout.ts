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
