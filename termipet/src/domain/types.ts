export const EVENT_KINDS = ['command_ok', 'command_failed', 'syntax_error', 'test_failed', 'test_passed', 'commit', 'force_push', 'play_win'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export interface PetEvent { id: string; kind: EventKind; at: number }
export interface Pet { health: number; xp: number; condition: 'awake' | 'fainted'; lastSeenAt: number }
export interface Streak { currentDays: number; bestDays: number; lastCommitDate: string | null }
export type Mood = 'happy' | 'okay' | 'sad' | 'fainted';
