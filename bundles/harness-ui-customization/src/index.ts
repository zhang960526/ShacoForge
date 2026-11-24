const configKey = '@shaco-forge/harness-ui-customization/config'

interface BrandInjection {
  kind: 'global'
  name: typeof configKey
  value: { brandName: string }
}

interface HostContext {
  on(event: 'webserver/index-inject', listener: (table: BrandInjection[]) => void): () => void
}

export function apply(ctx: HostContext, config?: { brandName?: unknown }): void {
  const value = config?.brandName
  if (value === undefined) return

  const brandName = typeof value === 'string' ? value.trim() : ''
  if (brandName.length === 0 || brandName.length > 80) {
    console.warn(`[${configKey}] brandName must be a non-empty string of at most 80 UTF-16 code units after trimming`)
    return
  }

  // Cordis owns the listener for the lifetime of this Host plugin fiber.
  ctx.on('webserver/index-inject', (table) => {
    table.push({ kind: 'global', name: configKey, value: { brandName } })
  })
}
