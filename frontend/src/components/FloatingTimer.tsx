import type { PomodoroState } from '../hooks/usePomodoro'

interface FloatingTimerProps {
  state: PomodoroState
  onClick: () => void
}

export default function FloatingTimer({ state, onClick }: FloatingTimerProps) {
  if (state.phase === 'idle') return null

  const minutes = Math.floor(state.secondsLeft / 60)
  const seconds = state.secondsLeft % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  const phaseLabel = state.phase === 'work' ? 'FOCUS' : 'BREAK'
  const isBreak = state.phase === 'break'

  return (
    <div
      className={`floating-timer${state.running ? ' running' : ''}${isBreak ? ' on-break' : ''}`}
      onClick={onClick}
    >
      <span style={{ fontSize: '16px' }}>{'\u{1f345}'}</span>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span className="time">{display}</span>
        <span className="phase">{phaseLabel}</span>
      </div>
    </div>
  )
}
