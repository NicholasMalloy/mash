# Mash

Vue 3 + TypeScript implementation of the classic MASH fortune game. Enter options per category, pick a magic number (3–10), then watch options count down and strike out until one winner remains in each column.

## Setup

```bash
pnpm install
pnpm dev
```

Build for production:

```bash
pnpm build
pnpm preview
```

Uses [Vite](https://vite.dev/), [Tailwind CSS v4](https://tailwindcss.com/), and UI patterns aligned with [shadcn/vue](https://www.shadcn-vue.com/) (local components + design tokens).

## Rules

Gameplay follows the usual MASH flow: categories with four options each, a magic number for counting, and elimination only among categories that still have more than one choice—so the last option in each category is never crossed out by the counter.

## Reference

- [How to Play MASH (Lifehacker)](https://lifehacker.com/how-to-play-mash-1809951633)
