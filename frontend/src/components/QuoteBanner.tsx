import { useState } from 'react'
import { getQuoteOfTheDay, getRandomQuote } from '../quotes'

export default function QuoteBanner() {
  const [quote, setQuote] = useState(getQuoteOfTheDay())

  const handleRefresh = () => {
    setQuote(getRandomQuote())
  }

  return (
    <div className="quote-banner">
      <div className="quote-card">
        <div style={{ flex: 1 }}>
          <div className="quote-text">"{quote.text}"</div>
          <div className="quote-author">— {quote.author}</div>
        </div>
        <button
          className="quote-refresh"
          onClick={handleRefresh}
          title="New quote"
          type="button"
        >
          &#x1f504;
        </button>
      </div>
    </div>
  )
}
