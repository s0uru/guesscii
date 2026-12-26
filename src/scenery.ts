// The room around the game: an old computer on a desk, at night. It is painted small with plain
// shapes, and Room.tsx turns the painting into characters.
// Units: the window is 900 high, x = 0 is the middle, and the picture stands on the bottom edge.

import { outsideAt } from './outside'

/** The glass of the monitor. The .screen rule in index.css has the same numbers. */
const SCREEN = { x: -380, y: 98, w: 760, h: 614 }
const WINDOW = { x: -712, y: 68, w: 268, h: 374 }

/** The keys, with the codes that the browser gives them and their widths. */
const LAYOUT: [string, number][][] = [
  [...row('Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal'), ['Backspace', 2]],
  [['Tab', 1.5], ...row('KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight'), ['Backslash', 1.5]],
  [['CapsLock', 1.75], ...row('KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote'), ['Enter', 2.25]],
  [['ShiftLeft', 2.25], ...row('KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash'), ['ShiftRight', 2.75]],
  [['ControlLeft', 2], ['AltLeft', 2], ['Space', 7], ['AltRight', 2], ['ControlRight', 2]],
]

function row(codes: string): [string, number][] {
  return codes.split(' ').map((code) => [code, 1])
}

export const KEYS = LAYOUT.flatMap((keys, index) => {
  const half = 289 + index * 7.2
  const unit = (half * 2) / 15
  let x = -half
  return keys.map(([code, width]) => {
    const key = { code, x: x + 2, y: 796 + index * 19, w: width * unit - 4, h: 16 }
    x += width * unit
    return key
  })
})

export type Mood = {
  /** The colors of the light from the screen, each inside a circle that lies over the ones before. */
  inks: { color: string; x: number; y: number; radius: number }[]
  /** The color of each key and mouse button, and how much it glows, from 0 to 1. */
  keys: Map<string, { color: string; power: number }>
  /** The buttons that choose the characters. */
  buttons: Button[]
  /** From 1 down to 0 after a right answer. */
  cheer: number
}

const NARROW = 'M7 0V44M0 0H14M0 44H14'
/** The name of the game in glass tubes. A letter is 44 high and 24 wide, but an I is narrow. */
const NAME = [
  'M24 7Q21 0 12 0Q0 0 0 12V32Q0 44 12 44Q24 44 24 32V24H14',
  'M0 0V32Q0 44 12 44Q24 44 24 32V0',
  'M24 0H0V44H24M0 22H19',
  'M24 6Q20 0 12 0Q0 0 0 11Q0 22 12 22Q24 22 24 33Q24 44 12 44Q4 44 0 38',
  'M24 6Q20 0 12 0Q0 0 0 11Q0 22 12 22Q24 22 24 33Q24 44 12 44Q4 44 0 38',
  'M24 7Q21 0 12 0Q0 0 0 12V32Q0 44 12 44Q21 44 24 37',
  NARROW,
  NARROW,
]
/** How far behind the front of a wave the lights are fully in the new color. */
const INK_EDGE = 110
/** From this width, the name fits on the neon sign in one line. */
const ONE_LINE = 330
/** The burning end of the cigarette, and how the cigarette lies. */
const CIGARETTE = { x: 610, y: 850, turn: -0.36 }

/** Where the four buttons under the screen start. The .modes rule in index.css has the same numbers. */
const BUTTONS = [-92, -42, 8, 58]

/** The arcade machine is small, so that the neon sign has the wall above it. */
const onArcade = (g: Pen) => { g.translate(760, 760); g.scale(0.7, 0.7); g.translate(-760, -760) }

type Button = { color: string; on: boolean; hover: boolean }

type Pen = CanvasRenderingContext2D
type Fill = string | CanvasGradient

let seed = 1
const rand = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

const shade = (g: Pen, x0: number, y0: number, x1: number, y1: number, ...colors: string[]) => {
  const gradient = g.createLinearGradient(x0, y0, x1, y1)
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color))
  return gradient
}

const box = (g: Pen, x: number, y: number, w: number, h: number, fill: Fill, radius = 0) => {
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(x, y, w, h, radius)
  g.fill()
}

const path = (g: Pen, points: number[][], fill: Fill) => {
  g.fillStyle = fill
  g.beginPath()
  for (const [x, y] of points) g.lineTo(x, y)
  g.closePath()
  g.fill()
}

/** A soft light. The color is a hex one, #rrggbb. */
const glow = (g: Pen, x: number, y: number, radius: number, color: string, power = 1) => {
  g.save()
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha = power
  const light = g.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, color)
  light.addColorStop(0.4, color + '55')
  light.addColorStop(1, color + '00')
  g.fillStyle = light
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  g.restore()
}

/** The things on top of the monitor are painted for a lower and bigger place. */
const onMonitor = (g: Pen) => {
  g.translate(0, 67)
  g.scale(0.76, 0.76)
  g.translate(0, -84)
}

/** A dark key with a lamp in the color of its characters. The lamps that are off breathe, to show that they can be pressed. */
function paintButton(g: Pen, x: number, { color, on, hover }: Button, t: number) {
  const w = 34, h = 33, middle = x + w / 2, y = on ? 731 : 727, light = on ? 1 : hover ? 0.85 : 0.42 + 0.14 * Math.sin(t * 2 + x)
  box(g, x - 3, 725, w + 6, h + 9, '#16131c', 7)
  if (!on) box(g, x, y + 5, w, h, '#0b0910', 6)
  box(g, x, y, w, h, shade(g, 0, y, 0, y + h, on ? '#1d1926' : hover ? '#5a5268' : '#443d50', on ? '#2a2436' : '#241f2e'), 6)
  g.globalAlpha = on ? 0.3 : hover ? 0.22 : 0.07; box(g, x, y, w, h, color, 6)
  g.globalAlpha = light; g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 5); g.stroke()
  g.fillStyle = color; g.beginPath(); g.arc(middle, y + h / 2, 8, 0, 7); g.fill()
  if (on) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(middle, y + h / 2, 4, 0, 7); g.fill() }
  g.globalAlpha = 1
  glow(g, middle, y + h / 2, 28, color, 0.75 * light)
  if (on || hover) glow(g, middle, y + h / 2, 60, color, 0.3)
}

export function createRoom() {
  const paper = document.createElement('canvas')
  const pen = paper.getContext('2d')!
  // Everything that never moves is painted once
  const still = document.createElement('canvas')
  // The lights that take the color of the characters
  const lamps = document.createElement('canvas')
  const tubes = document.createElement('canvas')
  let W = 0
  let H = 0
  let S = 1
  // In a tall window the neon sign hangs above the monitor
  let above = false
  let tray = 0
  let outside = outsideAt(new Date())
  let painted = 0
  // Where the sign with the name hangs. In some windows the monitor leaves no room for it.
  let sign: { x: number; y: number; w: number; h: number } | null = null
  const lights: [number, number, number, number, string, number][] = []

  const spell = (pen: Pen, line: number, color: string) => {
    if (!sign) return
    // Next to a narrow wall the name takes two lines, so that its letters are not too small
    const lines = sign.w >= ONE_LINE ? [NAME] : [NAME.slice(0, 5), NAME.slice(5)], space = 9
    const wide = (letter: string) => (letter === NARROW ? 14 : 24)
    const long = (letters: string[]) => letters.reduce((sum, letter) => sum + wide(letter) + space, -space)
    const x = (sign.w - 50) / long(lines[0]), y = lines.length > 1 ? 1.36 : (sign.h - 52) / 44, gap = (sign.h - lines.length * 44 * y) / (lines.length + 1), name = new Path2D()
    lines.forEach((letters, row) => {
      let start = sign!.x + (sign!.w - long(letters) * x) / 2
      for (const letter of letters) {
        name.addPath(new Path2D(letter), new DOMMatrix([x, 0, 0, y, start, sign!.y + gap + row * (44 * y + gap)]))
        start += (wide(letter) + space) * x
      }
    })
    pen.strokeStyle = color; pen.lineWidth = line; pen.lineCap = 'round'; pen.lineJoin = 'round'
    pen.stroke(name)
  }

  /** The light of the sign with the name, in white. */
  function paintTubes() {
    if (!sign) return
    const l = tubes.getContext('2d')!
    l.setTransform(S, 0, 0, S, W / 2, H - 900 * S)
    const { x, y, w: long, h } = sign
    glow(l, x + long / 2, y + h / 2, 330, '#ffffff', 0.3)
    l.save(); l.shadowColor = '#ffffff'; l.shadowBlur = 30 * S
    spell(l, 10, '#ffffff')
    l.lineWidth = 6; l.beginPath(); l.roundRect(x, y, long, h, 22); l.stroke()
    l.restore()
  }

  function paintStill() {
    const g = still.getContext('2d')!
    seed = 7; lights.length = 0
    g.setTransform(S, 0, 0, S, W / 2, H - 900 * S)
    const left = -W / 2 / S - 5, wide = W / S + 10, top = -(H / S - 900) - 5
    // Wall with wooden panels
    g.fillStyle = shade(g, 0, 0, 0, 760, '#1a1530', '#241a3a', '#1b1428'); g.fillRect(left, top, wide, 770 - top)
    for (let x = -1500; x < 1500; x += 62) { g.fillStyle = '#0d0a19'; g.fillRect(x, top, 4, 770 - top); g.fillStyle = '#34285066'; g.fillRect(x + 4, top, 3, 770 - top) }

    // Window: the night city
    const w = WINDOW
    g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip()
    const { sky, dark, sun, clouds } = outside
    g.fillStyle = shade(g, 0, w.y, 0, w.y + w.h * 0.8, ...sky); g.fillRect(w.x, w.y, w.w, w.h)
    const clear = 1 - clouds * 0.75
    if (dark > 0.4) for (let i = 0; i < 48; i++) { g.fillStyle = `rgba(255,255,255,${(0.3 + rand() * 0.7) * dark * clear})`; g.fillRect(w.x + rand() * w.w, w.y + rand() * 190, 3, 3) }
    if (sun !== null) {
      const x = w.x + 34 + sun * (w.w - 68), y = w.y + 240 - Math.sin(sun * Math.PI) * 178, low = Math.abs(sun - 0.5) * 2
      glow(g, x, y, 130, low > 0.7 ? '#ff9a4a' : '#fff0b0', 0.5 * clear); g.globalAlpha = 0.25 + 0.75 * clear; g.fillStyle = low > 0.7 ? '#ffb45a' : '#fff6cf'; g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); g.globalAlpha = 1
    } else {
      const x = w.x + 196, y = w.y + 74
      g.globalAlpha = 0.3 + 0.7 * clear; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill()
      g.fillStyle = '#d8c79a'; for (const [a, b, r] of [[-9, -7, 7], [9, 9, 6], [7, -13, 4]] as const) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill() } g.globalAlpha = 1
    }
    const night = dark > 0.35
    for (const [far, color, lit] of (night ? [[0, '#3a2a63', '#ffb96a'], [1, '#110f26', '#ffd98a']] : [[0, '#4a6284', '#6b86a6'], [1, '#26344f', '#5b7fa6']]) as [number, string, string][]) {
      for (let x = w.x - 10; x < w.x + w.w; ) {
        const bw = 28 + rand() * 26, bh = (far ? 60 : 120) + rand() * 105, y = w.y + w.h - bh
        box(g, x, y, bw - 2, bh, color)
        if (rand() > 0.6) box(g, x + bw / 2 - 2, y - 24, 3, 24, color)
        for (let a = x + 5; a < x + bw - 8; a += 9) for (let b = y + 8; b < w.y + w.h - 4; b += 12) if (rand() > 0.5) {
          const c = rand() > 0.85 && night ? '#74e4ff' : lit; g.globalAlpha = far ? 1 : 0.6; box(g, a, b, 5, 6, c); g.globalAlpha = 1
          if (far && rand() > 0.82 && night) lights.push([a, b, 5, 6, color, rand() * 20])
        }
        x += bw
      }
    }
    g.restore()
    g.strokeStyle = '#6b4a38'; g.lineWidth = 13; g.strokeRect(w.x - 5, w.y - 5, w.w + 10, w.h + 10)
    g.strokeStyle = '#a5765355'; g.lineWidth = 3; g.strokeRect(w.x - 11, w.y - 11, w.w + 22, w.h + 22)
    box(g, w.x + w.w / 2 - 4, w.y, 8, w.h, '#5a3d30'); box(g, w.x, w.y + w.h / 2 - 4, w.w, 8, '#5a3d30')
    box(g, w.x - 24, w.y + w.h + 8, w.w + 48, 15, shade(g, 0, w.y + w.h, 0, w.y + w.h + 24, '#a8754f', '#4c3126'), 3)
    // A cactus on the sill
    box(g, -540, 398, 34, 46, shade(g, -540, 0, -506, 0, '#d8734a', '#7c3520'), 4); box(g, -544, 394, 42, 10, '#e88a5c', 3)
    for (const [x, y, cw, h] of [[-532, 330, 19, 68], [-549, 346, 11, 26], [-514, 338, 11, 24]] as const) box(g, x, y, cw, h, shade(g, x, 0, x + cw, 0, '#6fd07a', '#1d5c3a'), 9)
    box(g, -545, 364, 20, 9, '#3c9a57', 4); box(g, -520, 356, 14, 9, '#2f7d49', 4)

    // Shelf with books, a robot, tapes
    for (const y of [452, 604]) { box(g, 470, y, 262, 14, shade(g, 0, y, 0, y + 14, '#b07c52', '#5c3b2a'), 2); g.fillStyle = '#0008'; g.fillRect(470, y + 14, 262, 12) }
    let x = 478
    for (const [bw, bh, c] of [[17, 92, '#d8505c'], [13, 80, '#e9b04a'], [20, 98, '#3f78d8'], [14, 86, '#48b89a'], [18, 74, '#a05fd6'], [12, 94, '#e98354']] as const) {
      box(g, x, 452 - bh, bw, bh, shade(g, x, 0, x + bw, 0, c, c, '#1a1020'), 2); g.fillStyle = '#fff8'; g.fillRect(x + 3, 452 - bh + 12, bw - 7, 4); g.fillRect(x + 3, 452 - 16, bw - 7, 3); x += bw + 2
    }
    const robot = 594 // the toy robot
    box(g, robot + 8, 366, 44, 34, shade(g, robot, 366, robot + 44, 400, '#d5dde8', '#66718a'), 6); box(g, robot + 28, 352, 4, 14, '#aab4c6'); g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(robot + 30, 350, 5, 0, 7); g.fill()
    box(g, robot + 4, 403, 52, 36, shade(g, robot, 400, robot + 52, 440, '#e2574f', '#7a2230'), 5); box(g, robot + 14, 410, 32, 14, '#1c2436', 2)
    for (const a of [-7, 58]) box(g, robot + a, 406, 9, 30, '#8d98ae', 4)
    for (const a of [12, 36]) box(g, robot + a, 439, 12, 13, '#77829a', 2)
    box(g, robot + 17, 389, 26, 5, '#2b3245')
    // Boombox
    box(g, 478, 530, 158, 74, shade(g, 0, 530, 0, 604, '#a9b3c4', '#4a5268'), 7); g.strokeStyle = '#8d97aa'; g.lineWidth = 6; g.strokeRect(502, 512, 110, 20)
    for (const a of [508, 606]) { for (const [r, c] of [[27, '#1a1d2a'], [21, '#4b536a'], [16, '#171a26'], [7, '#8792aa']] as const) { g.fillStyle = c; g.beginPath(); g.arc(a, 570, r, 0, 7); g.fill() } }
    box(g, 538, 556, 38, 26, '#10131d', 3); for (let i = 0; i < 5; i++) box(g, 538 + i * 8, 588, 6, 8, i ? '#e8ecf4' : '#ff6a5a', 1)
    // Tapes
    for (let i = 0; i < 4; i++) { const c = ['#ffb03c', '#ff5f8f', '#56d8c8', '#8f7bff'][i]; box(g, 650 + (i % 2) * 4, 584 - i * 20, 66, 18, '#20222e', 2); box(g, 654 + (i % 2) * 4, 588 - i * 20, 58, 9, c, 1) }

    // On the wall by the monitor: a clock, a rocket poster, photos, headphones
    g.save(); g.translate(0, 370)
    box(g, -473, 112, 60, 92, '#f3e4c2', 2); box(g, -469, 116, 52, 84, shade(g, 0, 116, 0, 200, '#1f2a6b', '#7b3f9c'), 1)
    path(g, [[-443, 124], [-432, 146], [-432, 172], [-454, 172], [-454, 146]], '#f4f0ff'); path(g, [[-454, 160], [-463, 178], [-454, 174]], '#ff6a5a'); path(g, [[-432, 160], [-423, 178], [-432, 174]], '#ff6a5a')
    g.fillStyle = '#4ad8ff'; g.beginPath(); g.arc(-443, 150, 5, 0, 7); g.fill(); path(g, [[-450, 174], [-436, 174], [-443, 196]], '#ffb03c')
    g.restore()
    for (const [x, y, r, a, b] of [[-470, 594, -0.1, '#ffb05c', '#3a78c8'], [-458, 640, 0.12, '#74d8a0', '#e8607a'], [-472, 694, -0.05, '#b88cff', '#ffd45c']] as const) {
      g.save(); g.translate(x, y); g.rotate(r); box(g, 0, 0, 40, 46, '#fbf6e8', 1); box(g, 4, 4, 32, 29, a); path(g, [[4, 33], [15, 17], [23, 27], [29, 20], [36, 33]], b); g.restore()
    }
    g.fillStyle = '#e2574f'; g.beginPath(); g.arc(446, 456, 25, 0, 7); g.fill(); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(446, 456, 20, 0, 7); g.fill()
    for (let i = 0; i < 12; i++) box(g, 445 + 17 * Math.sin(i * 0.5236), 455 - 17 * Math.cos(i * 0.5236), 2, 2, '#33283a')
    g.lineCap = 'round'; g.strokeStyle = '#59607a'; g.lineWidth = 8; g.beginPath(); g.arc(438, 300, 24, 3.3, 6.1); g.stroke()
    box(g, 434, 262, 8, 16, '#c9a06a', 2); box(g, 407, 294, 16, 34, '#ff6a8a', 6); box(g, 453, 294, 16, 34, '#ff6a8a', 6)
    g.strokeStyle = '#8c93a8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(415, 328); g.bezierCurveTo(410, 372, 446, 352, 438, 392); g.stroke()
    // Only wide windows show these: a cabinet with records and plants, and an arcade machine
    box(g, -1010, 150, 262, 610, shade(g, -1010, 0, -748, 0, '#5a3826', '#a87148', '#6d452e'), 5)
    for (const [y, h] of [[164, 132], [310, 132], [456, 132], [602, 146]] as const) box(g, -998, y, 238, h, '#1c1120', 2)
    for (let r = 0, a; r < 3; r++) for (a = -992; a < -800 - r * 12; ) { const bw = 7 + rand() * 12, bh = 82 + rand() * 40, c = ['#d8505c', '#e9b04a', '#3f78d8', '#48b89a', '#a05fd6', '#f0e2c0'][Math.floor(rand() * 6)], y = 296 + r * 146; box(g, a, y - bh, bw, bh, shade(g, a, 0, a + bw, 0, c, c, '#1a1020'), 1); box(g, a + 2, y - bh + 10, bw - 4, 4, '#fff8'); a += bw + 1.5 }
    g.fillStyle = '#6fb8e8'; g.beginPath(); g.arc(-782, 262, 20, 0, 7); g.fill(); g.fillStyle = '#62c47a'; g.beginPath(); g.ellipse(-788, 256, 9, 12, 0.5, 0, 7); g.ellipse(-774, 270, 7, 5, 0, 0, 7); g.fill(); g.strokeStyle = '#e0b060'; g.lineWidth = 3; g.beginPath(); g.arc(-782, 262, 25, -1.2, 1.9); g.stroke(); box(g, -796, 289, 28, 6, '#e0b060', 2)
    box(g, -806, 398, 38, 44, '#d8734a', 5); for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? '#4fb868' : '#2f8a50'; g.lineWidth = 5; g.beginPath(); g.moveTo(-787, 400); g.quadraticCurveTo(-787 + (i - 4) * 9, 340 + Math.abs(i - 4) * 5, -787 + (i - 4) * 14, 356 + Math.abs(i - 4) * 14); g.stroke() }
    box(g, -990, 660, 150, 76, '#3b4154', 6); g.fillStyle = '#14151d'; g.beginPath(); g.arc(-935, 698, 33, 0, 7); g.fill(); g.fillStyle = '#ff7c5c'; g.beginPath(); g.arc(-935, 698, 11, 0, 7); g.fill(); g.strokeStyle = '#d8deea'; g.lineWidth = 4; g.beginPath(); g.moveTo(-864, 672); g.lineTo(-880, 708); g.lineTo(-908, 706); g.stroke()
    g.save(); onArcade(g)
    path(g, [[762, 110], [1000, 110], [1000, 900], [752, 900], [752, 560], [776, 500], [776, 200]], shade(g, 752, 0, 1000, 0, '#3f2b86', '#6a3fc0', '#2a1c5c'))
    box(g, 784, 124, 210, 62, shade(g, 0, 124, 0, 186, '#ffcf5c', '#ff6a4a'), 5); box(g, 792, 212, 200, 230, '#0b0a14', 8)
    path(g, [[780, 520], [1000, 520], [1000, 580], [764, 580]], '#23184c'); box(g, 830, 500, 7, 36, '#c8d0e0', 3); g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(833, 498, 12, 0, 7); g.fill()
    ;['#ffd04a', '#4ad8ff', '#8cff6a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(886 + i * 30, 548, 10, 7, 0, 0, 7); g.fill() })
    box(g, 836, 650, 90, 110, '#191136', 4); for (const a of [850, 890]) { box(g, a, 670, 22, 34, '#8a93a8', 3); box(g, a + 9, 676, 4, 16, '#ff5a4a') }
    g.restore()

    // The desk goes through the whole room, in front of the furniture
    g.fillStyle = shade(g, 0, 752, 0, 900, '#c08552', '#7a4a2e', '#3c2219'); g.fillRect(left, 752, wide, 160)
    for (let i = 0; i < 60; i++) { g.strokeStyle = rand() > 0.5 ? '#4a2a1c77' : '#e0a56a40'; g.lineWidth = 1.5 + rand() * 2; const y = 768 + rand() * 130, a = -1100 + rand() * 2000; g.beginPath(); g.moveTo(a, y); g.bezierCurveTo(a + 110, y - 5, a + 200, y + 6, a + 300, y); g.stroke() }
    g.fillStyle = '#f0bb7d'; g.fillRect(left, 752, wide, 4)

    // Monitor
    box(g, -330, 764, 660, 26, shade(g, 0, 764, 0, 790, '#6d6450', '#2b271f'), 6)
    g.fillStyle = '#0009'; g.beginPath(); g.ellipse(0, 788, 440, 10, 0, 0, 7); g.fill()
    box(g, -420, 66, 840, 708, shade(g, -420, 66, 420, 774, '#efe3c4', '#cdbf9c', '#85795e'), 32)
    box(g, -412, 72, 824, 5, '#fff6dd', 3); box(g, -420, 764, 840, 10, '#5b523f', 5)
    const s = SCREEN
    box(g, s.x - 26, s.y - 24, s.w + 52, s.h + 46, shade(g, 0, s.y - 24, 0, s.y + s.h + 24, '#5f5744', '#a39776'), 40)
    box(g, s.x - 13, s.y - 12, s.w + 26, s.h + 24, shade(g, 0, s.y, 0, s.y + s.h, '#14130f', '#37332a'), 42)
    for (const [i, c] of ['#ff6a5a', '#ffb03c', '#9be04a', '#4ab8ff', '#a878ff'].entries()) box(g, -384 + i * 9, 734, 9, 20, c)
    for (let i = 0; i < 5; i++) box(g, -322 + i * 14, 732, 7, 24, '#4c4536', 2)
    for (const a of [284, 322]) { g.fillStyle = '#5b533f'; g.beginPath(); g.arc(a, 744, 14, 0, 7); g.fill(); g.fillStyle = '#d9cca9'; g.beginPath(); g.arc(a, 743, 10, 0, 7); g.fill(); box(g, a - 1.5, 733, 3, 10, '#4a4334') }

    g.save(); onMonitor(g)
    // On top of the monitor: a puzzle cube, a little TV, an astronaut
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) box(g, -332 + a * 14, 41 + b * 14, 12.5, 12.5, ['#ff5a5a', '#ffd04a', '#4ab8ff', '#7de05a', '#ff9a3c', '#f4f4f4'][(a * 2 + b * 5 + a * b) % 6], 2)
    g.strokeStyle = '#c3ccdd'; g.lineWidth = 3; g.beginPath(); g.moveTo(-232, 38); g.lineTo(-250, 8); g.moveTo(-224, 38); g.lineTo(-204, 6); g.stroke()
    box(g, -262, 36, 72, 47, shade(g, 0, 36, 0, 83, '#ff9a5c', '#a8432e'), 7); box(g, -256, 42, 46, 35, '#10151d', 6); box(g, -204, 45, 8, 8, '#ffe9b0', 4); box(g, -204, 58, 8, 8, '#ffe9b0', 4)
    box(g, -142, 52, 28, 23, '#eef3fb', 6); for (const a of [-150, -113]) box(g, a, 54, 8, 17, '#cfd8e6', 4); for (const a of [-140, -126]) box(g, a, 73, 11, 11, '#cfd8e6', 3)
    g.fillStyle = '#f8fbff'; g.beginPath(); g.arc(-128, 38, 17, 0, 7); g.fill(); g.fillStyle = '#e8953c'; g.beginPath(); g.ellipse(-128, 39, 12, 10, 0, 0, 7); g.fill(); box(g, -134, 57, 12, 7, '#ff5a5a', 1)

    g.restore()

    // Handheld console and a mouse
    g.save(); g.translate(-416, 806); g.rotate(-0.16); box(g, 0, 0, 50, 78, shade(g, 0, 0, 50, 78, '#e8ecdf', '#9aa090'), 6); box(g, 5, 5, 40, 34, '#4a4f62', 3); box(g, 11, 9, 28, 26, '#a8d84a', 1); box(g, 9, 51, 16, 5, '#2b2e3c'); box(g, 14.5, 45.5, 5, 16, '#2b2e3c'); for (const [a, b] of [[36, 49], [28, 56]] as const) { g.fillStyle = '#d8407a'; g.beginPath(); g.arc(a, b, 4.5, 0, 7); g.fill() } g.restore()
    g.strokeStyle = '#8a8168'; g.lineWidth = 3; g.beginPath(); g.moveTo(387, 792); g.bezierCurveTo(380, 768, 340, 784, 322, 772); g.stroke()
    box(g, 354, 790, 68, 92, shade(g, 354, 790, 422, 882, '#f4e9cb', '#a0947a'), 24); box(g, 386, 792, 3, 34, '#5b533f'); g.fillStyle = '#5b533f'; g.fillRect(356, 825, 64, 3); box(g, 383, 802, 9, 16, '#4a4334', 4)
    // A rubber duck by the drives
    g.fillStyle = '#ffd23c'; g.beginPath(); g.ellipse(690, 626, 21, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(677, 609, 11, 0, 7); g.fill(); path(g, [[668, 607], [656, 611], [668, 615]], '#ff7a2c'); box(g, 673, 605, 4, 4, '#1c1420', 2)

    // Computer and disk drives on the right
    g.fillStyle = '#0009'; g.beginPath(); g.ellipse(598, 768, 150, 9, 0, 0, 7); g.fill()
    box(g, 462, 640, 272, 122, shade(g, 462, 640, 734, 762, '#ddd0ae', '#8c8063'), 9); box(g, 468, 645, 260, 4, '#fff4d8', 2)
    for (const y of [660, 704]) { box(g, 480, y, 148, 36, '#3a362b', 4); box(g, 490, y + 14, 128, 6, '#0b0a08', 2); box(g, 544, y + 9, 20, 17, '#6a634f', 2) }
    for (let i = 0; i < 7; i++) box(g, 646, 662 + i * 12, 70, 5, '#625a45', 2)
    // Ashtray with a cigarette
    g.save(); g.translate(tray, 0)
    g.fillStyle = '#0008'; g.beginPath(); g.ellipse(646, 874, 74, 13, 0, 0, 7); g.fill()
    g.fillStyle = shade(g, 578, 0, 714, 0, '#5f8ea6', '#a9d4e4', '#3b6076'); g.beginPath(); g.ellipse(646, 846, 66, 21, 0, Math.PI, 0); g.lineTo(698, 868); g.ellipse(646, 868, 52, 12, 0, 0, Math.PI); g.fill()
    g.fillStyle = '#cdeefa'; g.beginPath(); g.ellipse(646, 846, 66, 21, 0, 0, 7); g.fill(); g.fillStyle = shade(g, 0, 828, 0, 864, '#16242e', '#3a5a6c'); g.beginPath(); g.ellipse(646, 847, 56, 15, 0, 0, 7); g.fill()
    g.fillStyle = '#8d9298'; g.beginPath(); g.ellipse(622, 852, 22, 5, 0, 0, 7); g.fill()
    g.save(); g.translate(CIGARETTE.x, CIGARETTE.y); g.rotate(CIGARETTE.turn); box(g, 0, -8, 12, 16, '#8a8580', 3); box(g, 11, -8, 56, 16, shade(g, 0, -8, 0, 8, '#ffffff', '#d5d0c8'), 1); box(g, 65, -8, 32, 16, shade(g, 0, -8, 0, 8, '#ffb060', '#b8641f'), 3); g.restore()
    g.restore()
    // Floppy disks
    for (const [a, y, r, c] of [[452, 806, -0.12, '#2c3f86'], [496, 828, 0.16, '#b03a55']] as const) {
      g.save(); g.translate(a, y); g.rotate(r); box(g, 0, 0, 84, 58, c, 4); box(g, 14, 0, 50, 17, '#c9cfdb', 2); box(g, 47, 3, 9, 11, '#39415a'); box(g, 9, 26, 66, 32, '#f3ead2', 2); g.fillStyle = '#6a6a7a'; g.fillRect(15, 35, 50, 3); g.fillRect(15, 44, 38, 3); g.restore()
    }

    // Lamp on the left
    box(g, -716, 744, 104, 14, shade(g, 0, 744, 0, 758, '#e2665a', '#6d1f2a'), 7)
    g.lineCap = 'round'; for (const [c, l] of [['#7d2a33', 11], ['#ff9a84', 3]] as const) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(-664, 745); g.lineTo(-700, 620); g.lineTo(-610, 530); g.stroke() }
    g.fillStyle = '#e9b04a'; g.beginPath(); g.arc(-700, 620, 9, 0, 7); g.fill()
    path(g, [[-628, 514], [-604, 504], [-546, 562], [-606, 606], [-636, 552]], shade(g, -636, 510, -560, 600, '#ff8f78', '#9c2a3a'))
    path(g, [[-546, 562], [-606, 606], [-598, 612], [-540, 568]], '#fff0b8')
    // Mug
    g.strokeStyle = '#d9e4ea'; g.lineWidth = 9; g.beginPath(); g.arc(-478, 806, 17, -1.4, 1.5); g.stroke()
    box(g, -544, 776, 66, 66, shade(g, -544, 0, -478, 0, '#f4fbff', '#c8d6e0', '#5f6f80'), 8); g.fillStyle = '#5a3524'; g.beginPath(); g.ellipse(-511, 779, 29, 6, 0, 0, 7); g.fill()
    for (const [i, c] of ['#ff7c5c', '#ffc24a', '#46ded0'].entries()) box(g, -544, 800 + i * 9, 66, 6, c)
    // Notebook with a pencil
    g.save(); g.translate(-700, 812); g.rotate(-0.07); box(g, 0, 0, 128, 70, '#f1e7cc', 3); for (let i = 0; i < 6; i++) { g.fillStyle = '#7f9fc4'; g.fillRect(12, 12 + i * 10, 104 - (i % 3) * 18, 2.5) } box(g, 0, 0, 7, 70, '#d8505c'); g.rotate(-0.35); box(g, 38, 52, 96, 8, '#ffbf3c', 2); box(g, 134, 52, 12, 8, '#ff8fa0', 2); g.restore()

    // Keyboard
    path(g, [[-300, 790], [300, 790], [338, 892], [-338, 892]], shade(g, 0, 790, 0, 892, '#a89c80', '#6b624f'))
    path(g, [[-291, 794], [291, 794], [326, 889], [-326, 889]], '#1a1820')
    path(g, [[-338, 892], [338, 892], [336, 902], [-336, 902]], '#4a4334')
    for (const { x, y, w: long, h, code } of KEYS) {
      const light = /^(Key|Digit|Space|Semi|Quote|Comma|Period|Slash|Bracket|Minus|Equal)/.test(code)
      box(g, x, y, long, h, light ? '#6b6472' : '#4a4450', 4); box(g, x, y + h - 3, long, 3, '#2a2630', 2)
    }
    // Darkness, so only the lamps light the room
    g.save(); g.beginPath(); g.rect(left, top, wide, 920 - top); g.rect(w.x, w.y, w.w, w.h); g.clip('evenodd')
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = '#928ba6'; g.fillRect(left, top, wide, 920 - top)
    g.fillStyle = shade(g, left, 0, -left, 0, '#b8b0cc', '#ffffff', '#ffffff', '#b8b0cc'); g.fillRect(left, top, wide, 920 - top)
    g.restore()
  }

  function paint(t: number, { inks, keys, buttons, cheer }: Mood) {
    // The sky moves on every five minutes
    if (Math.floor(Date.now() / 3e5) !== painted) {
      painted = Math.floor(Date.now() / 3e5)
      outside = outsideAt(new Date())
      paintStill()
    }
    const g = pen
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0)
    g.setTransform(S, 0, 0, S, W / 2, H - 900 * S)
    // City lights go on and off, and it rains
    const w = WINDOW
    g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip()
    for (const [x, y, a, b, c, off] of lights) if (Math.sin(t * 0.35 + off) > 0.2) box(g, x, y, a, b, c)
    const { dark: gloom, clouds, rain, snow, storm } = outside
    if (clouds) for (let i = 0; i < 5; i++) {
      const x = w.x - 90 + ((i * 97 + t * (3 + (i % 3) * 1.6)) % (w.w + 180)), y = w.y + 30 + ((i * 47) % 92), size = 0.8 + (i % 3) * 0.25
      g.fillStyle = gloom > 0.35 ? (rain || snow ? '#3a4060' : '#565a86') : rain || snow ? '#6d788c' : '#c3d3e4'; g.globalAlpha = 0.35 + clouds * 0.45
      g.beginPath(); for (const [a, b, r] of [[-30, 6, 17], [-10, -4, 23], [16, -2, 20], [36, 7, 14]]) { g.moveTo(x + (a + r) * size, y + b * size); g.arc(x + a * size, y + b * size, r * size, 0, 7) } g.fill(); g.globalAlpha = 1
    }
    if (snow) for (let i = 0; i < 70; i++) { const y = w.y + ((i * 71.3 + t * (22 + (i % 5) * 7)) % (w.h + 10)) - 5, x = w.x + ((i * 53.7 + 14 * Math.sin(t * 0.6 + i)) % w.w + w.w) % w.w, r = 2 + (i % 3) * 0.9; g.fillStyle = '#f4f8ffdd'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    // Far lightning, soft enough not to disturb the game
    const bolt = storm ? t % 13 : 9
    if (bolt < 0.5) {
      g.fillStyle = `rgba(200,215,255,${0.34 * (1 - bolt / 0.5)})`; g.fillRect(w.x, w.y, w.w, w.h)
      const x = w.x + 50 + ((Math.floor(t / 13) * 71) % 160); g.strokeStyle = `rgba(240,245,255,${1 - bolt / 0.5})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x, w.y + 70); g.lineTo(x - 14, w.y + 120); g.lineTo(x + 6, w.y + 126); g.lineTo(x - 12, w.y + 190); g.stroke()
    }
    g.strokeStyle = gloom > 0.35 ? '#a9c8ff80' : '#e4efffb0'; g.lineWidth = 1.8
    if (rain) for (let i = 0; i < (storm ? 90 : 56); i++) { const x = w.x + ((i * 73.7 + t * 24) % (w.w + 40)) - 10, y = w.y + ((i * 131.3 + t * (260 + (i % 5) * 40)) % (w.h + 40)) - 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 24); g.stroke() }
    if (rain) for (let i = 0; i < 12; i++) { const y = w.y + ((i * 87 + t * (7 + (i % 4) * 5)) % w.h), x = w.x + ((i * 57) % w.w) + 3 * Math.sin(y / 14); box(g, x, y, 4, 7, '#dcebffaa', 2); box(g, x + 1, y - 26, 2, 26, '#bcd6ff38') }
    // Now and then a flying saucer stops over the city and takes a cow
    const visit = (t + 26) % 34
    if (visit < 14) {
      const come = Math.min(1, visit / 3), go = Math.max(0, (visit - 11) / 3), x = w.x - 50 + 130 * (1 - (1 - come) ** 3) + go ** 3 * 260, y = w.y + 128 + 5 * Math.sin(t * 2) - go ** 2 * 120, beam = Math.min(1, Math.max(0, (visit - 3) * 2)) * Math.min(1, Math.max(0, (10.6 - visit) * 2))
      if (beam) {
        g.globalAlpha = beam * (0.55 + 0.1 * Math.sin(t * 17)); path(g, [[x - 12, y + 8], [x + 12, y + 8], [x + 42, w.y + w.h], [x - 42, w.y + w.h]], shade(g, 0, y, 0, w.y + w.h, '#b8ffd0', '#5affa000')); g.globalAlpha = 1
        const up = Math.min(1, Math.max(0, (visit - 4) / 6)), cow = w.y + w.h - 32 - up * (w.h - 176)
        g.save(); g.translate(x, cow); g.rotate(Math.sin(t * 1.6) * 0.5); g.scale(1 - up * 0.45, 1 - up * 0.45)
        box(g, -17, -9, 30, 18, '#ffffff', 6); box(g, -9, -9, 10, 10, '#1c1a24', 4); box(g, 4, 0, 7, 8, '#1c1a24', 3); box(g, 11, -14, 13, 12, '#ffffff', 4); box(g, 19, -8, 7, 7, '#ff9aa8', 3); for (const a of [-14, -7, 4, 9]) box(g, a, 8, 4, 9, '#e8e4ee', 1); g.restore()
      }
      glow(g, x, y + 4, 60, '#6affb0', 0.45)
      g.fillStyle = '#a8f0ff'; g.beginPath(); g.ellipse(x, y - 5, 16, 14, 0, Math.PI, 0); g.fill()
      g.fillStyle = shade(g, 0, y - 8, 0, y + 10, '#e6ecf8', '#5d6884'); g.beginPath(); g.ellipse(x, y, 38, 10, 0, 0, 7); g.fill()
      for (let i = 0; i < 5; i++) box(g, x - 29 + i * 13, y, 6, 5, (Math.floor(t * 5) + i) % 3 ? '#ffd04a' : '#ff5a7a', 2)
    }
    const plane = ((t * 9) % 420) - 60; if (Math.sin(t * 5) > 0) glow(g, w.x + plane, w.y + 112 - plane * 0.1, 9, '#ff5a5a', 1)
    g.restore()
    box(g, w.x + w.w / 2 - 4, w.y, 8, w.h, '#2c2136'); box(g, w.x, w.y + w.h / 2 - 4, w.w, 8, '#2c2136')

    // Daylight falls into the room
    if (outside.dark < 1) glow(g, w.x + w.w / 2, w.y + w.h / 2, 640, outside.sky[2], 0.16 * (1 - outside.dark))

    // Fairy lights along the ceiling
    const bulb = (x: number, y: number, k: number) => {
      const c = ['#ff5a6a', '#ffc24a', '#5ae08a', '#5ab8ff', '#d07aff'][k % 5], b = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (cheer ? 14 : 1.1) + k * 2.1))
      g.globalAlpha = b; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 5, 7, 0, 0, 7); g.fill(); g.globalAlpha = 1
      glow(g, x, y, 40, c, 0.62 * b)
    }
    const high = above ? -90 : 4
    for (let a = Math.floor(-W / 2 / S / 180) * 180, n = 0; a < W / 2 / S; a += 180, n++) {
      g.strokeStyle = '#3c5a48'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a, high - 6); g.quadraticCurveTo(a + 90, high + 38, a + 180, high - 6); g.stroke()
      for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; bulb(a + u * 180, high + 3 + 88 * u * (1 - u), n * 6 + i) }
    }
    // The clock shows the real time
    const time = new Date(), hand = (turn: number, long: number, thick: number, c: string) => { g.strokeStyle = c; g.lineWidth = thick; g.lineCap = 'round'; g.beginPath(); g.moveTo(446, 456); g.lineTo(446 + long * Math.sin(turn * 6.2832), 456 - long * Math.cos(turn * 6.2832)); g.stroke() }
    hand((time.getHours() % 12 + time.getMinutes() / 60) / 12, 10, 3.5, '#2a2038'); hand(time.getMinutes() / 60, 15, 2.5, '#2a2038'); hand(time.getSeconds() / 60, 16, 1.5, '#ff4a4a')

    // The little TV, the handheld and the arcade machine play on their own
    g.save(); onMonitor(g)
    for (let i = 0; i < 6; i++) box(g, -254, 44 + i * 5.4, 42, 4.6, ['#3fd8ff', '#ff6ab0', '#ffd04a', '#6affa0'][Math.floor(Math.abs(Math.sin(i * 12.9 + Math.floor(t * 1.5) * 7.7)) * 4)] + 'cc'); glow(g, -233, 60, 60, '#58b8ff', 0.35); g.restore()
    g.save(); g.translate(-416, 806); g.rotate(-0.16); for (let i = 0; i < 3; i++) box(g, 13 + i * 9, 12 + ((t * 4 + i * 7) % 18), 6, 4, '#2c4a1c'); g.restore()
    if (W / 2 / S > 755) {
      g.save(); onArcade(g)
      glow(g, 888, 326, 210, '#4a5cff', 0.4); glow(g, 888, 155, 130, '#ffb04a', 0.4)
      const step = Math.floor(t * 1.4), side = Math.abs((step % 12) - 6) * 6
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const x = 804 + side + c * 29, y = 236 + r * 26, color = ['#ff5a8a', '#ffd04a', '#5affa0', '#5ac8ff'][r]; box(g, x + 3, y, 14, 12, color, 3); box(g, x, y + 5, 20, 5, color); box(g, x + (step % 2 ? 1 : 5), y + 12, 4, 5, color); box(g, x + (step % 2 ? 15 : 11), y + 12, 4, 5, color) }
      const ship = 880 + 60 * Math.sin(t * 0.9); path(g, [[ship - 13, 424], [ship, 404], [ship + 13, 424]], '#f4f8ff'); box(g, ship - 1.5, 400 - ((t * 130) % 150), 4, 13, '#ffef8a')
      g.restore()
    }

    // The cat sleeps on the warm monitor, and wakes up for a right answer
    g.save(); onMonitor(g)
    const breath = Math.sin(t * 1.5), wag = Math.sin(t * 0.8) + 0.5 * Math.sin(t * 2.1) + cheer * 1.6 * Math.sin(t * 9), awake = cheer > 0 || t % 14 > 10.5
    const fur = '#dd8a3e', dark = '#94481a', cream = '#ffe6c4', nod = awake ? -3 : breath
    const oval = (x: number, y: number, a: number, b: number, fill: Fill, turn = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill() }
    const line = (color: string, thick: number, ...p: number[]) => { g.strokeStyle = color; g.lineWidth = thick; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke() }
    // Its tail with dark rings hangs down the side of the monitor
    const tail = () => { g.beginPath(); g.moveTo(376, 74); g.bezierCurveTo(410, 66, 412, 104, 404 + wag * 2, 138); g.quadraticCurveTo(398 + wag * 5, 170, 410 + wag * 11, 188); g.stroke() }
    g.lineCap = 'round'; g.strokeStyle = '#7c3c16'; g.lineWidth = 20; tail(); g.strokeStyle = fur; g.lineWidth = 16; tail()
    g.lineCap = 'butt'; g.strokeStyle = dark; g.setLineDash([8, 14]); tail(); g.setLineDash([]); g.lineCap = 'round'
    oval(296, 86, 108, 6, '#0007')
    g.fillStyle = shade(g, 0, 16, 0, 88, '#ffbe72', fur, '#8a4519'); g.beginPath(); g.moveTo(216, 86); g.bezierCurveTo(212, 56, 234, 36, 262, 29 - breath); g.bezierCurveTo(304, 12 - breath * 2, 362, 16 - breath, 387, 48); g.bezierCurveTo(400, 66, 396, 87, 380, 87); g.closePath(); g.fill()
    for (const [x, y, long] of [[256, 33, 24], [275, 27, 30], [295, 23, 33], [315, 22, 30], [335, 24, 22], [354, 30, 15]] as const) line(dark, 6, x, y - breath, x + 9, y + long / 2, x + 2, y + long)
    oval(358, 65, 34, 23, shade(g, 0, 42, 0, 88, '#f0a254', '#b0601f')); line('#7c3c16aa', 4, 327, 74, 326, 46, 350, 42); line(dark, 5, 366, 46, 380, 54, 384, 64); line(dark, 5, 352, 50, 368, 56, 372, 70)
    oval(338, 82, 22, 6.5, cream); oval(236, 72, 20, 15, '#f3bd84')
    // The head
    for (const [a, b, c] of [[178, 180, 202], [234, 232, 210]]) { path(g, [[a, 48 + nod], [b, 9 + nod], [c, 30 + nod]], '#b8662a'); path(g, [[a + (c - a) * 0.22, 40 + nod], [b + (c - b) * 0.14, 18 + nod], [c - (c - a) * 0.2, 32 + nod]], '#f08f8c') }
    oval(206, 53 + nod, 34, 27, shade(g, 0, 26, 0, 82, '#ffc27a', '#e2924a', '#b8662a'))
    for (const a of [-9, 0, 9]) line(dark, 4.5, 206 + a, 29 + nod + Math.abs(a) * 0.3, 206 + a * 0.7, 39 + nod)
    for (const a of [-1, 1]) { line(dark, 4, 206 + a * 32, 52 + nod, 206 + a * 23, 55 + nod); line(dark, 4, 206 + a * 30, 62 + nod, 206 + a * 22, 63 + nod) }
    oval(198, 66 + nod, 11, 8.5, cream); oval(214, 66 + nod, 11, 8.5, cream); oval(206, 73 + nod, 9, 5, cream)
    path(g, [[200, 57 + nod], [212, 57 + nod], [206, 63 + nod]], '#e8707c'); line('#8a4a34', 2.2, 206, 63 + nod, 205, 69 + nod, 198, 69 + nod); line('#8a4a34', 2.2, 206, 63 + nod, 207, 69 + nod, 214, 69 + nod)
    for (const a of [-1, 1]) {
      const x = 206 + a * 14
      if (awake) { oval(x, 49 + nod, 8, 6.5, '#2a160c', a * 0.2); oval(x, 49 + nod, 6.5, 5.5, '#b8f04a', a * 0.2); oval(x, 49 + nod, 2, 5, '#0d0a08'); oval(x + 2, 46.5 + nod, 1.6, 1.6, '#ffffff') }
      else line('#4a2410', 3.2, x - 7, 48 + nod, x, 54 + nod, x + 7, 48 + nod)
      for (const b of [-3, 2, 7]) line('#fff4e0aa', 1.4, 206 + a * 18, 65 + nod + b * 0.4, 206 + a * 46, 63 + nod + b * 1.6)
    }
    for (const x of [186, 222]) { oval(x, 82, 18, 6.5, cream); for (const a of [-6, 1]) line('#b98a62', 1.8, x + a, 79, x + a, 86) }
    if (!awake) for (let i = 0; i < 2; i++) { const u = (t * 0.22 + i * 0.5) % 1, x = 156 - u * 26, y = 36 - u * 30, z = 7 + u * 8; g.globalAlpha = Math.sin(u * 3.14); g.strokeStyle = '#d8e8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + z, y); g.lineTo(x, y + z); g.lineTo(x + z, y + z); g.stroke(); g.globalAlpha = 1 }

    g.restore()

    // The neon sign with the name of the game. It is painted with the other lamps below, so the wave colors it too.
    const on = Math.sin(t * 0.9) > -0.985 && !(t % 13 > 12.6 && Math.sin(t * 60) > 0) ? 1 : 0.25

    // Lava lamp
    const lx = 698
    path(g, [[lx - 16, 340], [lx + 16, 340], [lx + 22, 424], [lx - 22, 424]], '#4a1d70')
    g.save(); g.beginPath(); g.moveTo(lx - 16, 340); g.lineTo(lx + 16, 340); g.lineTo(lx + 22, 424); g.lineTo(lx - 22, 424); g.clip()
    for (let i = 0; i < 5; i++) { const y = 384 + 40 * Math.sin(t * (0.22 + i * 0.05) + i * 1.9); g.fillStyle = '#ff9a4a'; g.beginPath(); g.ellipse(lx + 7 * Math.sin(t * 0.3 + i * 2), y, 7 + i * 1.3, 9 + i * 1.3 + 2 * Math.sin(t + i), 0, 0, 7); g.fill() }
    g.restore()
    path(g, [[lx - 13, 326], [lx + 13, 326], [lx + 17, 341], [lx - 17, 341]], '#9aa4b8'); path(g, [[lx - 23, 423], [lx + 23, 423], [lx + 15, 438], [lx + 24, 452], [lx - 24, 452], [lx - 15, 438]], '#8a94a8')
    glow(g, lx, 384, 95, '#e0508a', 0.42)

    // Robot eyes, tape reels, equalizer, drive lights
    const blink = t % 5 > 4.85
    for (const a of [610, 634]) { box(g, a, blink ? 382 : 377, 9, blink ? 2 : 9, '#6ff4ff', 2) } glow(g, 627, 381, 34, '#3fd8ff', 0.4)
    for (let i = 0; i < 5; i++) box(g, 611 + i * 6, 423 - 4 - 7 * Math.abs(Math.sin(t * 3 + i * 1.3)), 4, 4 + 7 * Math.abs(Math.sin(t * 3 + i * 1.3)), '#8cff6a')
    for (let i = 0; i < 6; i++) { const h = 3 + 17 * Math.abs(Math.sin(t * (2.1 + i * 0.4) + i * 2) * Math.sin(t * 1.3 + i)); box(g, 541 + i * 5.6, 579 - h, 4, h, i > 3 ? '#ff6a8a' : '#56f0d0') }
    for (const a of [508, 606]) { g.strokeStyle = '#c3ccdd66'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, 570, 19 + 1.5 * Math.sin(t * 7), 0, 7); g.stroke() }
    const busy = Math.sin(t * 1.1) > 0.3 && Math.sin(t * 23) > -0.2
    box(g, 604, 685, 12, 6, busy ? '#ff5a4a' : '#5a1f1c', 1); if (busy) glow(g, 610, 688, 34, '#ff4a3a', 0.7)
    box(g, 604, 729, 12, 6, '#7dff5a', 1); glow(g, 610, 732, 26, '#5fe03a', 0.5)
    // The screen and the lamp light the room
    const flicker = 1 + 0.04 * Math.sin(t * 11) + 0.03 * Math.sin(t * 27)
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = shade(g, -585, 580, -540, 850, '#ffd07a88', '#ffb04a33', '#ff9a3000'); g.beginPath(); g.moveTo(-606, 606); g.lineTo(-544, 564); g.lineTo(-380, 850); g.lineTo(-740, 850); g.fill(); g.restore()
    glow(g, -574, 588, 74, '#ffd890', 0.9); g.save(); g.translate(-570, 812); g.scale(1, 0.32); glow(g, 0, 0, 300, '#ffaa50', 0.75); g.restore()
    box(g, 362, 739, 9, 9, '#b6ff5a', 4); glow(g, 366, 743, 30, '#9cf03a', 0.7)
    // The mouse clicks together with the real one
    const left = keys.get('MouseLeft')!, right = keys.get('MouseRight')!
    for (const [{ color, power }, x, corners] of [[left, 355, [24, 2, 2, 2]], [right, 389, [2, 24, 2, 2]]] as const) {
      if (!power) continue
      g.globalAlpha = power; g.fillStyle = color; g.beginPath(); g.roundRect(x, 792 + power * 2, 32, 33, [...corners]); g.fill(); g.globalAlpha = 1
      glow(g, x + 16, 806, 40, color, 0.45 * power)
    }
    const click = Math.max(left.power, right.power)

    // The sign, the light of the screen, the wheel of the mouse and the light under it: painted
    // in white, and then colored. They take the new color where the wave has already been.
    const l = lamps.getContext('2d')!
    l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, W, H)
    l.setTransform(S, 0, 0, S, W / 2, H - 900 * S)
    l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = on; l.drawImage(tubes, 0, 0); l.restore()
    l.save(); l.translate(0, 790); l.scale(1, 0.26); glow(l, 0, 0, 640, '#ffffff', 0.42 * flicker); l.restore()
    l.save(); l.globalCompositeOperation = 'lighter'; l.strokeStyle = '#ffffff'; for (const [wide, a] of [[4, 0.5], [18, 0.16], [44, 0.08]] as const) { l.lineWidth = wide; l.globalAlpha = a * flicker; l.beginPath(); l.roundRect(SCREEN.x - 10, SCREEN.y - 9, SCREEN.w + 20, SCREEN.h + 18, 40); l.stroke() } l.restore()
    box(l, 384, 803, 7, 14, '#ffffff', 3); glow(l, 388, 872, 60 + click * 20, '#ffffff', 0.25 + click * 0.2)
    l.globalAlpha = 1
    l.globalCompositeOperation = 'source-atop'
    for (const { color, x, y, radius } of inks) {
      if (radius < Infinity) {
        if (radius <= 0) continue
        const ink = l.createRadialGradient(x, y, 0, x, y, radius)
        ink.addColorStop(Math.max(0, 1 - INK_EDGE / radius), color); ink.addColorStop(1, color + '00')
        l.fillStyle = ink; l.beginPath(); l.arc(x, y, radius, 0, Math.PI * 2); l.fill()
      } else { l.fillStyle = color; l.fillRect(-5000, -5000, 10000, 10000) }
    }
    l.globalCompositeOperation = 'source-over'
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(lamps, 0, 0); g.restore()
    // The hot middle of the tubes is almost white in every color
    g.globalAlpha = 0.75 * on; spell(g, 4, '#ffffff'); g.globalAlpha = 1
    BUTTONS.forEach((x, index) => paintButton(g, x, buttons[index], t))

    // The light under the keys
    for (const { x, y, w: long, h, code } of KEYS) {
      const { color, power } = keys.get(code)!
      g.globalAlpha = power; box(g, x, y + 1, long, h - 3, color, 4)
      g.globalAlpha = power ** 3; box(g, x + 3, y + 3, long - 6, h - 7, '#ffffffb0', 3); g.globalAlpha = 1
      if (power > 0.3) glow(g, x + long / 2, y + h / 2, 16 + long / 2, color, 0.45 * power)
    }
    // The cigarette glows, brighter and darker, and its smoke curls up
    const draw = 0.7 + 0.22 * Math.sin(t * 0.9) + 0.08 * Math.sin(t * 5.3), tip = { ...CIGARETTE, x: CIGARETTE.x + tray }
    g.save(); g.translate(tip.x, tip.y); g.rotate(tip.turn); g.globalAlpha = draw; box(g, 1, -9, 14, 18, '#ff6a14', 5); box(g, 4, -5, 8, 10, '#ffd27a', 3); g.globalAlpha = 1; box(g, 18, -7, 46, 13, '#f6f1e8', 1); g.restore()
    glow(g, tip.x + 5, tip.y - 2, 20, '#ff8a2a', 0.8 * draw); glow(g, tip.x + 7, tip.y - 2, 75, '#ff5a10', 0.42 * draw)
    g.save(); g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 2; i++) for (let k = 0; k < 34; k++) {
      const u = (k / 34 + t * 0.045) % 1
      g.fillStyle = `rgba(190,205,230,${0.24 * Math.min(1, u * 12) * (1 - u) ** 1.3})`
      g.beginPath(); g.arc(tip.x + 6 + (4 + 34 * u) * Math.sin(u * 9 - t * 0.7 + i * 2.4) * u ** 0.6 + 10 * u * Math.sin(t * 0.3), tip.y - 8 - u * 250, 3 + u * 13, 0, 7); g.fill()
    }
    g.restore()
    // Steam
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) for (let k = 0; k < 15; k++) { const u = (k / 15 + t * 0.07 + i * 0.3) % 1, y = 772 - u * 125; g.fillStyle = `rgba(200,220,240,${0.09 * Math.sin(u * 3.14)})`; g.beginPath(); g.arc(-526 + i * 15 + 11 * u * Math.sin(u * 7 + t * 0.8 + i * 2), y, 4 + u * 9, 0, 7); g.fill() }
    // Dust in the light
    for (let i = 0; i < 26; i++) { const x = -640 + ((i * 97) % 220) + 14 * Math.sin(t * 0.2 + i), y = 620 + ((i * 61 + t * (3 + (i % 3))) % 210); g.fillStyle = `rgba(255,220,150,${0.22 + 0.2 * Math.sin(t * 0.7 + i)})`; g.fillRect(x, y, 3, 3) }
    g.restore()
  }

  /** The size of the painting in pixels, and how many of them one unit takes. */
  function resize(width: number, height: number, unit: number) {
    W = width
    H = height
    S = unit
    above = height / unit > 1130
    // The media query that hides the title in index.css has the same limits
    const half = width / 2 / unit
    if (above) sign = { x: -165, y: -204, w: 330, h: 112 }
    else if (half - 466 >= ONE_LINE) {
      const long = Math.min(560, half - 466)
      sign = { x: 446, y: 84, w: long, h: 112 + (long - ONE_LINE) * 0.2 }
    } else sign = half >= 714 ? { x: 446, y: 80, w: Math.min(296, half - 454), h: 182 } : null
    for (const canvas of [paper, still, lamps, tubes]) {
      canvas.width = width
      canvas.height = height
    }
    // The ashtray stands near the edge of the window, but not too far from the keyboard
    tray = Math.min(860, half - 64) - 646
    paintStill()
    paintTubes()
  }

  return { canvas: paper, resize, paint }
}
