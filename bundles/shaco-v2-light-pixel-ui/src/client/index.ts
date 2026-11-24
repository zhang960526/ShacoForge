import { createElement, useSyncExternalStore } from 'react'
import { configKey } from '../identity.ts'
import { FactoryFrame } from './FactoryFrame.ts'

declare const SHACO_MARK_URL: string
declare const SHACO_PIXEL_CSS: string

const preferenceKey = '@shaco-forge/shaco-v2-light-pixel-ui/enabled'
const marker = 'data-shaco-light-pixel'
const brandSlot = 'sidebar.brand.name'
const markSlot = 'sidebar.brand.mark'
const heroMarkSlot = 'conversation.hero.brand.mark'
const heroFrameSlot = 'conversation.hero.frame'
const settingsSlot = 'settings.general.item'

interface ClientContext {
  slots: {
    inject(name: typeof brandSlot | typeof markSlot | typeof heroMarkSlot | typeof heroFrameSlot | typeof settingsSlot, setup: () => () => void): () => void
    register(options: { name: typeof settingsSlot; id: string; order: number; locale: 'settings.theme' },
      component: (props: { t: (key: 'appearance.theme') => string }) => ReturnType<typeof createElement>): () => void
    register(options: { name: typeof heroFrameSlot; id: string; priority: number }, component: typeof FactoryFrame): () => void
    register(options: { name: typeof brandSlot; priority: number } | { name: typeof settingsSlot; id: string; order: number },
      component: () => ReturnType<typeof createElement> | null): () => void
    register(options: { name: typeof markSlot | typeof heroMarkSlot; priority: number },
      component: (props: { size: number; className?: string }) => ReturnType<typeof createElement>): () => void
  }
  theme: { getTheme(): { active: { id: string } }; setTheme(id: 'light'): void }
  on(event: 'theme/change', listener: () => void): () => void
  effect(setup: () => () => void, label: string): void
}

export const inject = ['slots', 'theme']

export function apply(ctx: ClientContext): void {
  const boot = (globalThis as Record<string, unknown>)[configKey]
  if (typeof boot !== 'object' || boot === null || !('brandName' in boot) || typeof boot.brandName !== 'string') return
  const brandName = boot.brandName
  const defaultEnabled = 'defaultEnabled' in boot && boot.defaultEnabled === true
  const changes = new EventTarget()
  const enabled = () => (localStorage.getItem(preferenceKey) ?? String(defaultEnabled)) === 'true'
  const subscribe = (update: () => void) => {
    changes.addEventListener('change', update)
    return () => changes.removeEventListener('change', update)
  }

  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.shacoPixelStyle = ''
    style.textContent = SHACO_PIXEL_CSS
    document.head.append(style)
    let brandDisposers: (() => void)[] = []
    const releaseBrand = () => {
      for (const dispose of brandDisposers) dispose()
      brandDisposers = []
    }
    const sync = () => {
      const active = enabled() && ctx.theme.getTheme().active.id === 'light'
      document.body.toggleAttribute(marker, active)
      document.body.toggleAttribute('data-shaco-settings', enabled())
      if (!active && !defaultEnabled) releaseBrand()
      else if (brandDisposers.length === 0) {
        brandDisposers = [
          ctx.slots.inject(brandSlot, () => ctx.slots.register({ name: brandSlot, priority: -2 }, () =>
            createElement('span', { className: 'shaco-brand-name shaco-pixel-brand-name' }, brandName))),
          ctx.slots.inject(markSlot, () => ctx.slots.register({ name: markSlot, priority: -2 }, ({ size }) =>
            createElement('img', { src: SHACO_MARK_URL, alt: '', width: size, height: size, draggable: false }))),
          ctx.slots.inject(heroMarkSlot, () => ctx.slots.register({ name: heroMarkSlot, priority: -2 }, ({ size, className }) =>
            createElement('img', { src: SHACO_MARK_URL, alt: brandName, width: size, height: size,
              className: ['shaco-conversation-mark', className].filter(Boolean).join(' '), draggable: false }))),
        ]
      }
      if (active && stopFrame === undefined) {
        stopFrame = ctx.slots.inject(heroFrameSlot, () => ctx.slots.register({
          name: heroFrameSlot, id: 'pixel-whale', priority: -2,
        }, FactoryFrame))
      } else if (!active && stopFrame !== undefined) {
        stopFrame()
        stopFrame = undefined
      }
    }
    let stopFrame: (() => void) | undefined
    const notify = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) changes.dispatchEvent(new Event('change'))
    }
    const stopTheme = ctx.on('theme/change', sync)
    const stopPreference = subscribe(sync)
    window.addEventListener('storage', notify)
    sync()
    return () => {
      stopTheme()
      stopPreference()
      window.removeEventListener('storage', notify)
      releaseBrand()
      stopFrame?.()
      document.body.removeAttribute(marker)
      document.body.removeAttribute('data-shaco-settings')
      style.remove()
    }
  }, 'Shaco Light Pixel appearance')

  if (defaultEnabled) {
    const pixelActive = () => enabled() && ctx.theme.getTheme().active.id === 'light'
    const subscribeTheme = (update: () => void) => {
      const stopPreference = subscribe(update)
      const stopTheme = ctx.on('theme/change', update)
      return () => { stopPreference(); stopTheme() }
    }
    const PixelThemeCard = ({ t }: { t: (key: 'appearance.theme') => string }) => {
      const selected = useSyncExternalStore(subscribeTheme, pixelActive)
      return createElement('section', { className: 'shaco-builtin-theme' },
        createElement('h3', null, t('appearance.theme')),
        createElement('button', {
          type: 'button', 'aria-pressed': selected,
          onClick: () => {
            if (!enabled()) {
              localStorage.setItem(preferenceKey, 'true')
              changes.dispatchEvent(new Event('change'))
            }
            ctx.theme.setTheme('light')
          },
        }, createElement('img', { src: SHACO_MARK_URL, width: 24, height: 24, alt: '' }),
        '轻像素风'))
    }
    ctx.slots.inject(settingsSlot, () => ctx.slots.register({
      name: settingsSlot, id: 'shaco-builtin-pixel-theme', order: 12, locale: 'settings.theme',
    }, PixelThemeCard))
    return
  }

  const ThemeRow = () => {
    const selected = useSyncExternalStore(subscribe, enabled)
    return createElement('button', {
      type: 'button',
      className: 'shaco-pixel-theme-toggle',
      'aria-pressed': selected,
      onClick: () => {
        localStorage.setItem(preferenceKey, String(!enabled()))
        changes.dispatchEvent(new Event('change'))
      },
    }, 'Shaco Forge 轻像素风（浅色）')
  }
  ctx.slots.inject(settingsSlot, () => ctx.slots.register({ name: settingsSlot, id: 'shaco-v2-light-pixel', order: 12 }, ThemeRow))
}
