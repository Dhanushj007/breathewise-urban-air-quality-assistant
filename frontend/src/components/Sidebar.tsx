import { useEffect, useRef } from 'react'
import {
  Activity,
  Bot,
  ChevronDown,
  CircleHelp,
  CloudSun,
  Leaf,
  Menu,
  ShieldCheck,
  Sparkles,
  Sprout,
  Wind,
  X,
} from 'lucide-react'
import type { NavKey } from '../types'

const navItems: { key: NavKey; label: string; icon: typeof Activity }[] = [
  { key: 'overview', label: 'Overview', icon: CloudSun },
  { key: 'assistant', label: 'AI assistant', icon: Bot },
  { key: 'routine', label: 'Daily routine', icon: Activity },
  { key: 'indoor', label: 'Indoor air', icon: Wind },
  { key: 'sustainable', label: 'Sustainable living', icon: Sprout },
  { key: 'family', label: 'Family safety', icon: ShieldCheck },
  { key: 'insights', label: 'Pollution insights', icon: Leaf },
]

export function Sidebar({
  active,
  onNavigate,
  open,
  onToggle,
}: {
  active: NavKey
  onNavigate: (key: NavKey) => void
  open: boolean
  onToggle: () => void
}) {
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstItemRef = useRef<HTMLButtonElement>(null)
  const asideRef = useRef<HTMLElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (open) {
      firstItemRef.current?.focus()
      wasOpen.current = true
    } else if (wasOpen.current) {
      toggleRef.current?.focus()
      wasOpen.current = false
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleOpenNavigationKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onToggle()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = asideRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', handleOpenNavigationKeys)
    return () => window.removeEventListener('keydown', handleOpenNavigationKeys)
  }, [open, onToggle])

  return (
    <>
      <button
        ref={toggleRef}
        className="mobile-menu"
        aria-controls="primary-navigation"
        aria-expanded={open}
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        onClick={onToggle}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          className="nav-scrim"
          onClick={onToggle}
        />
      )}
      <aside
        ref={asideRef}
        className={`sidebar ${open ? 'sidebar-open' : ''}`}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? 'true' : undefined}
        aria-label="Main navigation"
      >
        <div className="brand">
          <div className="brand-mark">
            <Wind size={21} strokeWidth={2.2} />
          </div>
          <span>
            Breathe<span className="brand-light">Wise</span>
          </span>
        </div>
        <div className="workspace-switch">
          <div className="workspace-icon">
            <Sprout size={16} />
          </div>
          <div>
            <strong>Home workspace</strong>
            <small>Personal dashboard</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav id="primary-navigation" className="nav-list" aria-label="Primary">
          {navItems.map(({ key, label, icon: Icon }, index) => (
            <button
              ref={index === 0 ? firstItemRef : undefined}
              key={key}
              className={`nav-item ${active === key ? 'active' : ''}`}
              onClick={() => onNavigate(key)}
              aria-current={active === key ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {key === 'assistant' && <span className="nav-new">AI</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon">
            <Sparkles size={16} />
          </div>
          <strong>Small choices add up</strong>
          <p>A shared ride or a smoke-free room can make today a little easier.</p>
          <button onClick={() => onNavigate('sustainable')}>
            Explore greener habits <span aria-hidden="true">→</span>
          </button>
        </div>
        <button className="help-link" onClick={() => onNavigate('family')}>
          <CircleHelp size={17} /> Safety guidance
        </button>
        <div className="profile-row">
          <div className="avatar">BW</div>
          <div>
            <strong>Your household</strong>
            <small>Community member</small>
          </div>
          <ChevronDown size={15} />
        </div>
      </aside>
    </>
  )
}
