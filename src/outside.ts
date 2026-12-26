/** What is outside the window: it follows the clock of the player. The weather is made up, and changes every hour. */
export type Outside = {
  /** The sky from the top to the horizon. */
  sky: string[]
  /** 1 in the night, 0 in the day. */
  dark: number
  /** How far the sun is on its way, from 0 to 1, or null when it is down. */
  sun: number | null
  clouds: number
  rain: boolean
  snow: boolean
  storm: boolean
}

type Color = [number, number, number]

const hex = (text: string): Color => [0, 2, 4].map((at) => parseInt(text.slice(at, at + 2), 16)) as Color
const mix = (a: Color, b: Color, share: number) => a.map((part, i) => part + (b[i] - part) * share) as Color

const NIGHT = ['0b1238', '232c68', '4a3a80', '7a4482'].map(hex)
const DAWN = ['263665', '64508a', 'b86f70', 'd9a070'].map(hex)
// Not as bright as a real day, because the room is dark
const DAY = ['1c4f94', '2f6cae', '4f8cc0', '7fb0cf'].map(hex)
const SUNSET = ['2a3474', '84467a', 'c8624e', 'dc9c48'].map(hex)
const GRAY_DAY = hex('485468')
const GRAY_NIGHT = hex('20243a')

export function outsideAt(date: Date): Outside {
  const month = date.getMonth()
  const hour = date.getHours() + date.getMinutes() / 60
  // Days are long in June and short in December
  const summer = Math.cos(((month + date.getDate() / 30 - 5.7) / 12) * Math.PI * 2)
  const rise = 6.2 - 1.7 * summer
  const set = 18.3 + 2.7 * summer

  const steps: [number, Color[], number][] = [
    [0, NIGHT, 1],
    [rise - 1.3, NIGHT, 1],
    [rise, DAWN, 0.45],
    [rise + 1.4, DAY, 0],
    [set - 1.6, DAY, 0],
    [set, SUNSET, 0.45],
    [set + 1.5, NIGHT, 1],
    [24, NIGHT, 1],
  ]
  const next = Math.max(1, steps.findIndex(([time]) => time > hour))
  const [from, before, darkBefore] = steps[next - 1]
  const [to, after, darkAfter] = steps[next]
  const share = (hour - from) / (to - from)
  const dark = darkBefore + (darkAfter - darkBefore) * share

  const day = Math.floor(Date.UTC(date.getFullYear(), month, date.getDate()) / 864e5)
  const chance = Math.abs(Math.sin((day * 24 + date.getHours()) * 12.9898) * 43758.5453) % 1
  const wet = chance > 0.55
  const snow = wet && (month === 11 || month < 2)
  const storm = !snow && chance > 0.87
  const clouds = wet ? (storm ? 1 : 0.8) : chance > 0.3 ? 0.45 : 0
  const gray = mix(GRAY_DAY, GRAY_NIGHT, dark)
  const sky = before.map((color, i) => mix(mix(color, after[i], share), gray, wet ? 0.6 : clouds * 0.25))

  return {
    sky: sky.map((color) => '#' + color.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')),
    dark,
    sun: hour > rise && hour < set ? (hour - rise) / (set - rise) : null,
    clouds,
    rain: wet && !snow,
    snow,
    storm,
  }
}
