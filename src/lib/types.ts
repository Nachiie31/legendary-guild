export type Guild = { id: number; name: string; tagline: string; about: string; badge_url: string | null }
export type Item = { id: string; name: string; sort_order: number }
export type Member = { id: string; name: string }
export type Boss = { id: string; name: string; respawn_minutes: number; last_killed_at: string | null }
export type Drop = { name: string; qty: number }
export type Hunt = { id: string; boss_name: string; hunted_at: string; items: Drop[]; members: string[] }
export type GuildEvent = { id: string; title: string; details: string; location: string; starts_at: string }
