import { readFileSync } from 'node:fs'

const { name } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const logo = new URL('./assets/shaco_forge_pixel_logo_red_black.svg', import.meta.url)
const common = { outDir: 'lib', clean: false, dts: false, sourcemap: false, fixedExtension: false } as const

export default [
  {
    ...common,
    entry: { index: 'src/index.ts' },
    platform: 'node',
    format: 'esm',
    target: 'es2024',
    outputOptions: { entryFileNames: 'index.js', codeSplitting: false },
  },
  {
    ...common,
    entry: { client: 'src/client/index.ts' },
    platform: 'browser',
    format: 'cjs',
    deps: { neverBundle: ['react'] },
    define: {
      SHACO_FACTORY_LOOP_URL: JSON.stringify('data:image/webp;base64,' + readFileSync(new URL('./assets/factory-loop.webp', import.meta.url), 'base64')),
      SHACO_FACTORY_STILL_URL: JSON.stringify('data:image/webp;base64,' + readFileSync(new URL('./assets/factory-still.webp', import.meta.url), 'base64')),
      SHACO_MARK_URL: JSON.stringify('data:image/svg+xml;base64,' + readFileSync(logo, 'base64')),
      SHACO_PIXEL_CSS: JSON.stringify(readFileSync(new URL('./src/client/workspace.css', import.meta.url), 'utf8')
        .replace('./plugin-artwork-ink.svg', 'data:image/svg+xml;base64,' + readFileSync(new URL('./assets/plugin-artwork-ink.svg', import.meta.url), 'base64'))
        .replace('./fusion-pixel-ascii.woff2', 'data:font/woff2;base64,' + readFileSync(new URL('./assets/fusion-pixel-ascii.woff2', import.meta.url), 'base64'))
        .replace('./retro-ui-labels.woff2', 'data:font/woff2;base64,' + readFileSync(new URL('./assets/retro-ui-labels.woff2', import.meta.url), 'base64'))
        .replace('./checker-edge.png', 'data:image/png;base64,' + readFileSync(new URL('./assets/checker-edge.png', import.meta.url), 'base64'))
        .replace('./toolbar-glyphs.svg', 'data:image/svg+xml;base64,' + readFileSync(new URL('./assets/toolbar-glyphs.svg', import.meta.url), 'base64'))),
    },
    outputOptions: {
      entryFileNames: 'client.js',
      codeSplitting: false,
      banner: () => `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)}, factory: (require) => {`,
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  },
]
