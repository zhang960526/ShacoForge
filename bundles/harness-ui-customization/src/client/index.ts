import { createElement } from 'react'

declare const SHACO_BRAND_MARK_URL: string
declare const SHACO_WORKSPACE_CSS: string

const configKey = '@shaco-forge/harness-ui-customization/config'
const brandSlot = 'sidebar.brand.name'
const markSlot = 'sidebar.brand.mark'
const heroMarkSlot = 'conversation.hero.brand.mark'
const palette = {
  '--dsw-alias-bg-base': { light: '#F7F7F5', dark: '#1E2024' },
  '--dsw-specific-sidebar-fill': { light: '#ECEDEB', dark: '#292B2F' },
  '--dsw-alias-bg-layer-1': { light: '#FFFFFF', dark: 'var(--dsw-static-neutral-bluish-875)' },
  '--dsw-alias-label-primary': { light: '#292B29', dark: '#F4F0E8' },
  '--dsw-alias-label-caption': { light: '#6C6E66', dark: 'var(--dsw-static-neutral-bluish-600)' },
  '--dsw-alias-label-secondary': { light: '#6C6E66', dark: 'var(--dsw-static-neutral-bluish-300)' },
  '--dsw-alias-label-tertiary': { light: '#6C6E66', dark: 'var(--dsw-static-neutral-bluish-400)' },
  '--dsw-alias-border-l2': { light: '#D7D9D4', dark: 'rgba(255, 255, 255, 0.12)' },
  '--dsw-alias-border-l3': { light: '#D7D9D4', dark: 'rgba(255, 255, 255, 0.16)' },
  '--dsw-alias-state-error-primary': { light: '#9D3827', dark: 'var(--dsw-static-red-400)' },
}

interface ClientContext {
  slots: {
    inject(name: typeof brandSlot, setup: () => () => void): () => void
    inject(name: typeof markSlot | typeof heroMarkSlot, setup: () => () => void): () => void
    register(options: { name: typeof brandSlot; priority: number },
      component: () => ReturnType<typeof createElement>): () => void
    register(options: { name: typeof markSlot; priority: number },
      component: (props: { size: number }) => ReturnType<typeof createElement>): () => void
    register(options: { name: typeof heroMarkSlot; priority: number },
      component: (props: { size: number; className?: string }) => ReturnType<typeof createElement>): () => void
  }
  theme: {
    overrideTokens(source: string, tokens: typeof palette): () => void
  }
  effect(setup: () => () => void, label: string): void
}

export const inject = ['slots', 'theme']

export function apply(ctx: ClientContext): void {
  const page = globalThis as Record<string, unknown>
  if (!Object.hasOwn(page, configKey)) {
    console.debug(`[${configKey}] no page boot configuration`)
    return
  }

  const data = page[configKey]
  if (data === null || typeof data !== 'object' || Array.isArray(data) || !Object.hasOwn(data, 'brandName')) {
    console.warn(`[${configKey}] invalid page boot configuration`)
    return
  }

  const value = (data as { brandName: unknown }).brandName
  const brandName = typeof value === 'string' ? value.trim() : ''
  if (brandName.length === 0 || brandName.length > 80) {
    console.warn(`[${configKey}] invalid page boot brandName`)
    return
  }

  // The slot wait owns the registration disposer and belongs to this Client fiber.
  ctx.slots.inject(brandSlot, () => ctx.slots.register({ name: brandSlot, priority: -1 }, () =>
    createElement('span', { className: 'shaco-brand-name' }, brandName)))
  ctx.slots.inject(markSlot, () => ctx.slots.register({ name: markSlot, priority: -1 }, ({ size }) =>
    createElement('img', {
      src: SHACO_BRAND_MARK_URL,
      alt: '',
      width: size,
      height: size,
      draggable: false,
    })))
  ctx.slots.inject(heroMarkSlot, () => ctx.slots.register({ name: heroMarkSlot, priority: -1 }, ({ size, className }) =>
    createElement('img', {
      className: className ? `shaco-conversation-mark ${className}` : 'shaco-conversation-mark',
      src: SHACO_BRAND_MARK_URL,
      alt: brandName,
      width: size,
      height: size,
      draggable: false,
    })))
  ctx.effect(() => ctx.theme.overrideTokens(configKey, palette), 'Shaco Forge workspace colors')
  ctx.effect(() => {
    const style = document.createElement('style')
    style.textContent = SHACO_WORKSPACE_CSS
    document.head.append(style)
    return () => style.remove()
  }, 'Shaco Forge workspace typography and component colors')
}
