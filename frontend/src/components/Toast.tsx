import { createContext, useContext, useState, useCallback } from 'react'
import type { ReactNode } from 'react'

interface ToastItem {
  id: number
  message: string
  pts?: number
  exiting?: boolean
}

interface ToastContextValue {
  addToast: (message: string, pts?: number) => void
}

const ToastContext = createContext<ToastContextValue>({ addToast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const addToast = useCallback((message: string, pts?: number) => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message, pts }])
    // Start exit animation after 2.5s
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t))
    }, 2500)
    // Remove after 3s
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }, [])

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.exiting ? 'exiting' : ''}`}>
            <span>&#x2713; {t.message}</span>
            {t.pts !== undefined && <span className="pts">+{t.pts} pts</span>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
