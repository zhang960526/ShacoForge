import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'

// RC3 exposes the complete composer only in a Session scope. Compile its pure
// editor and presentation modules from the same prepared source as the desktop.
const source = process.env.DSH_RC3_SOURCE
if (!source) throw Error('Set DSH_RC3_SOURCE to the prepared RC3 source checkout before building.')
const client = resolve(source, 'packages/client')
if (JSON.parse(readFileSync(join(client,'ui-conversation/package.json'),'utf8')).version !== '0.2.2-rc.3') throw Error('Expected RC3 composer sources')
const { transform } = createRequire(join(client,'package.json'))('lightningcss')
const sheets = new Map<string,string>()
const nativeStyles = {
  name: 'group-native-styles',
  resolveId(id: string, importer?: string) {
    let file: string
    if (id.startsWith('rc3/')) file = resolve(client, id.slice(4))
    else if (importer && id.endsWith('.module.css')) file = resolve(dirname(importer), id)
    else return
    return file.endsWith('.module.css') ? file + '.map.js' : file
  },
  load(id: string) {
    // This private copy keeps RC3's primary button, tooltip and keyboard path.
    // A group always stops from the button; Enter still queues a non-empty draft.
    if(relative(client,id).replaceAll('\\','/')==='ui-conversation/src/client/skeleton/InputBar.tsx'){
      const code=readFileSync(id,'utf8')
      const primary='const primaryStops = running && subagent === null && !sending && (empty || blocked !== undefined)'
      const secondary='interruptible && !cancelDenied && ('
      if(!code.includes(primary)||!code.includes(secondary))throw Error('RC3 InputBar stop controls changed')
      return {code:code.replace(primary,'const primaryStops = running && subagent === null')
        .replace(secondary,'interruptible && !primaryStops && !cancelDenied && ('),moduleType:'tsx'}
    }
    if(relative(client,id).replaceAll('\\','/')==='ui-model-selection/src/client/ModelSelect.tsx'){
      const code=readFileSync(id,'utf8'),title='title={triggerLabel}'
      if(!code.includes(title))throw Error('RC3 model trigger changed')
      return {code:code.replace(title,'title={"群聊总控模型 · "+triggerLabel+"（用于公共历史压缩）"}'),moduleType:'tsx'}
    }
    if (!id.endsWith('.module.css.map.js')) return
    id=id.slice(0,-7)
    this.addWatchFile(id)
    const {code,exports: classes} = transform({filename:relative(client,id).replaceAll('\\','/'),code:readFileSync(id),cssModules:{pattern:'sg_[hash]_[local]'},minify:true})
    sheets.set(id,code.toString())
    return {code:'export default '+JSON.stringify(Object.fromEntries(Object.entries(classes).map(([k,v])=>[k,(v as {name:string}).name]))),moduleType:'js'}
  },
  renderChunk(code: string) {
    return code.replace('GROUP_NATIVE_STYLES',()=>JSON.stringify([...sheets.keys()].sort().map(id=>sheets.get(id)).join('\n')))
  },
}
const common = { outDir: 'lib', clean: false, dts: false, sourcemap: false, fixedExtension: false }
const asset = (path: string) => readFileSync(new URL(path, import.meta.url))
const avatars = Array.from({ length: 8 }, (_, i) => 'data:image/png;base64,' + asset('./assets/avatar-' + (i + 1) + '.png').toString('base64'))
export default [
  { ...common, entry: { index: 'src/index.js' }, platform: 'node', format: 'esm',
    inputOptions:{resolve:{alias:{'rc3-session-stats':resolve(source,'packages/session/session-stats/src/projection.ts')}}},
    deps: { neverBundle: [/^@deepseek-ai\//, 'zod'] },
    outputOptions: { entryFileNames: 'index.js', codeSplitting: false } },
  { ...common, entry: { client: 'src/client/index.jsx' }, platform: 'browser', format: 'cjs',
    plugins:[nativeStyles], target:'es2024', inputOptions:{resolve:{conditionNames:['production','browser','import','module','default']},transform:{jsx:{runtime:'automatic'}}},
    deps: { neverBundle: ['react','react/jsx-runtime','react-dom','@deepseek-ai/dsh-client-ui-primitives'] },
    define: { 'process.env.NODE_ENV':'"production"', 'import.meta.env.MODE':'"production"', 'import.meta.env':'{"MODE":"production"}',
      GROUP_CSS: JSON.stringify(asset('./src/client/group.css').toString('utf8')), GROUP_AVATARS: JSON.stringify(avatars) },
    outputOptions: { entryFileNames: 'client.js', codeSplitting: false,
      banner: 'window.__ModuleLoader__.load({ id: "@shaco-forge/shaco-group-chat", factory: (require) => {',
      intro: 'var module = { exports: {} }; var exports = module.exports;', footer: 'return module.exports; } });' } },
]
