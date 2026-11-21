import { ArrowRight, MapPin, Search, Sparkles } from 'lucide-react'
import type { FormEvent } from 'react'
import type { NavKey } from '../types'

const titles: Record<NavKey, { heading: string; subheading: string }> = {
  overview: { heading: 'Good morning', subheading: 'A clearer picture of the air around you.' },
  assistant: {
    heading: 'Ask BreatheWise',
    subheading: 'Thoughtful guidance for the air you breathe.',
  },
  routine: {
    heading: 'Your daily routine',
    subheading: 'Make a plan that fits your day and the air outside.',
  },
  indoor: {
    heading: 'Breathe easier at home',
    subheading: 'Simple room-by-room ways to improve indoor air.',
  },
  sustainable: {
    heading: 'Live a little lighter',
    subheading: 'Everyday choices that are kinder to shared air.',
  },
  family: {
    heading: 'A little more peace of mind',
    subheading: 'General guidance for the people you care about.',
  },
  insights: {
    heading: 'Understand your air',
    subheading: 'Explore pollutant levels and the latest available trends.',
  },
}

export function Topbar({
  page,
  city,
  searchError,
  onSearch,
  onLocate,
  locating,
  onNavigate,
}: {
  page: NavKey
  city: string
  searchError: string
  onSearch: (city: string) => void
  onLocate: () => void
  locating: boolean
  onNavigate: (key: NavKey) => void
}) {
  const title = titles[page] ?? titles.overview
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = String(form.get('city') ?? '').trim()
    if (value) onSearch(value)
  }
  return (
    <header className="topbar">
      <div className="page-intro">
        <div className="eyebrow">
          <span className="live-pip" /> YOUR DAILY AIR COMPANION
        </div>
        <h1>{title.heading}</h1>
        <p>{title.subheading}</p>
      </div>
      <div className="topbar-tools">
        <form className="search-form" role="search" onSubmit={submit}>
          <Search size={17} aria-hidden="true" />
          <label className="sr-only" htmlFor="city-search">
            Search city
          </label>
          <input
            id="city-search"
            name="city"
            placeholder={city || 'Search city...'}
            defaultValue=""
            autoComplete="address-level2"
            aria-invalid={Boolean(searchError)}
            aria-describedby={searchError ? 'city-search-error' : undefined}
          />
          <button type="submit" aria-label="Search for city">
            <ArrowRight size={16} />
          </button>
        </form>
        <button
          className="icon-button location-button"
          onClick={onLocate}
          disabled={locating}
          aria-label={locating ? 'Getting your location' : 'Use my current location'}
          aria-busy={locating}
          title="Use my current location"
        >
          <MapPin size={18} aria-hidden="true" />
          {locating ? (
            <span role="status">Finding your location…</span>
          ) : (
            <span className="location-label">My location</span>
          )}
        </button>
        <div className="topbar-divider" />
        <button
          className="assistant-shortcut"
          onClick={() => onNavigate('assistant')}
          aria-label="Open AI assistant"
        >
          <Sparkles size={16} /> <span>Ask AI</span>
        </button>
      </div>
    </header>
  )
}
