import { useState, useEffect, useRef, useCallback } from 'react'

export type PomodoroPhase = 'idle' | 'work' | 'break'

export interface PomodoroState {
  phase: PomodoroPhase
  secondsLeft: number
  running: boolean
  subtype: string
  pomodorosCompleted: number
}

const WORK_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

export function usePomodoro(onComplete: (subtype: string, minutes: number) => void) {
  const [phase, setPhase] = useState<PomodoroPhase>('idle')
  const [secondsLeft, setSecondsLeft] = useState(WORK_SECONDS)
  const [running, setRunning] = useState(false)
  const [subtype, setSubtype] = useState('maestria')
  const [pomodorosCompleted, setPomodorosCompleted] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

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
            onCompleteRef.current(subtype, 25)
            setPomodorosCompleted((p) => p + 1)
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
  }, [running, phase, subtype, clearTimer])

  const start = useCallback(() => {
    if (phase === 'idle') {
      setPhase('work')
      setSecondsLeft(WORK_SECONDS)
    }
    setRunning(true)
  }, [phase])

  const pause = useCallback(() => {
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    setRunning(false)
    setPhase('idle')
    setSecondsLeft(WORK_SECONDS)
    clearTimer()
  }, [clearTimer])

  const state: PomodoroState = {
    phase,
    secondsLeft,
    running,
    subtype,
    pomodorosCompleted,
  }

  return { state, start, pause, reset, setSubtype }
}
