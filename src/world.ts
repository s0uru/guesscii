import { playerId } from './record'

/** Where the results of all players are counted (see the server folder). Without it, that part is hidden. */
const SERVER: string = import.meta.env.VITE_STATS_URL ?? ''

/** Made-up results, only for trying the game on the own computer. */
const SAMPLE: World = { players: 42, average: 431, spread: [1, 2, 3, 5, 7, 9, 8, 4, 2, 1] }

export const hasWorld = SERVER !== '' || import.meta.env.DEV

export type World = {
  players: number
  /** The average score. */
  average: number
  /** How many players finished in each tenth of the points, from the lowest. */
  spread: number[]
}

// How long to wait before every new try, in milliseconds
const WAITS = [1000, 3000, 6000]

/** Adds the result of this player, once a day, and gives back the results of everyone. */
export async function sendResult(day: number, points: number[]): Promise<World> {
  if (import.meta.env.DEV && !SERVER) return SAMPLE
  for (const wait of WAITS) {
    try {
      return await post(day, points)
    } catch (error) {
      // The server does not change its mind about a wrong result
      if (error instanceof Refused) throw error
      await new Promise((resolve) => setTimeout(resolve, wait))
    }
  }
  return post(day, points)
}

/** Sends the result once and does not wait for an answer. It arrives even when the page is closed right away. */
export function sendAndForget(day: number, points: number[]) {
  if (SERVER) post(day, points, true).catch(() => {})
}

class Refused extends Error {}

async function post(day: number, points: number[], keepalive = false): Promise<World> {
  // Without a JSON content type the browser does not have to ask the server for permission first
  const response = await fetch(`${SERVER}/results`, {
    method: 'POST',
    body: JSON.stringify({ day, player: playerId(), points }),
    keepalive,
  })
  if (response.status >= 400 && response.status < 500) throw new Refused(`error ${response.status}`)
  if (!response.ok) throw new Error(`error ${response.status}`)
  return response.json()
}
