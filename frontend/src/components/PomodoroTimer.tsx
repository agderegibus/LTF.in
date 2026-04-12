import { useState, useEffect, useRef, useCallback } from 'react'

interface PomodoroTimerProps {
  onComplete: (minutes: number) => void
}

type Phase = 'idle' | 'work' | 'break'

const WORK_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

export default function PomodoroTimer({ onComplete }: PomodoroTimerProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [secondsLeft, setSecondsLeft] = useState(WORK_SECONDS)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const totalSeconds = phase === 'break' ? BREAK_SECONDS : WORK_SECONDS
  const progress = 1 - secondsLeft / totalSeconds

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!running) {
      clearTimer()
      return
    }

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (phase === 'work') {
            onComplete(25)
            setPhase('break')
            setRunning(true)
            return BREAK_SECONDS
          } else {
            // break ended
            setPhase('idle')
            setRunning(false)
            return WORK_SECONDS
          }
        }
        return prev - 1
      })
    }, 1000)

    return clearTimer
  }, [running, phase, onComplete, clearTimer])

  const handleStart = () => {
    if (phase === 'idle') {
      setPhase('work')
      setSecondsLeft(WORK_SECONDS)
    }
    setRunning(true)
  }

  const handlePause = () => {
    setRunning(false)
  }

  const handleReset = () => {
    setRunning(false)
    setPhase('idle')
    setSecondsLeft(WORK_SECONDS)
    clearTimer()
  }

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
          <button className="btn-fire" onClick={handleStart} type="button" style={{ padding: '8px 24px' }}>
            {phase === 'idle' ? 'Start' : 'Resume'}
          </button>
        ) : (
          <button className="btn-ghost" onClick={handlePause} type="button" style={{ padding: '8px 24px' }}>
            Pause
          </button>
        )}
        {phase !== 'idle' && (
          <button className="btn-ghost" onClick={handleReset} type="button" style={{ padding: '8px 24px' }}>
            Reset
          </button>
        )}
      </div>
    </div>
  )
}
