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
