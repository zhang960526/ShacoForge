import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsdown'

const { name } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const common = {
  outDir: 'lib',
  clean: false,
  dts: false,
  sourcemap: false,
  fixedExtension: false,
} as const

export default defineConfig([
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
      SHACO_BRAND_MARK_URL: JSON.stringify(
        'data:image/svg+xml;base64,' + readFileSync(new URL('./assets/shaco-symbol.svg', import.meta.url), 'base64'),
      ),
      SHACO_WORKSPACE_CSS: JSON.stringify(readFileSync(new URL('./src/client/workspace.css', import.meta.url), 'utf8')),
    },
    outputOptions: {
      entryFileNames: 'client.js',
      codeSplitting: false,
      banner: () => `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)}, factory: (require) => {`,
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  },
])
