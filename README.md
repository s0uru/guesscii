# Guesscii

“Guess” + “ASCII”, said “guess-key”. A guessing game with pictures made of text characters. You start with 10 characters per line, and every wrong guess shows more: 14, 20, 28, 42 and 70. Every answer is one English word.

## Getting started

```
npm install
npm run dev
```

## Adding pictures

Add a line to `src/pictures.ts`, then run `npm run art` to copy the drawing into the game.

## Project structure

| File | Purpose |
| --- | --- |
| `src/pictures.ts` | Words, synonyms and icon names |
| `src/art.json` | The drawings, made by `scripts/art.ts` |
| `src/outside.ts` | The time of day and the weather outside the window |
| `src/game.ts` | Guesses, points and answer checking |
| `src/ascii.ts` | Turns a drawing into characters |
| `src/AsciiPicture.tsx` | The picture and its zoom-out animation |
| `src/modes.ts` | The four character sets |
| `src/Room.tsx` | The retro room around the game in big windows: turns the painting into characters and lights the pressed keys |
| `src/scenery.ts` | The painting of the room, with everything that moves in it |
| `src/drops.ts` | The physics of the drops behind the game on phones |
| `src/wave.ts` | The wave that changes the characters all over the page |
| `src/useScreenWave.ts` | Takes the same wave over the screen of the old computer |
| `src/Background.tsx` | Liquid drops of characters, shown on phones and in small windows |
| `src/Burst.tsx`, `src/effects.ts`, `src/win.ts` | The celebrations after a right answer: four big ones for 1000 points, six small random ones for less |
| `src/ClickPop.tsx` | The bubble that bursts at every click |
| `src/Pop.tsx` | The answer that pops up in huge letters |
| `src/Start.tsx`, `src/Rounds.tsx`, `src/Results.tsx` | The screens |

## Credits

Drawings come from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT) and [game-icons.net](https://game-icons.net) (CC BY 3.0, recolored).
