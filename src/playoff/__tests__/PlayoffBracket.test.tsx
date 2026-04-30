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
