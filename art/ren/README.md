# Ren's artwork

`source/neutral.webp` is the master painting, chosen by the owner on 31 December 2026. Every other expression is made from it.

| File | Made by | From |
|---|---|---|
| `source/neutral.webp` | An image generator run by the owner. Tool, exact prompt and seed were not recorded | The first drawing of Ren |
| `reference.png` | `build.py` | The master, with mint accents on flat paper |
| `packages/ui/src/ren/art/*.webp` | `build.py` | The master |

## Adding an expression

1. Give `reference.png` to the image generator and ask it to change only the face. Never start from another expression, because small errors add up.
2. Save the result as `source/<expression>.webp` and add a row above with the tool, prompt and seed.
3. `build.py` handles only the neutral face so far. It has to learn to place a new face on the master, so that her body stays identical.
4. Add the expression to `PAINTED` in `packages/ui/src/ren/surfaces.ts`.
