export type MashCell = {
  id: string
  categoryId: string
  label: string
}

export type MashCategoryDef = {
  id: string
  title: string
  options: string[]
}

export type CountStep = {
  kind: 'count'
  cellId: string
}

export type EliminateStep = {
  kind: 'eliminate'
  cellId: string
  label: string
  categoryId: string
}

export type MashStep = CountStep | EliminateStep

/** Row-major across categories: for each row index, take that option from every category (column order). */
export function buildCells(categories: MashCategoryDef[]): MashCell[] {
  const maxRow = Math.max(...categories.map((c) => c.options.length), 0)
  const cells: MashCell[] = []
  let n = 0
  for (let r = 0; r < maxRow; r++) {
    for (const cat of categories) {
      if (r < cat.options.length) {
        cells.push({
          id: `cell-${n++}`,
          categoryId: cat.id,
          label: cat.options[r],
        })
      }
    }
  }
  return cells
}

function countsPerCategory(active: MashCell[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const c of active) {
    m.set(c.categoryId, (m.get(c.categoryId) ?? 0) + 1)
  }
  return m
}

/** Only cells in categories that still have 2+ options get counted (last one per category is “circled”). */
function eligibleCells(active: MashCell[]): MashCell[] {
  const counts = countsPerCategory(active)
  return active.filter((c) => (counts.get(c.categoryId) ?? 0) > 1)
}

function isFinished(active: MashCell[], categoryCount: number): boolean {
  if (active.length !== categoryCount) return false
  const m = countsPerCategory(active)
  return m.size === categoryCount && [...m.values()].every((v) => v === 1)
}

/**
 * Count N only among eligible cells (fixed order = order in `active`).
 * Eliminate the Nth eligible; next round starts at the following eligible in the circle.
 */
export function computeMashSteps(initial: MashCell[], magicNumber: number): MashStep[] {
  const steps: MashStep[] = []
  const active: MashCell[] = [...initial]
  const categoryCount = new Set(initial.map((c) => c.categoryId)).size
  const N = magicNumber
  let pos = 0
  let guard = 0
  const maxRounds = 10_000

  while (!isFinished(active, categoryCount)) {
    if (++guard > maxRounds) break
    const elig = eligibleCells(active)
    if (elig.length === 0) break

    const L = elig.length
    const target = (pos + N - 1) % L

    for (let i = 0; i < N; i++) {
      const idx = (pos + i) % L
      steps.push({ kind: 'count', cellId: elig[idx].id })
    }

    const removed = elig[target]
    steps.push({
      kind: 'eliminate',
      cellId: removed.id,
      label: removed.label,
      categoryId: removed.categoryId,
    })

    const ri = active.findIndex((c) => c.id === removed.id)
    if (ri !== -1) active.splice(ri, 1)

    const newElig = eligibleCells(active)
    if (newElig.length === 0) break

    let nextPos = 0
    for (let k = 1; k <= L; k++) {
      const cand = elig[(target + k) % L]
      const ix = newElig.findIndex((c) => c.id === cand.id)
      if (ix !== -1) {
        nextPos = ix
        break
      }
    }
    pos = nextPos
  }

  return steps
}
