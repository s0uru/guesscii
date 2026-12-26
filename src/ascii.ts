import { randomChar } from './wave'
import type { LookAt } from './wave'

const SIZE = 960
const FONT = 'Consolas, "Cascadia Mono", Menlo, monospace'
// Darker colors are lightened to this, or they would vanish on black
const DARKEST_INK = 0.42

type Cell = { column: number; row: number; char: string; color: string }

const sampler = document.createElement('canvas')
const samplerContext = sampler.getContext('2d', { willReadFrequently: true })!

/** Turns a drawing into characters. Light areas get dense ones. The sampler keeps the colors. */
function sample(
  drawing: HTMLCanvasElement,
  columns: number,
  ramp: string,
  lookAt?: LookAt | null,
  box?: DOMRect,
) {
  samplerContext.font = `100px ${FONT}`
  const ratio = samplerContext.measureText('M').width / 100
  const rows = Math.max(1, Math.round(columns * ratio))
  sampler.width = columns
  sampler.height = rows
  samplerContext.imageSmoothingQuality = 'high'
  samplerContext.drawImage(drawing, 0, 0, columns, rows)
  const image = samplerContext.getImageData(0, 0, columns, rows)
  const { data } = image

  const lines: string[] = []
  for (let row = 0; row < rows; row++) {
    let line = ''
    for (let column = 0; column < columns; column++) {
      const i = (row * columns + column) * 4
      const alpha = data[i + 3] / 255
      if (alpha < 0.12) {
        line += ' '
        continue
      }
      const light = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
      const level = alpha * (0.35 + 0.65 * light)
      let lift = Math.max(0, (DARKEST_INK - light) / (1 - light))
      let chars = ramp
      let scramble = false
      let tint = 0
      let color: number[] | undefined
      if (lookAt && box) {
        const look = lookAt(
          box.x + ((column + 0.5) / columns) * box.width,
          box.y + ((row + 0.5) / rows) * box.height,
        )
        chars = look.ramp
        scramble = look.scramble
        lift = Math.max(lift, look.hot * 0.8)
        tint = look.light * 0.8
        color = look.color
      }
      line += scramble ? randomChar(chars) : chars[Math.round(level * (chars.length - 1))]
      for (let channel = i; channel < i + 3; channel++) {
        if (color) data[channel] += (color[channel - i] - data[channel]) * tint
        data[channel] += (255 - data[channel]) * lift
      }
      data[i + 3] = 255
    }
    lines.push(line)
  }
  samplerContext.putImageData(image, 0, 0)
  return { lines, data, rows }
}

export function sampleCells(drawing: HTMLCanvasElement, columns: number, ramp: string) {
  const { lines, data, rows } = sample(drawing, columns, ramp)
  const cells: Cell[] = []
  lines.forEach((line, row) => {
    for (let column = 0; column < columns; column++) {
      if (line[column] === ' ') continue
      const i = (row * columns + column) * 4
      // Fewer different colors, so that each colored character can be drawn once and reused
      const channel = (value: number) => Math.min(255, Math.round(value / 32) * 32)
      const color = `rgb(${channel(data[i])} ${channel(data[i + 1])} ${channel(data[i + 2])})`
      cells.push({ column, row, char: line[column], color })
    }
  })
  return { cells, columns, rows }
}

/**
 * Draws the picture with the given number of characters per line.
 * With `lookAt`, a wave that changes the character set passes over the picture.
 */
export function renderAscii(
  drawing: HTMLCanvasElement,
  output: HTMLCanvasElement,
  columns: number,
  ramp: string,
  lookAt?: LookAt | null,
) {
  const box = lookAt ? output.getBoundingClientRect() : undefined
  const { lines, rows } = sample(drawing, columns, ramp, lookAt, box)
  if (output.width !== SIZE) output.width = SIZE
  if (output.height !== SIZE) output.height = SIZE
  const context = output.getContext('2d')!
  const cellHeight = SIZE / rows
  context.clearRect(0, 0, SIZE, SIZE)
  context.font = `700 ${cellHeight}px ${FONT}`
  context.textBaseline = 'middle'
  context.fillStyle = '#fff'
  context.save()
  context.scale(SIZE / columns / context.measureText('M').width, 1)
  lines.forEach((line, row) => {
    context.fillText(line, 0, (row + 0.5) * cellHeight)
  })
  context.restore()

  // Whole lines are drawn in white and colored at once, which is much faster than one by one
  context.globalCompositeOperation = 'source-in'
  context.imageSmoothingEnabled = false
  context.drawImage(sampler, 0, 0, SIZE, SIZE)
  context.globalCompositeOperation = 'source-over'
}

/** Goes softly from 0 to 1 while `value` goes from `from` to `to`. */
function ease(value: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

/**
 * Prepares the entrance of a picture. The one before it, if there is one, fades from the top down,
 * and behind it the new characters sink into place.
 */
export function createArrival(
  drawing: HTMLCanvasElement,
  columns: number,
  ramp: string,
  previous: HTMLCanvasElement | null,
) {
  const { cells, rows } = sampleCells(drawing, columns, ramp)
  const finished = document.createElement('canvas')
  renderAscii(drawing, finished, columns, ramp)
  const width = SIZE / columns
  const height = SIZE / rows
  const wait = previous ? 0.3 : 0

  return (output: HTMLCanvasElement, progress: number) => {
    if (output.width !== SIZE) output.width = SIZE
    if (output.height !== SIZE) output.height = SIZE
    const context = output.getContext('2d')!
    context.clearRect(0, 0, SIZE, SIZE)
    const front = ease(progress, 0, 0.6) * 1.5
    if (previous && front < 1.5) {
      context.drawImage(previous, 0, 0, SIZE, SIZE)
      const mask = context.createLinearGradient(0, (front - 0.5) * SIZE, 0, front * SIZE)
      mask.addColorStop(0, '#000')
      mask.addColorStop(1, 'transparent')
      context.globalCompositeOperation = 'destination-out'
      context.fillStyle = mask
      context.fillRect(0, 0, SIZE, SIZE)
      context.globalCompositeOperation = 'source-over'
    }
    for (const { column, row } of cells) {
      const turn = wait + ((column / columns) * 0.2 + (row / rows) * 0.8) * (0.55 - wait / 2)
      const age = ease(progress, turn, turn + 0.3)
      if (!age) continue
      const left = 1 - age
      const size = 1 - left * 0.25
      const x = (column + 0.5) * width
      const y = (row + 0.5 - left * 0.5) * height
      context.globalAlpha = age
      context.drawImage(
        finished,
        column * width,
        row * height,
        width,
        height,
        x - (width * size) / 2,
        y - (height * size) / 2,
        width * size,
        height * size,
      )
    }
    context.globalAlpha = 1
  }
}

/**
 * Prepares the step to more characters after a wrong guess: each big character unfolds into the
 * small ones that take its place, softly from the top down.
 */
export function createUnfold(drawing: HTMLCanvasElement, from: number, columns: number, ramp: string) {
  const big = sampleCells(drawing, from, ramp)
  const small = sampleCells(drawing, columns, ramp)
  const before = document.createElement('canvas')
  const finished = document.createElement('canvas')
  renderAscii(drawing, before, from, ramp)
  renderAscii(drawing, finished, columns, ramp)
  const bigWidth = SIZE / from
  const bigHeight = SIZE / big.rows
  const width = SIZE / columns
  const height = SIZE / small.rows
  // The turn of a big cell. Neighbors differ a little, so that no hard line crosses the picture.
  const turnOf = (column: number, row: number) => {
    const noise = Math.abs(Math.sin(column * 12.9898 + row * 78.233) * 43758.5453) % 1
    return ((column / from) * 0.25 + (row / big.rows) * 0.75) * 0.42 + noise * 0.1
  }
  const bigCells = big.cells.map(({ column, row }) => ({
    column,
    row,
    x: (column + 0.5) * bigWidth,
    y: (row + 0.5) * bigHeight,
    turn: turnOf(column, row),
  }))
  const smallCells = small.cells.map(({ column, row }) => {
    const x = (column + 0.5) * width
    const y = (row + 0.5) * height
    const parentColumn = Math.floor(x / bigWidth)
    const parentRow = Math.floor(y / bigHeight)
    return {
      column,
      row,
      x,
      y,
      startX: (parentColumn + 0.5) * bigWidth,
      startY: (parentRow + 0.5) * bigHeight,
      turn: turnOf(parentColumn, parentRow),
    }
  })

  return (output: HTMLCanvasElement, progress: number) => {
    const context = output.getContext('2d')!
    context.clearRect(0, 0, SIZE, SIZE)
    const draw = (
      image: HTMLCanvasElement,
      { column, row }: { column: number; row: number },
      w: number,
      h: number,
      x: number,
      y: number,
      size: number,
    ) =>
      context.drawImage(image, column * w, row * h, w, h, x - (w * size) / 2, y - (h * size) / 2, w * size, h * size)
    for (const cell of bigCells) {
      const gone = ease((progress - cell.turn) / 0.48, 0, 0.6)
      if (gone === 1) continue
      context.globalAlpha = 1 - gone
      draw(before, cell, bigWidth, bigHeight, cell.x, cell.y, 1 - gone * 0.25)
    }
    for (const cell of smallCells) {
      const age = (progress - cell.turn) / 0.48
      const shown = ease(age, 0.1, 0.7)
      if (!shown) continue
      const left = 1 - ease(age, 0.1, 1)
      context.globalAlpha = shown
      const x = cell.x + (cell.startX - cell.x) * left * 0.7
      const y = cell.y + (cell.startY - cell.y) * left * 0.7
      draw(finished, cell, width, height, x, y, 1 - left * 0.5)
    }
    context.globalAlpha = 1
  }
}

/**
 * Prepares the moment when a round ends: a circle grows from the middle, and on its edge the big
 * characters break into the small ones of the whole picture, which land with a flash.
 */
export function createReveal(drawing: HTMLCanvasElement, from: number, columns: number, ramp: string) {
  const { cells, rows } = sampleCells(drawing, columns, ramp)
  const before = document.createElement('canvas')
  const finished = document.createElement('canvas')
  renderAscii(drawing, before, from, ramp)
  renderAscii(drawing, finished, columns, ramp)
  const flash = document.createElement('canvas')
  flash.width = SIZE
  flash.height = SIZE
  const flashContext = flash.getContext('2d')!
  flashContext.drawImage(finished, 0, 0)
  flashContext.globalCompositeOperation = 'source-in'
  flashContext.fillStyle = '#fff'
  flashContext.fillRect(0, 0, SIZE, SIZE)
  const width = SIZE / columns
  const height = SIZE / rows
  const middle = SIZE / 2
  const edge = SIZE * 0.2
  const places = cells
    .map(({ column, row }) => {
      const x = (column + 0.5) * width
      const y = (row + 0.5) * height
      return { column, row, x, y, distance: Math.hypot(x - middle, y - middle) }
    })
    .sort((a, b) => a.distance - b.distance)

  return (output: HTMLCanvasElement, progress: number) => {
    if (output.width !== SIZE) output.width = SIZE
    if (output.height !== SIZE) output.height = SIZE
    const context = output.getContext('2d')!
    const radius = (1 - (1 - progress) ** 1.6) * (middle * Math.SQRT2 + edge)
    context.clearRect(0, 0, SIZE, SIZE)
    context.save()
    context.beginPath()
    context.rect(0, 0, SIZE, SIZE)
    context.arc(middle, middle, radius, 0, Math.PI * 2, true)
    context.clip()
    context.drawImage(before, 0, 0)
    context.restore()

    // Everything well inside has landed and is drawn at once
    const landed = Math.max(0, radius - edge)
    context.save()
    context.beginPath()
    context.arc(middle, middle, landed, 0, Math.PI * 2)
    context.clip()
    context.drawImage(finished, 0, 0)
    context.restore()

    const flashes: { column: number; row: number; left: number; place: readonly [number, number, number, number] }[] = []
    for (const { column, row, x, y, distance } of places) {
      if (distance >= radius) break
      if (distance < landed - width * 2) continue
      const left = (1 - Math.min(1, (radius - distance) / edge)) ** 2
      const size = 1 + left * 1.5
      // They come from a bit closer to the middle
      const centerX = x - (x - middle) * left * 0.18
      const centerY = y - (y - middle) * left * 0.18
      const place = [centerX - (width * size) / 2, centerY - (height * size) / 2, width * size, height * size] as const
      context.globalAlpha = 1 - left * 0.4
      context.drawImage(finished, column * width, row * height, width, height, ...place)
      if (left > 0.05) flashes.push({ column, row, left, place })
    }
    // Drawing them after the characters is faster than switching between two images
    for (const { column, row, left, place } of flashes) {
      context.globalAlpha = left
      context.drawImage(flash, column * width, row * height, width, height, ...place)
    }
    context.globalAlpha = 1
  }
}
