import art from './art.json'

const SIZE = 480
const FILL = 0.9
const drawings: Record<string, string> = art
const loaded = new Map<string, Promise<HTMLCanvasElement>>()

export function drawingUrl(word: string): string {
  return `data:image/svg+xml,${encodeURIComponent(drawings[word])}`
}

/** Loads a drawing, trimmed and centered so that every picture has the same size. */
export function loadDrawing(word: string): Promise<HTMLCanvasElement> {
  let drawing = loaded.get(word)
  if (!drawing) {
    drawing = draw(word)
    loaded.set(word, drawing)
  }
  return drawing
}

async function draw(word: string): Promise<HTMLCanvasElement> {
  const image = new Image()
  image.src = drawingUrl(word)
  await image.decode()

  const raw = createSquare()
  const context = raw.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0, SIZE, SIZE)
  const { data } = context.getImageData(0, 0, SIZE, SIZE)
  let left = SIZE
  let top = SIZE
  let right = 0
  let bottom = 0
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (data[(y * SIZE + x) * 4 + 3] < 20) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }

  const width = Math.max(1, right - left + 1)
  const height = Math.max(1, bottom - top + 1)
  const scale = (SIZE * FILL) / Math.max(width, height)
  const [w, h] = [width * scale, height * scale]
  const result = createSquare()
  result
    .getContext('2d', { willReadFrequently: true })!
    .drawImage(raw, left, top, width, height, (SIZE - w) / 2, (SIZE - h) / 2, w, h)
  return result
}

export function averageColor(drawing: HTMLCanvasElement): string {
  const { data } = drawing.getContext('2d')!.getImageData(0, 0, SIZE, SIZE)
  const sum = [0, 0, 0]
  let count = 1
  for (let i = 0; i < data.length; i += 64) {
    if (data[i + 3] < 128) continue
    count++
    for (let channel = 0; channel < 3; channel++) sum[channel] += data[i + channel]
  }
  return `rgb(${sum.map((value) => Math.round(value / count)).join(' ')})`
}

function createSquare(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  return canvas
}
