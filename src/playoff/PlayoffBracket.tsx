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
