/**
 * Character sets, from the lightest to the densest character. Each has its own color, which the
 * wave takes when it brings the new characters.
 */
export const MODES = [
  { name: 'Classic', sample: '@#*', ramp: '.:-=+*#%@', color: [255, 184, 56] },
  {
    name: 'Letters',
    sample: '&kr',
    ramp: ".'^,:;Il!i~+?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@",
    color: [160, 112, 255],
  },
  { name: 'Blocks', sample: '▓▒░', ramp: '░▒▓█', color: [64, 156, 255] },
  { name: 'Binary', sample: '101', ramp: '10', color: [56, 255, 128] },
]

const KEY = 'guesscii:mode'

export function loadMode(): number {
  try {
    const saved = MODES.findIndex((mode) => mode.name === localStorage.getItem(KEY))
    return Math.max(0, saved)
  } catch {
    return 0
  }
}

export function saveMode(index: number) {
  try {
    localStorage.setItem(KEY, MODES[index].name)
  } catch {
    // Without storage the choice lasts until the page is closed
  }
}
