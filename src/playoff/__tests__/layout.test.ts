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
