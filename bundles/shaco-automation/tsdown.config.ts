import { readFileSync } from 'node:fs'
const common = { outDir: 'lib', clean: false, dts: false, sourcemap: false, fixedExtension: false }
export default [
  { ...common, entry: { index: 'src/index.js' }, platform: 'node', format: 'esm',
    deps: { neverBundle: [/^@deepseek-ai\//, 'zod'] },
    outputOptions: { entryFileNames: 'index.js', codeSplitting: false } },
  { ...common, entry: { client: 'src/client/index.jsx' }, platform: 'browser', format: 'cjs',
    deps: { neverBundle: ['react', 'react/jsx-runtime', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives'] },
    define: { SHACO_PLAN_CSS: JSON.stringify(readFileSync(new URL('./src/client/plan.css', import.meta.url), 'utf8')) },
    outputOptions: {
      entryFileNames: 'client.js', codeSplitting: false,
      banner: 'window.__ModuleLoader__.load({ id: "@shaco-forge/shaco-automation", factory: (require) => {',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    } },
]
