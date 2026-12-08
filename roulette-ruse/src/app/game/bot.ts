import { GameState, ItemOptions, Player } from '../models/game.models';
import { GameEngine, Rng } from './game-engine';

/*
  The "medium smart" bot. It does not remember anything between turns and uses no strategy:
  - Items: each turn it makes (hold limit / 2) attempts. If that is a .5 number, it randomly
    rounds down or up. On each attempt, the chance to use an item is
    (usable items it holds) / (hold limit), and it picks one of its usable items at random.
  - Shooting: it knows how many live and blank bullets are left (but not the order).
    If live >= blank it shoots a random other player (bot or human); otherwise it shoots itself.
*/

// How many times the bot rolls for an item this turn
export function botItemAttempts(holdLimit: number, rng: Rng = Math.random): number {
  const half = holdLimit / 2;
  if (Number.isInteger(half)) {
    return half;
  }
  return rng() < 0.5 ? Math.floor(half) : Math.ceil(half);
}

// Positions (in the bot's hand) of the items it can use right now
export function botUsableItems(engine: GameEngine, state: GameState, bot: Player): number[] {
  const usable: number[] = [];
  bot.items.forEach((type, index) => {
    if (engine.whyCannotUse(state, bot, type) === null) {
      usable.push(index);
    }
  });
  return usable;
}

// One item attempt. Returns which item to use (and its target), or null to skip this attempt.
export function botPickItem(
  engine: GameEngine,
  state: GameState,
  bot: Player,
  rng: Rng = Math.random,
): { index: number; options: ItemOptions } | null {
  const holdLimit = state.config.holdLimit;
  const usable = botUsableItems(engine, state, bot);
  if (holdLimit <= 0 || usable.length === 0) {
    return null;
  }
  const chance = usable.length / holdLimit;
  if (rng() >= chance) {
    return null;
  }
  const index = usable[Math.floor(rng() * usable.length)];
  const options: ItemOptions = {};
  if (bot.items[index] === 'handcuffs') {
    const targets = engine.handcuffTargets(state, bot);
    options.targetId = targets[Math.floor(rng() * targets.length)].id;
  }
  return { index, options };
}

// Who the bot shoots this turn
export function botPickTarget(engine: GameEngine, state: GameState, bot: Player, rng: Rng = Math.random): number {
  const live = state.gun.filter((b) => b.live).length;
  const blank = state.gun.length - live;
  if (live >= blank) {
    const others = engine.opponents(state, bot);
    return others[Math.floor(rng() * others.length)].id;
  }
  return bot.id;
}
