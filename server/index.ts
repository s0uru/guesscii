// Counts the results of all players. It runs on Cloudflare Workers with a D1 database.
import { ROUNDS, today } from '../src/daily'
import { GUESSES, HINT_COST, MAX_SCORE } from '../src/game'

type Statement = {
  bind: (...values: (string | number)[]) => Statement
  run: () => Promise<{ meta: { changes: number } }>
  all: <T>() => Promise<{ results: T[] }>
}
type Env = { DB: { prepare: (sql: string) => Statement; batch: (list: Statement[]) => Promise<unknown> } }

const BARS = 10
const PAGES = ['https://s0uru.github.io', 'http://localhost:5188']
const POSSIBLE = new Set([0, ...GUESSES.flatMap(({ points }) => [points, points - HINT_COST])])
const PLAYER = /^[0-9a-f-]{36}$/

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    const headers = {
      'Access-Control-Allow-Origin': PAGES.includes(origin) ? origin : PAGES[0],
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    }
    if (request.method === 'OPTIONS') return new Response(null, { headers })
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/results') {
      return Response.json({ error: 'Not found' }, { status: 404, headers })
    }
    const result = read(await request.json().catch(() => null))
    if (!result) return Response.json({ error: 'Not a result' }, { status: 400, headers })
    await add(env, result)
    return Response.json(await everyone(env, result.day), { headers })
  },
}

type Result = { day: number; player: string; points: number[] }

function read(body: unknown): Result | null {
  const { day, player, points } = (body ?? {}) as Partial<Result>
  // Midnight comes at different times around the world
  if (!Number.isInteger(day) || Math.abs(day! - today()) > 1) return null
  if (typeof player !== 'string' || !PLAYER.test(player)) return null
  if (!Array.isArray(points) || points.length !== ROUNDS) return null
  if (!points.every((value) => POSSIBLE.has(value))) return null
  return { day: day!, player, points }
}

/** The totals are kept ready, so that reading them does not go through all players. */
async function add({ DB }: Env, { day, player, points }: Result) {
  const { meta } = await DB.prepare('INSERT OR IGNORE INTO players (day, player) VALUES (?, ?)')
    .bind(day, player)
    .run()
  if (!meta.changes) return
  const score = points.reduce((sum, value) => sum + value, 0)
  const bar = Math.min(BARS - 1, Math.floor((score / MAX_SCORE) * BARS))
  const totals: [string, number][] = [
    ['players', 1],
    ['score', score],
    [`bar${bar}`, 1],
    ...points.flatMap((value, index): [string, number][] => (value ? [[`guessed${index}`, 1]] : [])),
  ]
  await DB.batch(
    totals.map(([name, amount]) =>
      DB.prepare(
        'INSERT INTO totals (day, name, amount) VALUES (?, ?, ?) ON CONFLICT (day, name) DO UPDATE SET amount = amount + excluded.amount',
      ).bind(day, name, amount),
    ),
  )
}

async function everyone({ DB }: Env, day: number) {
  const { results } = await DB.prepare('SELECT name, amount FROM totals WHERE day = ?')
    .bind(day)
    .all<{ name: string; amount: number }>()
  const totals = new Map(results.map(({ name, amount }) => [name, amount]))
  const total = (name: string) => totals.get(name) ?? 0
  return {
    players: total('players'),
    average: Math.round(total('score') / Math.max(1, total('players'))),
    spread: Array.from({ length: BARS }, (_, index) => total(`bar${index}`)),
    guessed: Array.from({ length: ROUNDS }, (_, index) => total(`guessed${index}`)),
  }
}
