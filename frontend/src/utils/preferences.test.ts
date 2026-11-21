import { describe, expect, it, vi } from 'vitest'
import type { Preferences } from '../types'
import { defaultPreferences, loadPreferences, savePreferences } from './preferences'

describe('preference persistence', () => {
  it('returns defaults for missing, malformed, or non-object storage data', () => {
    expect(loadPreferences({ getItem: () => null })).toEqual(defaultPreferences)
    expect(loadPreferences({ getItem: () => '{invalid json' })).toEqual(defaultPreferences)
    expect(loadPreferences({ getItem: () => '[]' })).toEqual(defaultPreferences)
  })

  it('keeps valid fields and replaces unsupported or oversized values', () => {
    const saved = JSON.stringify({
      schedule: '8 AM to 4 PM',
      activity: 'unexpected',
      transport: 'cycle',
      lifestyle: 'family',
    })

    expect(loadPreferences({ getItem: () => saved })).toEqual({
      schedule: '8 AM to 4 PM',
      activity: defaultPreferences.activity,
      transport: 'cycle',
      lifestyle: 'family',
    })

    const oversized = JSON.stringify({ schedule: 'x'.repeat(121) })
    expect(loadPreferences({ getItem: () => oversized }).schedule).toBe(defaultPreferences.schedule)
  })

  it('treats browser storage failures as optional', () => {
    const preferences: Preferences = { ...defaultPreferences, activity: 'light' }
    const setItem = vi.fn()

    expect(() =>
      loadPreferences({
        getItem: () => {
          throw new Error('storage blocked')
        },
      }),
    ).not.toThrow()
    expect(() => savePreferences(preferences, { setItem })).not.toThrow()
    expect(setItem).toHaveBeenCalledWith('breathewise-preferences', JSON.stringify(preferences))
    expect(() =>
      savePreferences(preferences, {
        setItem: () => {
          throw new Error('storage blocked')
        },
      }),
    ).not.toThrow()
  })
})
