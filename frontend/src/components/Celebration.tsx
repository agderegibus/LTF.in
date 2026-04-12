import { useEffect, useState } from 'react'

interface CelebrationProps {
  trigger: boolean
}

interface Particle {
  id: number
  x: number
  delay: number
  duration: number
  size: number
  startX: number
}

export default function Celebration({ trigger }: CelebrationProps) {
  const [show, setShow] = useState(false)
  const [particles, setParticles] = useState<Particle[]>([])

  useEffect(() => {
    if (trigger) {
      const newParticles = Array.from({ length: 25 }, (_, i) => ({
        id: i,
        x: Math.random() * 200 - 100,
        delay: Math.random() * 0.5,
        duration: 1 + Math.random() * 1.5,
        size: 14 + Math.random() * 14,
        startX: 30 + Math.random() * 40, // % from left
      }))
      setParticles(newParticles)
      setShow(true)
      const timer = setTimeout(() => setShow(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [trigger])

  if (!show) return null

  return (
    <div className="celebration">
      {particles.map(p => (
        <div
          key={p.id}
          className="celebration-particle"
          style={{
            left: `${p.startX}%`,
            top: '50%',
            fontSize: `${p.size}px`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            transform: `translateX(${p.x}px)`,
          }}
        >
          &#x1f525;
        </div>
      ))}
    </div>
  )
}
