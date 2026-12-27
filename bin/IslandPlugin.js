// Server-only esbuild plugin that instruments exported functions under dist/Island/
// so `island` can discover module URL, export name, and arguments automatically during SSR.

import { readFileSync, realpathSync } from "node:fs"
import { relative, resolve, sep } from "node:path"

const EXPORT_FN = /^export\s+function\s+([A-Za-z_$][\w$]*)\s*\(/gm

function canonical(path) {
  try {
    return realpathSync(path)
  } catch {
    return resolve(path)
  }
}

export function instrumentIslandSource(source, moduleName) {
  const names = []
  const rewritten = source.replace(EXPORT_FN, (_match, name) => {
    names.push(name)
    return `function __kit_orig_${name}(`
  })
  if (names.length === 0) return source
  const modLit = JSON.stringify(moduleName)
  const wrappers = names.map((name) => {
    const fnLit = JSON.stringify(name)
    return (
      `export function ${name}(...__a) {\n` +
      `  const __t = globalThis.__kitTrack;\n` +
      `  return __t ? __t(${modLit}, ${fnLit}, __a, __kit_orig_${name}) : __kit_orig_${name}(...__a);\n` +
      `}`
    )
  })
  return rewritten + "\n" + wrappers.join("\n") + "\n"
}

export function islandServerPlugin(appRoot, outDir = "dist") {
  const distRoot = canonical(resolve(appRoot, outDir))
  const islandDir = resolve(distRoot, "Island")
  const islandPrefix = islandDir + sep

  return {
    name: "kit-island-track",
    setup(build) {
      build.onLoad({ filter: /\.js$/ }, (args) => {
        const file = canonical(args.path)
        if (!file.startsWith(islandPrefix)) return null
        const rel = relative(distRoot, file).split(sep).join("/")
        if (!rel.endsWith(".js")) return null
        const mod = rel.slice(0, -3)
        const source = readFileSync(file, "utf8")
        const contents = instrumentIslandSource(source, mod)
        return { contents, loader: "js" }
      })
    },
  }
}
