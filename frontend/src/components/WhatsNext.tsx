interface CatInfo {
  id: string
  nombre: string
  emoji: string
  peso: number
  score: number
}

interface WhatsNextProps {
  categories: CatInfo[]
  totalScore: number
  onCategoryClick: (catId: string) => void
}

export default function WhatsNext({ categories, totalScore, onCategoryClick }: WhatsNextProps) {
  // Find categories with 0 score, sorted by weight (most points first)
  const incomplete = categories
    .filter(c => c.score === 0)
    .sort((a, b) => b.peso - a.peso)

  // Find categories not yet at max
  const notMaxed = categories
    .filter(c => c.score < c.peso)
    .sort((a, b) => (b.peso - b.score) - (a.peso - a.score))

  if (totalScore === 100) {
    return (
      <div className="whats-next">
        <div className="whats-next-card" style={{ cursor: 'default' }}>
          <span className="emoji" style={{ animation: 'none' }}>&#x1f4aa;</span>
          <span>All locked in today! Score: <strong>100/100</strong></span>
        </div>
      </div>
    )
  }

  if (totalScore > 80 && notMaxed.length > 0) {
    const next = notMaxed[0]
    return (
      <div className="whats-next">
        <div
          className="whats-next-card"
          onClick={() => onCategoryClick(next.id)}
        >
          <span className="emoji">&#x1f525;</span>
          <span>Almost there! Just need <strong>{next.nombre}</strong> for a perfect day</span>
        </div>
      </div>
    )
  }

  if (incomplete.length > 0) {
    const next = incomplete[0]
    const potentialScore = totalScore + next.peso
    return (
      <div className="whats-next">
        <div
          className="whats-next-card"
          onClick={() => onCategoryClick(next.id)}
        >
          <span className="emoji">&#x1f525;</span>
          <span>Log <strong>{next.nombre}</strong> to reach {potentialScore}/100</span>
        </div>
      </div>
    )
  }

  if (notMaxed.length > 0) {
    const next = notMaxed[0]
    return (
      <div className="whats-next">
        <div
          className="whats-next-card"
          onClick={() => onCategoryClick(next.id)}
        >
          <span className="emoji">&#x1f525;</span>
          <span>Complete <strong>{next.nombre}</strong> to boost your score</span>
        </div>
      </div>
    )
  }

  return null
}
