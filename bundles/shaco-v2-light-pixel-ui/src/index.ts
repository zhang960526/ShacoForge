import { configKey } from './identity.ts'

interface BrandInjection {
  kind: 'global'
  name: typeof configKey
  value: { brandName: string; defaultEnabled: boolean }
}

export function apply(
  ctx: { on(event: 'webserver/index-inject', listener: (table: BrandInjection[]) => void): () => void },
  config?: { brandName?: string; defaultEnabled?: boolean },
): void {
  ctx.on('webserver/index-inject', table => {
    table.push({ kind: 'global', name: configKey, value: {
      brandName: typeof config?.brandName === 'string' && config.brandName.trim() ? config.brandName.trim() : 'Shaco Forge',
      defaultEnabled: config?.defaultEnabled === true,
    } })
  })
}
