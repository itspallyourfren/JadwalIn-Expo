import { describe, it, expect } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { ACADEMIC_GUIDE_DATA } from '../data/locales/tutorialGuideData'
import type { LocaleId } from '../data/locales/types'
import { TutorialModal, parseRestStatBadges } from './TutorialModal'
import { UI_ID } from '../data/locales/ui_id'
import { UI_EN } from '../data/locales/ui_en'
import { UI_EN_SLANG } from '../data/locales/ui_en_slang'
import { UI_ZH } from '../data/locales/ui_zh'
import { UI_JA } from '../data/locales/ui_ja'
import { UI_ES_MX } from '../data/locales/ui_es_mx'

const ALL_LOCALES: LocaleId[] = ['id', 'en', 'en-slang', 'zh', 'ja', 'es-MX']
const FORBIDDEN_ID_PATTERN = /\b(TEK|FAL|END|IST|ACH|EVT|ACT)_\d+|\b(CHR|TSK)-\d+/

describe('Guidebook (TutorialModal & Data)', () => {
  it('provides complete 8-chapter guidebook data for all 6 locales', () => {
    for (const loc of ALL_LOCALES) {
      const g = ACADEMIC_GUIDE_DATA[loc]
      expect(g, `Missing guidebook for ${loc}`).toBeDefined()
      expect(g.chapters).toHaveLength(8)
      expect(g.basics.cards.length).toBeGreaterThanOrEqual(3)
      expect(g.vitals.vitalCards).toHaveLength(3)
      expect(g.lectures.gradeRows).toHaveLength(11)
      expect(g.tasks.scaleCards).toHaveLength(4)
      expect(g.tasks.optionalCards).toHaveLength(3)
      expect(g.rest.items).toHaveLength(20)
      expect(g.cards.fallacyCards).toHaveLength(5)
      expect(g.characters.items).toHaveLength(18)
      expect(g.characters.items.filter((c) => c.category === 'regular')).toHaveLength(9)
      expect(g.characters.items.filter((c) => c.category === 'expert')).toHaveLength(9)
      expect(g.endings.items).toHaveLength(10)
    }
  })

  it('contains zero internal system codes in any locale guidebook text (Hukum #13)', () => {
    for (const loc of ALL_LOCALES) {
      const serialized = JSON.stringify(ACADEMIC_GUIDE_DATA[loc])
      const match = serialized.match(FORBIDDEN_ID_PATTERN)
      expect(match, `Forbidden internal code found in ${loc}: ${match?.[0]}`).toBeNull()
    }
  })

  it('uses direct Buku Panduan / Guidebook naming without parentheticals in UI dictionaries', () => {
    expect(UI_ID.tutorialChoice.textTitle).toBe('BUKU PANDUAN')
    expect(UI_ID.tutorialChoice.textBtn).toBe('Buka Buku Panduan')
    expect(UI_EN.tutorialChoice.textTitle).toBe('GUIDEBOOK')
    expect(UI_EN.tutorialChoice.textBtn).toBe('Open Guidebook')
    expect(UI_EN_SLANG.tutorialChoice.textTitle).toBe('GUIDEBOOK')
    expect(UI_EN_SLANG.tutorialChoice.textBtn).toBe('Open Guidebook')
    expect(UI_ZH.tutorialChoice.textTitle).toBe('游戏指南')
    expect(UI_ZH.tutorialChoice.textBtn).toBe('打开游戏指南')
    expect(UI_JA.tutorialChoice.textTitle).toBe('ガイドブック')
    expect(UI_JA.tutorialChoice.textBtn).toBe('ガイドブックを開く')
    expect(UI_ES_MX.tutorialChoice.textTitle).toBe('GUÍA')
    expect(UI_ES_MX.tutorialChoice.textBtn).toBe('Abrir Guía')
  })

  it('renders TutorialModal cleanly via SSR when open and closed', () => {
    const closedHtml = renderToString(<TutorialModal isOpen={false} onClose={() => {}} />)
    expect(closedHtml).toBe('')

    const openHtml = renderToString(<TutorialModal isOpen={true} onClose={() => {}} />)
    expect(openHtml).toContain('BUKU PANDUAN')
    expect(openHtml).toContain('data-testid="toggle-guidebook-sidebar"')
    expect(openHtml).toContain('02')
    expect(openHtml).not.toContain('>Tutup Buku Panduan<')
  })

  it('parses all rest item stats into readable localized badges across all 6 locales and has zero raw symbols in prose', () => {
    for (const loc of ALL_LOCALES) {
      const restEffectsAndProse = JSON.stringify({
        ...ACADEMIC_GUIDE_DATA[loc],
        rest: {
          ...ACADEMIC_GUIDE_DATA[loc].rest,
          items: ACADEMIC_GUIDE_DATA[loc].rest.items.map(({ stats: _s, ...rest }) => rest),
        },
      })
      expect(restEffectsAndProse, `Raw symbol found in ${loc} prose`).not.toMatch(/[⚡★⚠]/)

      for (const item of ACADEMIC_GUIDE_DATA[loc].rest.items) {
        const badges = parseRestStatBadges(item.stats, loc)
        expect(badges.length, `No badges parsed for ${loc} -> ${item.name}`).toBeGreaterThan(0)
        for (const b of badges) {
          expect(b.label).not.toMatch(/[⚡★⚠]/)
          expect(b.label.length).toBeGreaterThan(0)
        }
      }
    }
  })
})
