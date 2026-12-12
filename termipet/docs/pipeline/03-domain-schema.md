# 03 Domain & Schema
IDs are UUIDs. One global pet. Command text is never stored.
## Entities
### Pet
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| name | text | no |
| species | text | no |
| health | int | no |
| xp | int | no |
| condition | text | no |
| last_seen_at | timestamp | no |
| created_at | timestamp | no |
| updated_at | timestamp | no |
### Event
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| pet_id | uuid | no |
| kind | text | no |
| occurred_at | timestamp | no |
Index: pet_id, occurred_at (query served: events for a day's stats and replay in order)
pet_id references Pet, delete cascades.
### Streak
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| pet_id | uuid | no |
| current_days | int | no |
| best_days | int | no |
| last_commit_date | date | yes |
pet_id references Pet, delete cascades.
### FocusSession
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| pet_id | uuid | no |
| phase | text | no |
| focus_minutes | int | no |
| break_minutes | int | no |
| started_at | timestamp | no |
| phase_ends_at | timestamp | no |
Index: pet_id, started_at (query served: find the latest session)
pet_id references Pet, delete cascades.
### Achievement
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| pet_id | uuid | no |
| code | text | no |
| unlocked_at | timestamp | no |
pet_id references Pet, delete cascades.
### Comment
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| pet_id | uuid | no |
| text | text | no |
| source | text | no |
| created_at | timestamp | no |
pet_id references Pet, delete cascades.
### PetCard
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| name | text | no |
| species | text | no |
| level | int | no |
| exported_at | timestamp | no |
### Skin
| Field | Type | Null |
|---|---|---|
| id (PK) | uuid | no |
| name | text | no |
| frames | json | no |
## Game rules (Chill)
| Event | Health | XP |
|---|---|---|
| command_ok | +0 | 0 |
| command_failed | -2 | 0 |
| syntax_error | -4 | 0 |
| test_failed | -6 | 0 |
| test_passed | +8 | 10 |
| commit | +6 | 8 |
| force_push | -10 | 0 |
- New cat: health 80, XP 0
- Away: -5 health per full day
- Revive: passing test or commit sets health to 30
- syntax_error means a mistyped command (exit 127); other failures count as command_failed
- Streak bonus: first commit of a consecutive day adds 2 XP per streak day, at most 10
## ER diagram
```mermaid
erDiagram
  Pet ||--o{ Event : has
  Pet ||--o{ Streak : has
  Pet ||--o{ FocusSession : has
  Pet ||--o{ Achievement : has
  Pet ||--o{ Comment : has
  PetCard
  Skin
```
## State machines
### Pet
| From | Event | To | Guard |
|---|---|---|---|
| awake | health_depleted | fainted | health == 0 |
| fainted | test_passed | awake | health set to 30 |
| fainted | commit | awake | health set to 30 |
Any transition not listed is illegal.
```mermaid
stateDiagram-v2
  [*] --> awake
  awake --> fainted: health_depleted
  fainted --> awake: test_passed
  fainted --> awake: commit
```
### FocusSession
| From | Event | To | Guard |
|---|---|---|---|
| focusing | timer_elapsed | on_break | now >= phase_ends_at |
| on_break | timer_elapsed | done | now >= phase_ends_at |
| focusing | cancel | cancelled | user asked |
| on_break | cancel | cancelled | user asked |
Any transition not listed is illegal.
```mermaid
stateDiagram-v2
  [*] --> focusing
  focusing --> on_break: timer_elapsed
  on_break --> done: timer_elapsed
  focusing --> cancelled: cancel
  on_break --> cancelled: cancel
```
## Domain function contracts
- `classifyCommand(command: string, exitCode: int) -> EventKind | null` : Command text is inspected in memory and discarded. Exit 130 (Ctrl-C) gives null.
- `applyEvent(pet: Pet, kind: EventKind, now: Timestamp) -> Pet` : Health clamped 0..100. Fainted pets ignore everything except test_passed and commit.
- `applyAbsence(pet: Pet, now: Timestamp) -> Pet` : Lose 5 health per full 24h since last_seen_at; may faint.
- `moodOf(pet: Pet) -> 'happy' | 'okay' | 'sad' | 'fainted'` : happy >= 70, okay >= 35, sad >= 1, fainted at 0.
- `levelOf(xp: int) -> int` : 1 + floor(xp / 100).
- `updateStreak(streak: Streak, commitDate: Date) -> Streak` : Same day unchanged, next day +1, gap resets to 1; local dates.
- `advanceFocus(session: FocusSession, now: Timestamp) -> FocusSession` : Defaults 25 focus / 5 break.
- `breakNag(activeSince: Timestamp, now: Timestamp) -> Nag | null` : Nag after 90 minutes of continuous activity, or between 00:00 and 05:00 local.
- `maskSecrets(text: string) -> string` : Runs before any model call.
## Traceability
| Feature | Entities | Functions |
|---|---|---|
| FEAT-001 | Event | classifyCommand |
| FEAT-002 | Pet, Event | applyEvent, applyAbsence, moodOf, levelOf |
| FEAT-003 | Pet | moodOf |
| FEAT-004 | Event, Streak | classifyCommand, applyEvent, updateStreak |
| FEAT-005 | FocusSession | advanceFocus, breakNag |
| FEAT-006 | Pet, Achievement | - |
| FEAT-007 | Event, Comment | maskSecrets |
| FEAT-008 | Pet | - |
| FEAT-009 | Event, Streak | - |
| FEAT-010 | Pet, PetCard | - |
| FEAT-011 | Skin | - |
