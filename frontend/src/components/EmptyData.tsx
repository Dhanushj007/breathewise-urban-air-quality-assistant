import { ChevronRight, Wind } from 'lucide-react'

export function EmptyData({ retry }: { retry: () => void }) {
  return (
    <div className="panel no-data-card">
      <div className="empty-orbit">
        <Wind size={29} />
      </div>
      <span className="eyebrow">A CLEARER VIEW STARTS HERE</span>
      <h2>Where should we check the air?</h2>
      <p>
        Search for a city to see the latest available model estimates, pollution trends, and
        suggestions tailored to local conditions.
      </p>
      <button className="text-action" onClick={retry}>
        Try New Delhi <ChevronRight size={15} />
      </button>
    </div>
  )
}
