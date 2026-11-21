import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { CircleAlert, Wind } from 'lucide-react'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { Overview } from './components/Overview'
import { AssistantPanel } from './components/AssistantPanel'
import { useAirQuality } from './hooks/useAirQuality'
import type { NavKey, Preferences } from './types'
import { defaultPreferences } from './utils/preferences'

const RoutinePage = lazy(() =>
  import('./pages/Pages').then(({ RoutinePage: Component }) => ({ default: Component })),
)
const IndoorPage = lazy(() =>
  import('./pages/Pages').then(({ IndoorPage: Component }) => ({ default: Component })),
)
const SustainablePage = lazy(() =>
  import('./pages/Pages').then(({ SustainablePage: Component }) => ({ default: Component })),
)
const FamilyPage = lazy(() =>
  import('./pages/Pages').then(({ FamilyPage: Component }) => ({ default: Component })),
)
const InsightsPage = lazy(() =>
  import('./pages/Pages').then(({ InsightsPage: Component }) => ({ default: Component })),
)

const validActivities = new Set<Preferences['activity']>(['light', 'moderate', 'high'])
const validTransports = new Set<Preferences['transport']>([
  'transit',
  'car',
  'walk',
  'cycle',
  'remote',
])
const validLifestyles = new Set<Preferences['lifestyle']>([
  'family',
  'student',
  'outdoor_worker',
  'sensitive',
  'general',
])

function readPreferences(): Preferences {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('breathewise-preferences') ?? 'null')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return defaultPreferences
    const saved = stored as Record<string, unknown>
    return {
      schedule:
        typeof saved.schedule === 'string' && saved.schedule.length <= 120
          ? saved.schedule
          : defaultPreferences.schedule,
      activity: validActivities.has(saved.activity as Preferences['activity'])
        ? (saved.activity as Preferences['activity'])
        : defaultPreferences.activity,
      transport: validTransports.has(saved.transport as Preferences['transport'])
        ? (saved.transport as Preferences['transport'])
        : defaultPreferences.transport,
      lifestyle: validLifestyles.has(saved.lifestyle as Preferences['lifestyle'])
        ? (saved.lifestyle as Preferences['lifestyle'])
        : defaultPreferences.lifestyle,
    }
  } catch {
    return defaultPreferences
  }
}

export default function App() {
  const [active, setActive] = useState<NavKey>('overview')
  const [city, setCity] = useState('')
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(
    null,
  )
  const [refreshKey, setRefreshKey] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [assistantPrompt, setAssistantPrompt] = useState('')
  const [preferences, setPreferences] = useState<Preferences>(readPreferences)
  const { data: air, loading, error } = useAirQuality(city, coordinates, refreshKey)
  const toggleMenu = useCallback(() => setMenuOpen((open) => !open), [])
  const clearAssistantPrompt = useCallback(() => setAssistantPrompt(''), [])

  useEffect(() => {
    try {
      localStorage.setItem('breathewise-preferences', JSON.stringify(preferences))
    } catch {
      /* Storage is optional. */
    }
  }, [preferences])

  const searchCity = useCallback(
    (value: string) => {
      setLocationError('')
      setCoordinates(null)
      if (value.trim().toLocaleLowerCase() === city.trim().toLocaleLowerCase() && !coordinates)
        setRefreshKey((key) => key + 1)
      else setCity(value.trim())
    },
    [city, coordinates],
  )

  const useLocation = () => {
    setLocationError('')
    if (!navigator.geolocation) {
      setLocationError('This browser does not support location access. Search for a city instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        setCity('')
        setLocating(false)
      },
      (geoError) => {
        const reason =
          geoError.code === geoError.PERMISSION_DENIED
            ? 'Location permission was not granted. You can search for a city instead.'
            : geoError.code === geoError.TIMEOUT
              ? 'Location lookup timed out. Please try again or search for a city.'
              : 'Your location could not be determined. Please search for a city.'
        setLocationError(reason)
        setLocating(false)
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    )
  }

  const retry = () => {
    if (!city && !coordinates) {
      setCity('New Delhi')
      return
    }
    setRefreshKey((key) => key + 1)
  }
  const navigate = (key: NavKey) => {
    setActive(key)
    setMenuOpen(false)
  }
  const openAssistantWithPrompt = useCallback((prompt: string) => {
    setAssistantPrompt(prompt)
    setActive('assistant')
    setMenuOpen(false)
  }, [])
  const pageName = active === 'overview' ? 'overview' : active
  const titleLocation = coordinates ? (air?.city ?? 'Your location') : city

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Sidebar active={active} onNavigate={navigate} open={menuOpen} onToggle={toggleMenu} />
      <main className="main-content" id="main-content" tabIndex={-1}>
        <Topbar
          page={pageName}
          city={titleLocation}
          searchError={city ? (error ?? '') : ''}
          onSearch={searchCity}
          onLocate={useLocation}
          locating={locating}
          onNavigate={navigate}
        />
        {(locationError || (city && error)) && (
          <div
            id={locationError ? 'location-error' : 'city-search-error'}
            role="alert"
            className="global-error"
          >
            <CircleAlert size={17} aria-hidden="true" />
            <span>{locationError || error}</span>
            <button onClick={locationError ? useLocation : retry}>
              {locationError ? 'Try location again' : 'Try again'}
            </button>
          </div>
        )}
        {!city && !coordinates && active === 'overview' && !loading && (
          <div className="welcome-note">
            <div className="welcome-icon">
              <Wind size={17} />
            </div>
            <span>
              Start with a city search or choose <strong>My location</strong> to see the air-quality
              estimate for where you are.
            </span>
            <small>Location is only requested when you choose it.</small>
          </div>
        )}
        <div className="page-content" key={active}>
          {active === 'overview' && (
            <Overview air={air} loading={loading} onNavigate={navigate} onRetry={retry} />
          )}
          {active === 'assistant' && (
            <AssistantPanel
              air={air}
              city={city || 'your area'}
              preferences={preferences}
              initialPrompt={assistantPrompt}
              onInitialPromptConsumed={clearAssistantPrompt}
            />
          )}
          <Suspense
            fallback={
              <div className="panel page-loading" role="status" aria-live="polite">
                <span className="spin-mark">
                  <Wind size={22} />
                </span>
                <span>Preparing your air-quality guide…</span>
              </div>
            }
          >
            {active === 'routine' && (
              <RoutinePage
                city={(air?.city ?? city) || 'your area'}
                air={air}
                preferences={preferences}
                onPreferences={setPreferences}
                onAskAssistant={openAssistantWithPrompt}
              />
            )}
            {active === 'indoor' && <IndoorPage category={air?.category ?? 'Unavailable'} />}
            {active === 'sustainable' && <SustainablePage />}
            {active === 'family' && <FamilyPage category={air?.category ?? 'Unavailable'} />}
            {active === 'insights' && <InsightsPage air={air} />}
          </Suspense>
        </div>
        <footer className="app-footer">
          <div className="footer-brand">
            <span>
              <Wind size={14} />
            </span>{' '}
            BreatheWise
          </div>
          <p>Breathe Better. Live Smarter. Build a Cleaner Tomorrow.</p>
          <div>
            <span>Data estimates from</span>{' '}
            <a
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noreferrer"
            >
              Open-Meteo · CAMS
            </a>
          </div>
        </footer>
      </main>
    </div>
  )
}
