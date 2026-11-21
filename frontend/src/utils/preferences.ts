import type { Preferences } from '../types'

const preferenceStorageKey = 'breathewise-preferences'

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

export const defaultPreferences: Preferences = {
  schedule: '9:00 AM – 5:00 PM',
  activity: 'moderate',
  transport: 'transit',
  lifestyle: 'family',
}

function readChoice<T extends string>(value: unknown, valid: ReadonlySet<T>, fallback: T): T {
  return typeof value === 'string' && valid.has(value as T) ? (value as T) : fallback
}

export function loadPreferences(storage: Pick<Storage, 'getItem'> = localStorage): Preferences {
  try {
    const stored: unknown = JSON.parse(storage.getItem(preferenceStorageKey) ?? 'null')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return defaultPreferences

    const saved = stored as Record<string, unknown>
    return {
      schedule:
        typeof saved.schedule === 'string' && saved.schedule.length <= 120
          ? saved.schedule
          : defaultPreferences.schedule,
      activity: readChoice(saved.activity, validActivities, defaultPreferences.activity),
      transport: readChoice(saved.transport, validTransports, defaultPreferences.transport),
      lifestyle: readChoice(saved.lifestyle, validLifestyles, defaultPreferences.lifestyle),
    }
  } catch {
    return defaultPreferences
  }
}

export function savePreferences(
  preferences: Preferences,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  try {
    storage.setItem(preferenceStorageKey, JSON.stringify(preferences))
  } catch {
    // Storage is optional; keep the current session usable when it is unavailable.
  }
}
