import type { PomodoroPhase } from '../hooks/usePomodoro'

interface PomodoroTimerProps {
  phase: PomodoroPhase
  secondsLeft: number
  running: boolean
  onStart: () => void
  onPause: () => void
  onReset: () => void
}

const WORK_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

export default function PomodoroTimer({
  phase,
  secondsLeft,
  running,
  onStart,
  onPause,
  onReset,
}: PomodoroTimerProps) {
  const totalSeconds = phase === 'break' ? BREAK_SECONDS : WORK_SECONDS
  const progress = 1 - secondsLeft / totalSeconds

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  // SVG ring
  const size = 160
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius

  const phaseLabel =
    phase === 'work' ? 'FOCUS' : phase === 'break' ? 'BREAK' : 'READY'

  const ringColor =
    phase === 'work' ? '#ff6b2b' : phase === 'break' ? '#4ade80' : '#333'

  return (
    <div style={{ textAlign: 'center' }}>
      <div className="pomodoro-ring">
        <svg width={size} height={size}>
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#222"
            strokeWidth={stroke}
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.3s ease',
              filter: running && phase === 'work' ? `drop-shadow(0 0 6px ${ringColor})` : 'none',
            }}
          />
        </svg>
        <div className="pomodoro-time">
          <span className="time" style={{ color: running ? '#fff' : '#888' }}>
            {display}
          </span>
          <span
            className="label"
            style={{
              color: phase === 'work' ? '#ff8c42' : phase === 'break' ? '#4ade80' : '#555',
            }}
          >
            {phaseLabel}
          </span>
        </div>
      </div>

      <div className="pomodoro-controls">
        {!running ? (
          <button className="btn-fire" onClick={onStart} type="button" style={{ padding: '8px 24px' }}>
            {phase === 'idle' ? 'Start' : 'Resume'}
          </button>
        ) : (
          <button className="btn-ghost" onClick={onPause} type="button" style={{ padding: '8px 24px' }}>
            Pause
          </button>
        )}
        {phase !== 'idle' && (
          <button className="btn-ghost" onClick={onReset} type="button" style={{ padding: '8px 24px' }}>
            Reset
          </button>
        )}
      </div>
    </div>
  )
}
