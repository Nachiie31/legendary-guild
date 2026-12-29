import type { Drop } from './types'

/**
 * 1. Everyone gets the same whole share of each item.
 * 2. An item with fewer pieces than members goes 1 each, down the member list.
 * 3. Spare pieces of other items go, 1 each, only to members who missed out in step 2.
 * 4. Anything still spare is left over.
 * The order of `members` decides who is first, so shuffle before calling.
 */
export function distribute(drops: Drop[], members: string[]) {
  const n = members.length
  const rows = drops
    .filter((d) => d.qty > 0)
    .map((d) => ({ name: d.name, total: d.qty, shares: members.map(() => (n ? Math.floor(d.qty / n) : 0)), leftover: n ? 0 : d.qty }))
  if (!n) return rows

  const extras = members.map(() => 0) // bonus pieces each member has received
  const fewestFirst = () => members.map((_, i) => i).sort((a, b) => extras[a] - extras[b] || a - b)
  const give = (row: (typeof rows)[number], who: number[]) => who.forEach((i) => { row.shares[i]++; extras[i]++ })

  for (const row of rows) if (row.total < n) give(row, fewestFirst().slice(0, row.total))

  for (const row of rows) {
    if (row.total < n) continue
    const spare = row.total % n
    const most = Math.max(...extras)
    const short = fewestFirst().filter((i) => extras[i] < most).slice(0, spare)
    give(row, short)
    row.leftover = spare - short.length
  }
  return rows
}

export function summary(drops: Drop[], members: string[]) {
  const rows = distribute(drops, members)
  const list = (xs: string[]) => xs.join(', ') || 'nothing'
  return [
    `Boss hunt (${members.length} members)`,
    ...members.map((m, i) => `${i + 1}. ${m}: ${list(rows.filter((r) => r.shares[i]).map((r) => `${r.shares[i]} ${r.name}`))}`),
    `Left over: ${list(rows.filter((r) => r.leftover).map((r) => `${r.leftover} ${r.name}`))}`,
  ].join('\n')
}
