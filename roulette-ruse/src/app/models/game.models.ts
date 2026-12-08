// TypeScript interfaces and types that describe all of the game's data.
// Keeping the data "shape" in one file (a model) separates it from the pages that display it,
// following the separation-of-concerns idea from the Angular lectures.

// The 12 item types. A string union type means only these exact strings are allowed.
export type ItemType =
  | 'bandage'
  | 'magnifier'
  | 'sensor'
  | 'lasso'
  | 'inverter'
  | 'pliers'
  | 'lighter'
  | 'handcuffs'
  | 'revive'
  | 'shield'
  | 'absorber'
  | 'cash';

// One bullet in the gun. "lit" is set by the Lighter and doubles a live bullet's damage.
export interface Bullet {
  live: boolean;
  lit: boolean;
  inverted?: boolean; // flipped by an Inverter (an odd number of times), so it was loaded as the opposite of "live". Shown once revealed.
}

// Numbers the game keeps per player so the Records page can show stats after the match
export interface PlayerStats {
  shotsFired: number;
  livesHitOnOthers: number; // live bullets fired at someone else that did damage
  damageTaken: number;
  itemsUsed: number;
}

export interface Player {
  id: number; // seat number 0-3, also the turn order (clockwise)
  name: string;
  isBot: boolean;
  hp: number;
  alive: boolean;
  items: ItemType[];
  shield: boolean; // Shield is up (blocks one non-lit live hit this round)
  absorber?: boolean; // Absorber is active: the next bullet shot at this player is absorbed (live = heal). Ends when their turn comes back or the round ends.
  reviveArmed: boolean; // Revive potion is active for this round
  reviveUsedThisRound: boolean; // only 1 revive per round
  arrestedThisRound: boolean; // cannot be handcuffed twice in one round
  skipNext: boolean; // handcuffed: skips their next turn
  stats: PlayerStats;
}

// One line said by the dealer. "kind" picks the color/icon used in the dealer log.
export type LogKind = 'info' | 'round' | 'live' | 'blank' | 'item' | 'danger' | 'win';

export interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

// A big temporary message across the table (extra turn, starts next round, etc.)
export interface Banner {
  id: number;
  text: string;
  kind: 'extra' | 'next-round' | 'round' | 'sudden' | 'skip';
}

// The rule settings copied into a game when it starts, so changing Settings mid-game
// does not change a game that is already being played (or a saved game).
export interface GameConfig {
  maxHp: number;
  minBullets: number;
  maxBullets: number;
  minItems: number;
  maxItems: number;
  holdLimit: number;
  roundLimit: number;
  enabledItems: ItemType[];
}

// One seat chosen on the Setup page
export interface Seat {
  name: string;
  isBot: boolean;
}

// Everything needed to draw (and resume) a game. It is plain data with no functions,
// so it can be turned into a JSON string and saved to device storage.
export interface GameState {
  id: string;
  startedAt: number; // Date.now() when the game began
  mode: 'single' | 'multi';
  config: GameConfig;
  players: Player[];
  gun: Bullet[]; // gun[0] is the current (next to fire) bullet
  fired: Bullet[]; // bullets revealed this round (fired or removed by Pliers), shown to everyone
  round: number;
  roundLive: number; // live count announced when the gun was loaded
  roundBlank: number; // blank count announced when the gun was loaded
  loadedCount: number; // bullets loaded at the start of the round
  suddenDeath: boolean;
  currentIndex: number; // seat whose turn it is
  phase: 'playing' | 'over';
  winnerId: number | null;
  log: LogEntry[];
  nextId: number; // counter for unique log/banner ids
  banner: Banner | null;
  itemUsage: Partial<Record<ItemType, number>>; // how many times each item was used this game
}

// What happened when a bullet was fired. The game page uses this for sounds, vibration and animation.
export interface ShotResult {
  live: boolean;
  lit: boolean;
  targetId: number;
  selfShot: boolean;
  damage: number;
  blocked: boolean; // Shield stopped it
  absorbed: boolean; // Absorber took the bullet
  healed: number; // HP gained from an absorbed live bullet
  revived: boolean;
  eliminated: boolean;
  extraTurn: boolean;
  roundOver: boolean;
  gameOver: boolean;
}

// What happened when an item was used
export interface ItemResult {
  ok: boolean;
  message: string; // public message, or the reason it could not be used
  privateMessage?: string; // only for the user (Magnifying glass / Metal sensor)
  roundOver?: boolean;
}

// Extra choices some items need (who to handcuff, what to steal)
export interface ItemOptions {
  targetId?: number;
  stealIndex?: number;
}

// All user settings. Saved to device storage as one JSON string.
export interface Settings {
  maxHp: number;
  minBullets: number;
  maxBullets: number;
  minItems: number;
  maxItems: number;
  holdLimit: number;
  roundLimit: number;
  enabledItems: Record<ItemType, boolean>;
  playerNames: string[];
  vibration: boolean;
  sound: boolean;
  colorBlind: boolean;
  theme: 'dark' | 'light' | 'contrast';
}

// One finished game, saved in the match history (Records tab)
export interface MatchRecord {
  id: string;
  date: number;
  mode: 'single' | 'multi';
  rounds: number;
  suddenDeath: boolean;
  winnerName: string;
  winnerIsBot: boolean;
  players: {
    name: string;
    isBot: boolean;
    won: boolean;
    hpLeft: number;
    stats: PlayerStats;
  }[];
  itemUsage: Partial<Record<ItemType, number>>;
}
