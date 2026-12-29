import type { Drop } from './types'

/** Equal split: every member gets the same whole number; the remainder is not handed out. */
export function distribute(drops: Drop[], memberCount: number) {
  return drops
    .filter((d) => d.qty > 0)
    .map((d) => {
      const each = memberCount > 0 ? Math.floor(d.qty / memberCount) : 0
      return { name: d.name, total: d.qty, each, leftover: d.qty - each * memberCount }
    })
}

export function summary(boss: string, drops: Drop[], members: string[]) {
  const rows = distribute(drops, members.length)
  const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'none')
  return [
    `Boss hunt: ${boss}`,
    `Members (${members.length}): ${list(members)}`,
    `Each gets: ${list(rows.filter((r) => r.each).map((r) => `${r.each} ${r.name}`))}`,
    `Left over: ${list(rows.filter((r) => r.leftover).map((r) => `${r.leftover} ${r.name}`))}`,
  ].join('\n')
}
