export type Drop = { name: string; qty: number }
export type Hunt = { id: string; boss_name: string; hunted_at: string; items: Drop[]; members: string[] }
export type GuildEvent = { id: string; title: string; details: string; location: string; starts_at: string }
