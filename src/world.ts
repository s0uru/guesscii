import { playerId } from './record'

/** Where the results of all players are counted (see the server folder). Without it, that part is hidden. */
const SERVER: string = import.meta.env.VITE_STATS_URL ?? ''

export const hasWorld = SERVER !== ''

export type World = {
  players: number
  /** The average score. */
  average: number
  /** How many players finished in each tenth of the points, from the lowest. */
  spread: number[]
  /** How many players guessed each picture. */
  guessed: number[]
}

/** Adds the result of this player, once a day, and gives back the results of everyone. */
export async function sendResult(day: number, points: number[]): Promise<World> {
  const response = await fetch(`${SERVER}/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ day, player: playerId(), points }),
  })
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return response.json()
}
