import { useEffect, useRef } from 'react'
import { MODES } from './modes'
import { createRoom, KEYS } from './scenery'
import { currentRings } from './wave'
import { calmMotion } from './win'
import type { Win } from './win'

/** The size of one character, in screen pixels. */
const CELL = [4, 7]
const FRAME_INTERVAL = 1000 / 40
/** How many shades every character set has in the texture. */
const SHADES = 27
const MAX_RINGS = 4
const WIN_TIME = 3.2
/** How long a key keeps glowing after it is released, in seconds. */
const KEY_FADE = 0.45
/** How strong the light under a key is when nobody presses it. */
const KEY_LIGHT = 0.25
// A new character set lights the keys one by one, from the pressed button to both sides
const KEYS_TIME = 1.7
const KEY_FLASH = 0.8

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 result;
uniform sampler2D scene, glyphs;
uniform vec2 size, bigCell;
uniform float scale;
uniform int mode, ringCount, ringModes[${MAX_RINGS}];
uniform vec4 rings[${MAX_RINGS}];
uniform vec3 ringColors[${MAX_RINGS}];
uniform vec4 win;
uniform float time;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / scale, all = size / scale;
  // The cat looks like in Hundredish and Heavyish: it is made of small blocks. The painting is not opaque there.
  vec2 block = all.x < 700. ? vec2(2, 3) : vec2(3, 5);
  bool cat = texture(scene, (floor(p / block) + .5) * block / all).a < .85;
  vec2 cell = cat ? block : bigCell;
  vec2 at = floor(p / cell), inside = fract(p / cell), middle = (at + .5) * cell;
  vec3 color = vec3(0);
  for (int i = 0; i < 6; i++) color += texture(scene, (at + vec2(i % 2, i / 2) * vec2(.5, .333) + vec2(.25, .1667)) * cell / all).rgb;
  color /= 6.;
  vec3 soft = vec3(0);
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.4, r = sqrt(float(i) + .5) * 5.;
    soft += texture(scene, (p + vec2(cos(a), sin(a)) * r) / all).rgb;
  }
  soft /= 16.;

  // The wave of a new character set, like in wave.ts
  int chars = mode;
  bool scramble = false;
  for (int i = 0; i < ringCount; i++) {
    float offset = distance(middle, rings[i].xy) - rings[i].z, far = abs(offset);
    if (offset < 0.) chars = ringModes[i];
    if (far < 14.) scramble = true;
    float light = max(0., 1. - far / (offset < 0. ? 230. : 34.));
    light *= light * rings[i].w;
    float hot = max(0., 1. - far / 30.) * rings[i].w;
    vec3 lit = mix(ringColors[i], vec3(1), hot * .8);
    color = mix(color, lit * (.35 + .65 * max(color.r, max(color.g, color.b))), light * .45);
    soft += lit * light * .1;
  }

  // Three rings run through the room after a right answer
  if (win.z >= 0.) {
    float reach = distance(middle, win.xy);
    for (int i = 0; i < 3; i++) {
      float behind = (win.z - .16 - .2 * float(i)) * 1150. - reach;
      float light = behind < 0. ? 0. : min(1., behind / 34.) * max(0., 1. - behind / 105.);
      if (behind > 0. && hash(at + floor(time * 12.)) > .95) light = max(light, exp(-behind / 380.) * .8);
      light *= max(0., 1. - win.z / 2.4) * win.w;
      vec3 lit = i == 0 ? vec3(1., .49, .36) : i == 1 ? vec3(.27, .87, .82) : vec3(1., .48, .78);
      color = mix(color, lit, light);
      soft += lit * light * .2;
    }
  }

  float b = max(color.r, max(color.g, color.b));
  float pick = floor(clamp(pow(b, .85) * 1.08, 0., .999) * ${SHADES}.);
  if (scramble && b > .04) pick = floor(hash(at + floor(time * 30.)) * ${SHADES}.);
  float ink = texture(glyphs, vec2((pick + inside.x) / ${SHADES}., (float(chars) + inside.y) / ${MODES.length}.)).r;
  result = vec4(color / max(b, .001) * pow(b, .7) * ink * .95 + color * .3 + soft * soft * .25, 1.);
  if (cat) {
    vec2 edge = step(1. - 1. / (cell * scale), inside);
    result = vec4(color * (1.04 - .2 * max(edge.x, edge.y)) + soft * soft * .16, 1.);
  }
}`

const colorOf = (ramp: string) => MODES.find((mode) => mode.ramp === ramp)!.color

const toHex = (color: number[]) => '#' + color.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')

/** Draws a row of characters for every set, from the lightest to the densest one. */
function drawGlyphs(scale: number): HTMLCanvasElement {
  const width = Math.round(CELL[0] * scale)
  const height = Math.round(CELL[1] * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width * SHADES
  canvas.height = height * MODES.length
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.font = `bold ${CELL[1] * scale * 1.08}px Consolas, Menlo, monospace`
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  const write = (char: string, x: number, y: number) => {
    context.save()
    context.beginPath()
    context.rect(x, y, width, height)
    context.clip()
    context.fillStyle = '#000'
    context.fillRect(x, y, width, height)
    context.fillStyle = '#fff'
    context.fillText(char, x + width / 2, y + height / 2)
    context.restore()
  }

  MODES.forEach(({ ramp }, row) => {
    const chars = [...ramp]
      .map((char) => {
        write(char, 0, row * height)
        const { data } = context.getImageData(0, row * height, width, height)
        return { char, ink: data.reduce((sum, value, index) => (index % 4 ? sum : sum + value), 0) }
      })
      .sort((a, b) => a.ink - b.ink)
    const least = chars[0].ink
    const most = chars[chars.length - 1].ink
    write(' ', 0, row * height)
    for (let shade = 1; shade < SHADES; shade++) {
      const share = (shade - 1) / (SHADES - 2)
      const wanted = least + (most - least) * share
      const best = chars.reduce((a, b) => (Math.abs(b.ink - wanted) < Math.abs(a.ink - wanted) ? b : a))
      write(best.char, shade * width, row * height)
    }
  })
  return canvas
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)!)
  return program
}

/** A room at night with an old computer, made of characters. The game is on its screen. */
export function Room({ mode, hovered, win }: { mode: number; hovered: number | null; win: Win | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modeRef = useRef(mode)
  const hoveredRef = useRef(hovered)
  const winRef = useRef({ x: 0, y: 0, big: false, power: 0, start: -Infinity })

  useEffect(() => {
    modeRef.current = mode
    hoveredRef.current = hovered
  }, [mode, hovered])

  useEffect(() => {
    if (!win) return
    const { x, y, width, height } = win.box
    winRef.current = {
      x: x + width / 2,
      y: y + height / 2,
      big: win.big,
      power: Math.min(1, 0.7 + 0.5 * win.power),
      start: performance.now() / 1000,
    }
  }, [win])

  useEffect(() => {
    const canvas = canvasRef.current!
    const gl = canvas.getContext('webgl2', { antialias: false })!
    const program = createProgram(gl)
    gl.useProgram(program)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const places = Object.fromEntries(
      ['size', 'scale', 'mode', 'ringCount', 'ringModes', 'rings', 'ringColors', 'win', 'time'].map(
        (name) => [name, at(name)],
      ),
    )
    const textures = [0, 1].map((unit) => {
      const texture = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      return texture
    })
    gl.uniform1i(at('scene'), 0)
    gl.uniform1i(at('glyphs'), 1)
    gl.uniform2f(at('bigCell'), CELL[0], CELL[1])

    const room = createRoom()
    const calm = calmMotion()
    // The time when each key was released, or Infinity while it is down
    const keys = new Map<string, number>()
    const lights = new Map<string, { color: string; power: number }>()
    let size = ''
    let unit = 1

    const layout = () => {
      const next = [innerWidth, innerHeight, devicePixelRatio].join()
      if (next === size) return
      size = next
      const scale = Math.max(1, Math.min(2, devicePixelRatio))
      // The same unit as --u in index.css
      unit = Math.min(innerHeight / 900, innerWidth / 1080)
      const detail = 0.625
      room.resize(Math.round(innerWidth * detail), Math.round(innerHeight * detail), unit * detail)
      canvas.width = Math.round(innerWidth * scale)
      canvas.height = Math.round(innerHeight * scale)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(places.size, canvas.width, canvas.height)
      gl.uniform1f(places.scale, scale)
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawGlyphs(scale))
    }

    const pressOf = (code: string, seconds: number) => {
      const released = keys.get(code)
      return released === undefined ? 0 : Math.max(0, 1 - Math.max(0, seconds - released) / KEY_FADE)
    }

    const draw = (seconds: number) => {
      layout()
      const rings = currentRings().slice(-MAX_RINGS)
      const oldest = rings.length ? colorOf(rings[0].previous) : MODES[modeRef.current].color
      const inks = [{ color: toHex(oldest), x: 0, y: 0, radius: Infinity }]
      let inside = oldest
      for (const ring of rings) {
        inks.push({
          color: toHex(ring.color),
          x: (ring.x - innerWidth / 2) / unit,
          y: (ring.y - innerHeight) / unit + 900,
          radius: ring.radius / unit,
        })
        inside = ring.color
      }
      KEYS.forEach(({ code, x, y, w }, index) => {
        let color = oldest
        let power = KEY_LIGHT
        for (const ring of rings) {
          const side = (ring.x - innerWidth / 2) / unit
          const distance = Math.hypot(x + w / 2 - side, y - 780) / 620
          // Neighbors do not light up at exactly the same moment
          const delay = Math.min(1, distance + ((index * 7) % 5) * 0.02) * KEYS_TIME
          const age = seconds - ring.start / 1000 - delay
          if (age < 0) continue
          color = ring.color
          power = Math.max(power, 1 - age / KEY_FLASH)
        }
        lights.set(code, { color: toHex(color), power: Math.max(power, pressOf(code, seconds)) })
      })
      for (const code of ['MouseLeft', 'MouseRight']) {
        lights.set(code, { color: toHex(inside), power: pressOf(code, seconds) })
      }
      const { x, y, big, power, start } = winRef.current
      const age = seconds - start
      const winning = !calm && age < WIN_TIME
      room.paint(calm ? 40 : seconds + 40, {
        inks,
        keys: lights,
        buttons: MODES.map(({ color }, index) => ({
          color: toHex(color),
          on: index === modeRef.current,
          hover: index === hoveredRef.current,
        })),
        cheer: winning ? 1 - age / WIN_TIME : 0,
      })

      const modeOf = (ramp: string) => MODES.findIndex((other) => other.ramp === ramp)
      gl.uniform1i(places.mode, rings.length ? modeOf(rings[0].previous) : modeRef.current)
      gl.uniform1i(places.ringCount, rings.length)
      if (rings.length) {
        gl.uniform4fv(places.rings, rings.flatMap((ring) => [ring.x, ring.y, ring.radius, ring.strength]))
        gl.uniform3fv(places.ringColors, rings.flatMap((ring) => ring.color.map((part) => part / 255)))
        gl.uniform1iv(places.ringModes, rings.map((ring) => modeOf(ring.ramp)))
      }
      gl.uniform4f(places.win, x, y, winning && big ? age : -1, power)
      gl.uniform1f(places.time, seconds % 1000)
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, room.canvas)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const press = (event: KeyboardEvent) => keys.set(event.code, Infinity)
    const release = (event: KeyboardEvent) => {
      if (keys.has(event.code)) keys.set(event.code, performance.now() / 1000)
    }
    const click = ({ button }: PointerEvent) => keys.set(button === 2 ? 'MouseRight' : 'MouseLeft', Infinity)
    const unclick = () => {
      for (const code of ['MouseLeft', 'MouseRight']) {
        if (keys.get(code) === Infinity) keys.set(code, performance.now() / 1000)
      }
    }
    // A key that is released in another window gives no event here
    const releaseAll = () => {
      for (const [code, released] of keys) if (released === Infinity) keys.set(code, performance.now() / 1000)
    }

    let request = 0
    let last = -Infinity
    const loop = (now: number) => {
      request = requestAnimationFrame(loop)
      if (now - last < FRAME_INTERVAL - 2) return
      last = now
      draw(now / 1000)
    }
    request = requestAnimationFrame(loop)
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', releaseAll)
    window.addEventListener('pointerdown', click)
    window.addEventListener('pointerup', unclick)
    window.addEventListener('pointercancel', unclick)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', releaseAll)
      window.removeEventListener('pointerdown', click)
      window.removeEventListener('pointerup', unclick)
      window.removeEventListener('pointercancel', unclick)
      textures.forEach((texture) => gl.deleteTexture(texture))
      gl.deleteProgram(program)
    }
  }, [])

  return (
    <div className="room" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
