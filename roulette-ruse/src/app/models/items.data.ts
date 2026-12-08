import { ItemType, Settings } from './game.models';

// Information about each item: display name, ionicon name, short rule text, and flags.
export interface ItemInfo {
  type: ItemType;
  name: string;
  icon: string; // an ionicons icon name (https://ionic.io/ionicons)
  short: string; // one-line description shown on item cards
  rule: string; // full rule shown on the Rules page
  botAllowed: boolean; // bots do not remember information, so they never get "information" items
  privateReveal: boolean; // shows secret info to the user, so other players should look away
  needsTarget: boolean; // asks the user to pick another player
}

export const ITEMS: Record<ItemType, ItemInfo> = {
  bandage: {
    type: 'bandage',
    name: 'Bandage',
    icon: 'bandage',
    short: '+1 HP',
    rule: 'Heal 1 HP. You cannot heal above your maximum HP.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
  magnifier: {
    type: 'magnifier',
    name: 'Magnifying Glass',
    icon: 'search',
    short: 'Peek at the current bullet',
    rule: 'Secretly see whether the current bullet is live or blank. Only you see the answer.',
    botAllowed: false,
    privateReveal: true,
    needsTarget: false,
  },
  sensor: {
    type: 'sensor',
    name: 'Metal Sensor',
    icon: 'radio',
    short: 'Scan a random slot',
    rule: 'Secretly reveal one random bullet still in the gun, for example "The 2nd bullet is live."',
    botAllowed: false,
    privateReveal: true,
    needsTarget: false,
  },
  lasso: {
    type: 'lasso',
    name: 'Lasso',
    icon: 'hand-left',
    short: "Steal an opponent's item",
    rule: "Pick an opponent and take one of their items. You cannot steal another Lasso.",
    botAllowed: false,
    privateReveal: false,
    needsTarget: true,
  },
  inverter: {
    type: 'inverter',
    name: 'Inverter',
    icon: 'swap-vertical',
    short: 'Flip live ↔ blank',
    rule:
      'Flip the current bullet: live becomes blank and blank becomes live. Nobody is told what it was or what it is now. Once the bullet is fired (or pulled out), everyone sees how it was loaded, marked with the Inverter badge.',
    botAllowed: false,
    privateReveal: false,
    needsTarget: false,
  },
  pliers: {
    type: 'pliers',
    name: 'Pliers',
    icon: 'construct',
    short: 'Pull out the current bullet',
    rule: 'Remove the current bullet and show it to everyone. If it was the last bullet, you start the next round.',
    botAllowed: false,
    privateReveal: false,
    needsTarget: false,
  },
  lighter: {
    type: 'lighter',
    name: 'Lighter',
    icon: 'flame',
    short: 'Double damage',
    rule: 'Heat the current bullet. If it is (or becomes) live, it does 2 damage and goes through a Shield. A bullet cannot be lit twice.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
  handcuffs: {
    type: 'handcuffs',
    name: 'Handcuffs',
    icon: 'lock-closed',
    short: 'Make someone skip a turn',
    rule: 'Pick an opponent: they skip their next turn. The same person cannot be arrested twice in one round.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: true,
  },
  revive: {
    type: 'revive',
    name: 'Revive Potion',
    icon: 'flask',
    short: 'Come back at 2 HP',
    rule: 'Lasts this round. If you would drop to 0 HP, you come back with 2 HP instead. Only 1 per round.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
  shield: {
    type: 'shield',
    name: 'Shield',
    icon: 'shield',
    short: 'Block one hit',
    rule: 'Blocks the next live hit on you this round, even from yourself. Wears off at the end of the round. A lit bullet goes through.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
  absorber: {
    type: 'absorber',
    name: 'Absorber',
    icon: 'magnet',
    short: 'Turn a hit into healing',
    rule:
      'Absorbs the next bullet shot at you (by anyone, even yourself) until your next turn starts or the round ends, whichever comes first. A live bullet heals you 1 HP instead of hurting (2 HP if lit), up to your max HP. A blank does nothing but still uses up the Absorber. If you also have a Shield, the Absorber takes the bullet first.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
  cash: {
    type: 'cash',
    name: 'Cash',
    icon: 'cash',
    short: 'Buy 2 items',
    rule: 'Only usable when every item you hold is Cash (holding 2 or more Cash is fine). Spend 1 Cash and the dealer gives you 2 new items.',
    botAllowed: true,
    privateReveal: false,
    needsTarget: false,
  },
};

// The items in the order they are listed on the Rules and Settings pages
export const ITEM_TYPES: ItemType[] = Object.keys(ITEMS) as ItemType[];

// Minimum/maximum values allowed for each number setting
export const LIMITS = {
  maxHp: { min: 1, max: 10 },
  bullets: { min: 2, max: 10 },
  items: { min: 0, max: 10 },
  holdLimit: { min: 0, max: 10 },
  roundLimit: { min: 1, max: 20 },
};

export const DEFAULT_SETTINGS: Settings = {
  maxHp: 5,
  minBullets: 3,
  maxBullets: 6,
  minItems: 2,
  maxItems: 3,
  holdLimit: 6,
  roundLimit: 10,
  // Every item is enabled by default. Object.fromEntries builds { bandage: true, magnifier: true, ... }
  enabledItems: Object.fromEntries(ITEM_TYPES.map((t) => [t, true])) as Record<ItemType, boolean>,
  playerNames: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
  vibration: true,
  sound: true,
  colorBlind: false,
  theme: 'dark',
};
