// Collects the drawings named in src/pictures.ts into src/art.json
import { readFileSync, writeFileSync } from 'node:fs'
import { PICTURES } from '../src/pictures.ts'

type IconSet = { width: number; height: number; icons: Record<string, { body: string }> }

const load = (name: string): IconSet =>
  JSON.parse(readFileSync(`node_modules/@iconify-json/${name}/icons.json`, 'utf8'))
const fluent = load('fluent-emoji-flat')
const game = load('game-icons')

const art: Record<string, string> = {}
const missing: string[] = []
for (const { word, icon } of PICTURES) {
  const [name, color] = icon.replace('game:', '').split('#')
  const set = icon.startsWith('game:') ? game : fluent
  const found = set.icons[name]
  if (!found) {
    missing.push(`${word} (${icon})`)
    continue
  }
  const body = found.body.replaceAll('currentColor', `#${color}`)
  art[word] =
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 ${set.width} ${set.height}">${body}</svg>`
}

if (missing.length) {
  console.error(`No icon for: ${missing.join(', ')}`)
  process.exit(1)
}
writeFileSync('src/art.json', JSON.stringify(art, null, 1))
console.log(`${Object.keys(art).length} drawings saved`)
