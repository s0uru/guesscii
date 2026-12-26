<div align="center">

# Guesscii

**Guess + ASCII, said “guess-key”.**<br>
A daily guessing game with pictures made of nothing but text characters.

### [▶ Play in your browser](https://s0uru.github.io/guesscii/)

[![Guesscii on an old computer in a retro room at night](docs/blocks.jpg)](https://s0uru.github.io/guesscii/)

</div>

## How to play

A picture starts as a few huge characters. Every wrong guess zooms out and shows more of them. Name it in one English word, and the sooner the better.

| Guess 1 | Guess 2 | Guess 4 | Guess 6 |
| :---: | :---: | :---: | :---: |
| ![10 characters per line](docs/guess-1.jpg) | ![14 characters per line](docs/guess-2.jpg) | ![28 characters per line](docs/guess-4.jpg) | ![70 characters per line](docs/guess-6.jpg) |
| **1000 pts** | **850 pts** | **550 pts** | **250 pts** |

<details>
<summary>What is it?</summary>
<br>

A unicorn!

</details>

- There are 5 new pictures every day, the same for everyone, with 6 guesses for each
- Your result can be shared as colored squares, without giving away the answers
- Playing every day builds a streak
- A hint shows the first letter and the length of the word, for 200 points
- Synonyms count, and small typos are forgiven
- With over 300 pictures, none comes back for about two months

## Four looks

The colored buttons under the screen change the characters. A wave rolls from the button over the whole room and repaints everything it touches.

| Classic | Letters |
| :---: | :---: |
| ![Classic characters in gold](docs/classic.jpg) | ![Letters in violet](docs/letters.jpg) |
| **Blocks** | **Binary** |
| ![Blocks in blue](docs/blocks.jpg) | ![Zeros and ones in green](docs/binary.jpg) |

## Look around the room

- The whole room is made of characters too, down to the cat on the monitor
- The keyboard and the mouse on the desk light up when you use yours
- The sky outside follows your clock, and the weather changes every hour
- Keep an eye on the window, because somebody is after that cow
- On phones, the game sits on a glass panel over drops of liquid characters

## Run it yourself

You need [Node.js](https://nodejs.org) 24 or newer.

```
npm install
npm run dev
```

Then open the address shown in the terminal.

## How it works

1. Each drawing is scaled down until one pixel stands for one character.
2. The brightness of the pixel picks the character, and its color tints it.
3. The room is painted small on a canvas, and a WebGL shader turns the painting into characters.

Made with React, TypeScript and Vite, without any game or graphics library.

<details>
<summary>Project structure</summary>

| File | Purpose |
| --- | --- |
| `src/pictures.ts` | Words, synonyms and icon names |
| `src/art.json` | The drawings, made by `scripts/art.ts` |
| `src/daily.ts` | The pictures of each day |
| `src/record.ts` | Saves today's game, the streak and the best score |
| `src/share.ts` | The result in colored squares |
| `src/world.ts`, `server/` | The results of all players |
| `src/game.ts` | Guesses, points and answer checking |
| `src/ascii.ts` | Turns a drawing into characters |
| `src/AsciiPicture.tsx` | The picture and its zoom-out animation |
| `src/modes.ts` | The four character sets |
| `src/Room.tsx` | The room in big windows: turns the painting into characters and lights the pressed keys |
| `src/scenery.ts` | The painting of the room, with everything that moves in it |
| `src/outside.ts` | The time of day and the weather outside the window |
| `src/wave.ts` | The wave that changes the characters all over the page |
| `src/useScreenWave.ts` | Takes the same wave over the screen of the old computer |
| `src/Background.tsx`, `src/drops.ts` | The liquid drops behind the game on phones and in small windows |
| `src/Burst.tsx`, `src/effects.ts`, `src/win.ts` | The celebrations after a right answer |
| `src/ClickPop.tsx` | The bubble that bursts at every click of the mouse |
| `src/Pop.tsx` | The answer that pops up in huge letters |
| `src/Start.tsx`, `src/Rounds.tsx`, `src/Results.tsx` | The screens |

</details>

### Adding a picture

Add a line to `src/pictures.ts`, then run `npm run art` to copy the drawing into the game. This also changes which pictures come up on which day.

### Results of all players

The number of players, the average and the chart at the end come from a small [Cloudflare Worker](https://developers.cloudflare.com/workers/) in `server/`. It stores the points and a random ID made by the browser, and nothing else about the player. The game finds it through `VITE_STATS_URL`, and hides that part when the address is not set.

## Credits

Drawings come from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT).
