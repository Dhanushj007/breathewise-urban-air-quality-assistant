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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readChoice<T extends string>(value: unknown, valid: ReadonlySet<T>, fallback: T): T {
  if (typeof value !== 'string') return fallback
  for (const option of valid) {
    if (option === value) return option
  }
  return fallback
}

export function isActivity(value: string): value is Preferences['activity'] {
  return readChoice(value, validActivities, 'moderate') === value
}

export function isTransport(value: string): value is Preferences['transport'] {
  return readChoice(value, validTransports, 'transit') === value
}

export function isLifestyle(value: string): value is Preferences['lifestyle'] {
  return readChoice(value, validLifestyles, 'family') === value
}

export function loadPreferences(storage: Pick<Storage, 'getItem'> = localStorage): Preferences {
  try {
    const stored: unknown = JSON.parse(storage.getItem(preferenceStorageKey) ?? 'null')
    if (!isRecord(stored)) return defaultPreferences

    return {
      schedule:
        typeof stored.schedule === 'string' && stored.schedule.length <= 120
          ? stored.schedule
          : defaultPreferences.schedule,
      activity: readChoice(stored.activity, validActivities, defaultPreferences.activity),
      transport: readChoice(stored.transport, validTransports, defaultPreferences.transport),
      lifestyle: readChoice(stored.lifestyle, validLifestyles, defaultPreferences.lifestyle),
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
