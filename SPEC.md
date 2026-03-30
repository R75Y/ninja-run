# Ninja Run — Game Design Specification

---

## Overview

Top-down stealth-action game built with Phaser.js. The player is a ninja infiltrating a 3-floor building, eliminating guards with a sword, finding a randomly placed key, and cracking open the vault.

---

## Core Goal

- Enter the building
- Clear all guards on each floor to unlock the next floor
- Find the key (randomly placed on one of the 3 floors each run)
- Reach the vault and use the key to win

---

## Map & Structure

### Exterior
- The game starts **outside the building**
- Player walks up to the building entrance to enter
- Building entrance is clearly visible (a door on the exterior facade)

### Building — 3 Floors
- Player enters on **Floor 1**
- Each floor is a **multi-room layout** with corridors connecting rooms
- A **staircase** at the end of each floor leads to the next
- The staircase is **locked** until all guards on that floor are eliminated
- Floor layout is **static** (same rooms every run) but the **key location is random**

### Key Placement
- The key spawns in **one random room** across all 3 floors — a different location every run
- The player does not know which floor or room the key is in — they must explore
- A **subtle visual indicator** (glow/sparkle) appears in the room once the player enters it and the key is present
- The key can only be picked up once the player walks over it

### Vault
- Located on **Floor 3**, in a dedicated vault room at the end
- The vault door is locked until the player **has the key**
- Walking up to the vault door with the key triggers the win condition

---

## Player

### Movement
- **WASD** or **Arrow Keys** to move in 8 directions (top-down)
- Player faces the direction of movement
- Movement speed: moderate (not too fast, not too slow)

### Weapon — Sword
- Player holds a sword at all times (visible on sprite)
- **Spacebar** or **Left Click** to perform a sword slash
- Slash has a **short-range arc** in the direction the player is facing
- Slash hits all guards within the arc range
- Short cooldown between slashes (~0.4 seconds)

### Player Health
- Player has **5 HP**
- Displayed as a **heart bar** in the HUD (top-left)
- Guards deal **1 damage** on contact (melee hit)
- Player flashes red briefly when hit (brief invincibility window ~0.8 seconds)
- If HP reaches 0 → **Game Over screen**, option to restart from Floor 1

### Player Death
- Death animation plays
- Game Over screen shows: score (guards killed), floor reached, "Try Again" button

---

## Guards

### Guard Health Bar
- Each guard has a **health bar displayed above their sprite**
- Health bar shrinks as the guard takes damage
- Colors: green (full) → yellow (half) → red (low)
- Bar disappears when guard dies

### Guard HP by Floor
| Floor | Guard HP | Hits to Kill |
|-------|----------|-------------|
| 1     | 1        | 1 hit        |
| 2     | 2        | 2 hits       |
| 3     | 3        | 3 hits       |

### Guard AI States
1. **Patrol** — guard walks between 2 fixed waypoints on a loop
2. **Alert** — guard spotted player (enters alert state, shown by "!" indicator above head)
3. **Chase** — guard runs toward player
4. **Attack** — guard is within melee range, deals damage every ~1 second
5. **Dead** — death animation plays, guard removed, health bar disappears

### Guard Detection
- Detection radius: a **cone of vision** in front of the guard
- If player enters cone → guard goes Alert → Chase
- If player hides behind a wall (line of sight blocked) and guard loses player for 3 seconds → guard returns to patrol
- Guards on higher floors have **wider vision cones** and **faster movement**

### Guard Stats by Floor
| Floor | HP | Speed | Vision Cone | Guard Count |
|-------|----|-------|-------------|-------------|
| 1     | 1  | Slow  | Narrow      | 3–4         |
| 2     | 2  | Medium| Medium      | 5–6         |
| 3     | 3  | Fast  | Wide        | 7–8         |

### Floor Clear Condition
- All guards on the current floor must be **eliminated**
- Once last guard dies → staircase unlocks (visual: door opens, text "Floor Cleared!")
- Player must walk to the staircase to proceed to next floor

---

## Floors — Layout Details

### Floor 1 — Easy
- **4 rooms** + connecting corridors
- 3–4 guards, all patrolling slowly
- Simple patrol routes (back and forth in a single room)
- No guard clusters (guards don't see each other)

### Floor 2 — Medium
- **5 rooms** + connecting corridors
- 5–6 guards, some patrolling in overlapping areas
- Some guards patrol corridors (not just rooms)
- Two guards may patrol in sync creating dangerous timing windows

### Floor 3 — Hard
- **6 rooms** + connecting corridors + vault room
- 7–8 guards, fast movement, wide vision
- Guards patrol in pairs (if one sees the player, the other may hear the commotion and join)
- Vault room is guarded by 2 guards

---

## HUD (Heads-Up Display)

### Top-Left
- **Heart bar**: player HP (5 hearts, hearts go dark when lost)
- **Floor indicator**: "Floor 1 / 2 / 3"

### Top-Right
- **Guard counter**: "Guards Remaining: X"
- **Key icon**: grayed out until collected, lights up when player has the key

### Center (temporary pop-ups)
- "Floor Cleared!" — when all guards eliminated
- "Key Found!" — when player picks up the key
- "Vault Unlocked!" — when player reaches vault with key

---

## Win / Lose Conditions

### Win
- Player reaches vault door **while holding the key**
- Win screen shows: time taken, guards killed, floor key was found on
- Option: "Play Again" (new random key location)

### Lose
- Player HP reaches 0
- Game Over screen: floor reached, guards killed, "Try Again"

---

## Assets Used (from Legacy Collection)

| Asset | Used For |
|-------|----------|
| `top-down-dungeon-enemy-robot` | Guard sprites (walk all directions, 4 frames) |
| `Top-Down-16-bit-fantasy / Guy` | Player sprite (walk all directions) |
| `top-down-dungeon-sci-fi` tileset | Floor & wall tiles for all 3 floors |
| `Misc/EnemyDeath` spritesheet | Guard death effect (8 frames, 48×48) |
| `Misc/Hit` spritesheet | Sword hit flash effect (3 frames) |
| `Misc/Dagger` | Player sword weapon icon in HUD |
| `Misc/gems` spritesheet | Key item (animated gem) |

---

## Technical Notes

- **Engine**: Phaser 3 (CDN, no build step required)
- **Physics**: Arcade Physics (top-down, gravity = 0)
- **Tile size**: 16×16 native, scaled 3× on screen (48×48 display)
- **Canvas**: 800×576
- **Camera**: follows player with slight lerp, bounded to map edges
- **Scenes**: PreloadScene → MenuScene → GameScene (Floor 1–3) → WinScene / GameOverScene
- **Random key**: `Phaser.Math.RND.pick(keySpawnPoints)` — new seed each run

---

## Milestones

1. **M1** — Tilemap rendering + player movement + collision
2. **M2** — Sword attack + guard health bar + guard death
3. **M3** — Guard AI (patrol, detect, chase, attack)
4. **M4** — Floor 1 complete (rooms, guards, staircase unlock)
5. **M5** — Floor 2 + Floor 3
6. **M6** — Key random spawn + vault win condition
7. **M7** — HUD, menus, win/lose screens, polish
