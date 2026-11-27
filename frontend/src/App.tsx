import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { CircleAlert, Wind } from 'lucide-react'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { Overview } from './components/Overview'
import { AssistantPanel } from './components/AssistantPanel'
import { useAirQuality } from './hooks/useAirQuality'
import type { NavKey } from './types'
import { loadPreferences, savePreferences } from './utils/preferences'

const RoutinePage = lazy(() =>
  import('./pages/RoutinePage').then(({ RoutinePage: Component }) => ({ default: Component })),
)
const IndoorPage = lazy(() =>
  import('./pages/IndoorPage').then(({ IndoorPage: Component }) => ({ default: Component })),
)
const SustainablePage = lazy(() =>
  import('./pages/SustainablePage').then(({ SustainablePage: Component }) => ({
    default: Component,
  })),
)
const FamilyPage = lazy(() =>
  import('./pages/FamilyPage').then(({ FamilyPage: Component }) => ({ default: Component })),
)
const InsightsPage = lazy(() =>
  import('./pages/InsightsPage').then(({ InsightsPage: Component }) => ({ default: Component })),
)

function describeGeolocationError(geoError: GeolocationPositionError): string {
  if (geoError.code === geoError.PERMISSION_DENIED) {
    return 'Location permission was not granted. You can search for a city instead.'
  }
  if (geoError.code === geoError.TIMEOUT) {
    return 'Location lookup timed out. Please try again or search for a city.'
  }
  return 'Your location could not be determined. Please search for a city.'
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
  const [preferences, setPreferences] = useState(loadPreferences)
  const { data: air, loading, error } = useAirQuality(city, coordinates, refreshKey)
  const toggleMenu = useCallback(() => setMenuOpen((open) => !open), [])
  const clearAssistantPrompt = useCallback(() => setAssistantPrompt(''), [])

  useEffect(() => {
    savePreferences(preferences)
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

  const useLocation = useCallback(() => {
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
        setLocationError(describeGeolocationError(geoError))
        setLocating(false)
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    )
  }, [])

  const retry = useCallback(() => {
    if (!city && !coordinates) {
      setCity('New Delhi')
      return
    }
    setRefreshKey((key) => key + 1)
  }, [city, coordinates])

  const navigate = useCallback((key: NavKey) => {
    setActive(key)
    setMenuOpen(false)
  }, [])

  const openAssistantWithPrompt = useCallback((prompt: string) => {
    setAssistantPrompt(prompt)
    setActive('assistant')
    setMenuOpen(false)
  }, [])

  const titleLocation = coordinates ? (air?.city ?? 'Your location') : city

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Sidebar active={active} onNavigate={navigate} open={menuOpen} onToggle={toggleMenu} />
      <main className="main-content" id="main-content" tabIndex={-1}>
        <Topbar
          page={active}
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
