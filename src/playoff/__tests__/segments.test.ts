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
