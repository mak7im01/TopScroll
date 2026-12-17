import { defineAddon } from '@pulsesync/addon-sdk'

import addonConfig from '../addon.config.mjs'

// ── Константы ──────────────────────────────────────────────────────────────────

const ZONE_ID = 'topscroll-zone'
const STYLE_ID = 'topscroll-style'

const ZONE_CSS = `
#topscroll-zone {
    position: fixed;
    top: 0;
    left: 0;
    width: 4px;
    height: 100%;
    z-index: 999999;
    cursor: pointer;
    background: transparent;
}
`

// ── Вспомогательные функции ────────────────────────────────────────────────────

function setStyle(id: string, css: string): void {
    let el = document.getElementById(id) as HTMLStyleElement | null
    if (!el) {
        el = document.createElement('style')
        el.id = id
        document.head.appendChild(el)
    }
    el.textContent = css
}

function removeStyle(id: string): void {
    document.getElementById(id)?.remove()
}

function getScrollableElement(): Element | Window {
    let best: Element | null = null
    let bestRange = 0

    for (const el of document.querySelectorAll('*')) {
        const overflowY = getComputedStyle(el).overflowY
        if (overflowY !== 'auto' && overflowY !== 'scroll') continue

        const range = el.scrollHeight - el.clientHeight
        if (range > bestRange) {
            bestRange = range
            best = el
        }
    }

    return best ?? window
}

function doScrollTo(target: Element | Window, position: number): void {
    target.scrollTo({ top: position, behavior: 'smooth' })
}

// ── Основной аддон ─────────────────────────────────────────────────────────────

export default defineAddon({
    id: addonConfig.id,
    name: addonConfig.name,

    start() {
        let lastScrollY = 0

        // ── Стили ─────────────────────────────────────────────────────────────
        setStyle(STYLE_ID, ZONE_CSS)

        // ── Зона клика ────────────────────────────────────────────────────────
        const zone = document.createElement('div')
        zone.id = ZONE_ID

        // Левый клик — наверх; если уже наверху — вернуться назад
        zone.addEventListener('click', () => {
            const scrollable = getScrollableElement()
            const current = scrollable === window
                ? window.scrollY
                : (scrollable as Element).scrollTop

            if (current > 0) {
                lastScrollY = current
                doScrollTo(scrollable, 0)
            } else {
                doScrollTo(scrollable, lastScrollY)
            }
        })

        // Правый клик — вниз
        zone.addEventListener('contextmenu', (e) => {
            e.preventDefault()
            const scrollable = getScrollableElement()
            const maxScroll = scrollable === window
                ? document.body.scrollHeight - window.innerHeight
                : (scrollable as Element).scrollHeight - (scrollable as Element).clientHeight
            doScrollTo(scrollable, maxScroll)
        })

        document.body.appendChild(zone)

        // ── Деструктор ────────────────────────────────────────────────────────
        return () => {
            document.getElementById(ZONE_ID)?.remove()
            removeStyle(STYLE_ID)
        }
    },
})
