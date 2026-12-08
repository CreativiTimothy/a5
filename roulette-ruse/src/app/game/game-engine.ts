import {
  Banner,
  Bullet,
  GameConfig,
  GameState,
  ItemOptions,
  ItemResult,
  ItemType,
  LogKind,
  Player,
  Seat,
  ShotResult,
} from '../models/game.models';
import { ITEMS } from '../models/items.data';

/*
  The rules of Roulette Ruse, written as plain TypeScript with no Angular code.
  Pages and services call these methods; they never change the game state themselves.
  Keeping the rules separate from the UI (separation of concerns) means they can be
  unit tested on their own and the pages stay small.

  Every method changes the GameState object it is given. The GameService passes in a
  copy of the state and then hands the new copy to Angular, so the screen updates.
*/

// A random number generator: returns a number from 0 (inclusive) to 1 (exclusive), like Math.random.
// Tests pass in a fake one so the "random" results are predictable.
export type Rng = () => number;

// Only the most recent dealer lines are kept so saved games stay small
const MAX_LOG = 150;

// Turns 1 into "1st", 2 into "2nd", and so on (used by the Metal Sensor)
export function ordinal(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) {
    return `${n}th`;
  }
  const endings: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };
  return `${n}${endings[n % 10] ?? 'th'}`;
}

export class GameEngine {
  constructor(private rng: Rng = Math.random) {}

  // Random whole number from min to max (both included)
  randInt(min: number, max: number): number {
    return min + Math.floor(this.rng() * (max - min + 1));
  }

  // Random element of an array
  pick<T>(list: T[]): T {
    return list[Math.floor(this.rng() * list.length)];
  }

  // Creates a brand new game and loads the first round
  createGame(config: GameConfig, seats: Seat[], mode: 'single' | 'multi'): GameState {
    const players: Player[] = seats.map((seat, index) => ({
      id: index,
      name: seat.name,
      isBot: seat.isBot,
      hp: config.maxHp,
      alive: true,
      items: [],
      shield: false,
      absorber: false,
      reviveArmed: false,
      reviveUsedThisRound: false,
      arrestedThisRound: false,
      skipNext: false,
      stats: { shotsFired: 0, livesHitOnOthers: 0, damageTaken: 0, itemsUsed: 0 },
    }));

    const state: GameState = {
      id: `${Date.now()}-${Math.floor(this.rng() * 100000)}`,
      startedAt: Date.now(),
      mode,
      config,
      players,
      gun: [],
      fired: [],
      round: 0,
      roundLive: 0,
      roundBlank: 0,
      loadedCount: 0,
      suddenDeath: false,
      currentIndex: this.randInt(0, players.length - 1), // a random player starts first
      phase: 'playing',
      winnerId: null,
      log: [],
      nextId: 1,
      banner: null,
      itemUsage: {},
    };

    this.say(state, `Welcome to Roulette Ruse. ${players.map((p) => p.name).join(', ')} take their seats.`, 'info');
    this.say(state, `${players[state.currentIndex].name} was picked at random to go first.`, 'info');
    this.startRound(state);
    return state;
  }

  // Loads the gun, deals items and resets the "this round" effects
  startRound(state: GameState, starterBanner?: string): void {
    state.round++;
    const config = state.config;

    // After the round limit, every round is sudden death: a live hit does max HP damage
    let suddenStarted = false;
    if (!state.suddenDeath && state.round > config.roundLimit) {
      state.suddenDeath = true;
      suddenStarted = true;
    }

    // Shield, Absorber, Revive and arrests only last for one round
    for (const p of state.players) {
      if (p.absorber) {
        this.say(state, `${p.name}'s Absorber wears off at the end of the round.`, 'item');
      }
      p.absorber = false;
      p.shield = false;
      p.reviveArmed = false;
      p.reviveUsedThisRound = false;
      p.arrestedThisRound = false;
    }

    // Load a random number of bullets; each one has a 50% chance to be live
    const count = this.randInt(config.minBullets, config.maxBullets);
    state.gun = [];
    for (let i = 0; i < count; i++) {
      state.gun.push({ live: this.rng() < 0.5, lit: false });
    }
    state.fired = [];
    state.loadedCount = count;
    state.roundLive = state.gun.filter((b) => b.live).length;
    state.roundBlank = count - state.roundLive;

    const roundName = state.suddenDeath ? `Round ${state.round} (Sudden Death)` : `Round ${state.round}`;
    this.say(state, `${roundName}. The dealer loads ${count} bullets: ${state.roundLive} live and ${state.roundBlank} blank, in a secret order.`, 'round');
    if (suddenStarted) {
      this.say(state, 'SUDDEN DEATH! From now on, a single live bullet does maximum damage.', 'danger');
    }

    // Every living player is dealt the same number of items (each item can be different)
    const itemCount = this.randInt(config.minItems, config.maxItems);
    if (itemCount > 0) {
      for (const p of this.alivePlayers(state)) {
        this.dealItems(state, p, itemCount);
      }
      this.say(state, `The dealer hands out up to ${itemCount} item${itemCount === 1 ? '' : 's'} to each player.`, 'item');
    }

    // Make sure the player whose turn it is can actually play (not knocked out or handcuffed)
    this.settleTurn(state);

    if (suddenStarted) {
      this.setBanner(state, 'SUDDEN DEATH', 'sudden');
    } else if (starterBanner) {
      this.setBanner(state, starterBanner, 'next-round');
    } else {
      this.setBanner(state, roundName, 'round');
    }
    this.say(state, `It is ${this.current(state).name}'s turn.`, 'info');
  }

  // Gives a player up to "count" random items, stopping once they hold the limit
  dealItems(state: GameState, player: Player, count: number): ItemType[] {
    const pool = this.itemPool(state, player);
    const dealt: ItemType[] = [];
    if (pool.length === 0) {
      return dealt;
    }
    for (let i = 0; i < count; i++) {
      if (player.items.length >= state.config.holdLimit) {
        break; // extra items are not given once the hand is full
      }
      const item = this.pick(pool);
      player.items.push(item);
      dealt.push(item);
    }
    return dealt;
  }

  // Items this player can be dealt: the enabled items, minus "information" items for bots
  itemPool(state: GameState, player: Player): ItemType[] {
    return state.config.enabledItems.filter((type) => !player.isBot || ITEMS[type].botAllowed);
  }

  current(state: GameState): Player {
    return state.players[state.currentIndex];
  }

  alivePlayers(state: GameState): Player[] {
    return state.players.filter((p) => p.alive);
  }

  // Living players other than the given one
  opponents(state: GameState, player: Player): Player[] {
    return state.players.filter((p) => p.alive && p.id !== player.id);
  }

  // Players who can be handcuffed by this player right now
  handcuffTargets(state: GameState, player: Player): Player[] {
    return this.opponents(state, player).filter((p) => !p.arrestedThisRound);
  }

  // Players who have at least one item (other than a Lasso) that can be stolen
  lassoTargets(state: GameState, player: Player): Player[] {
    return this.opponents(state, player).filter((p) => p.items.some((item) => item !== 'lasso'));
  }

  /*
    Returns null if the player can use this item right now,
    or a short reason why not (shown on the disabled item button).
  */
  whyCannotUse(state: GameState, player: Player, type: ItemType): string | null {
    const bullet = state.gun[0];
    switch (type) {
      case 'bandage':
        return player.hp >= state.config.maxHp ? 'Already at full HP' : null;
      case 'lasso':
        return this.lassoTargets(state, player).length === 0 ? 'Nothing to steal' : null;
      case 'lighter':
        return bullet && bullet.lit ? 'Bullet is already lit' : null;
      case 'handcuffs':
        return this.handcuffTargets(state, player).length === 0 ? 'Everyone was arrested this round' : null;
      case 'revive':
        return player.reviveUsedThisRound ? 'Only 1 revive per round' : null;
      case 'shield':
        return player.shield ? 'Shield is already up' : null;
      case 'absorber':
        return player.absorber ? 'Absorber is already active' : null;
      case 'cash':
        // every item in your hand must be Cash, so holding 2+ Cash never gets you stuck
        return player.items.some((item) => item !== 'cash') ? 'Cash must be your only kind of item' : null;
      default:
        return null; // magnifier, sensor, inverter, pliers always work while the gun has bullets
    }
  }

  // The current player uses the item at itemIndex in their hand
  useItem(state: GameState, itemIndex: number, options: ItemOptions = {}): ItemResult {
    if (state.phase !== 'playing') {
      return { ok: false, message: 'The game is over.' };
    }
    const player = this.current(state);
    const type = player.items[itemIndex];
    if (!type) {
      return { ok: false, message: 'That item is not in your hand.' };
    }
    const reason = this.whyCannotUse(state, player, type);
    if (reason) {
      return { ok: false, message: reason };
    }

    // Check the chosen target before anything changes
    const target = options.targetId !== undefined ? state.players[options.targetId] : undefined;
    if (type === 'handcuffs' && (!target || !this.handcuffTargets(state, player).includes(target))) {
      return { ok: false, message: 'Pick someone who can be handcuffed.' };
    }
    if (type === 'lasso') {
      const stolen = target && options.stealIndex !== undefined ? target.items[options.stealIndex] : undefined;
      if (!target || !target.alive || target.id === player.id || !stolen || stolen === 'lasso') {
        return { ok: false, message: 'Pick an item to steal (not a Lasso).' };
      }
    }

    // The item is used up
    player.items.splice(itemIndex, 1);
    player.stats.itemsUsed++;
    state.itemUsage[type] = (state.itemUsage[type] ?? 0) + 1;
    const name = player.name;
    const bullet = state.gun[0];
    let result: ItemResult;

    switch (type) {
      case 'bandage':
        player.hp = Math.min(state.config.maxHp, player.hp + 1);
        result = { ok: true, message: `${name} uses a Bandage and heals to ${player.hp} HP.` };
        break;
      case 'magnifier':
        result = {
          ok: true,
          message: `${name} peeks at the current bullet with a Magnifying Glass.`,
          privateMessage: `The current bullet is ${bullet.live ? 'LIVE' : 'BLANK'}.`,
        };
        break;
      case 'sensor': {
        const slot = this.randInt(0, state.gun.length - 1);
        result = {
          ok: true,
          message: `${name} sweeps the gun with a Metal Sensor.`,
          privateMessage: `The ${ordinal(slot + 1)} bullet (counting the current one as 1st) is ${state.gun[slot].live ? 'LIVE' : 'BLANK'}.`,
        };
        break;
      }
      case 'lasso': {
        const victim = target as Player;
        const [stolen] = victim.items.splice(options.stealIndex as number, 1);
        player.items.push(stolen);
        result = { ok: true, message: `${name} lassos ${victim.name}'s ${ITEMS[stolen].name}!` };
        break;
      }
      case 'inverter':
        bullet.live = !bullet.live; // stays lit if it was lit
        bullet.inverted = !bullet.inverted; // inverting twice puts it back to how it was loaded
        result = { ok: true, message: `${name} uses the Inverter. The current bullet has been flipped... but nobody knows to what.` };
        break;
      case 'pliers': {
        const removed = state.gun.shift() as Bullet;
        state.fired.push(removed);
        result = {
          ok: true,
          message: `${name} pulls the current bullet out with Pliers. It was ${removed.live ? 'LIVE' : 'BLANK'}.${this.flipNote(removed)}`,
        };
        if (state.gun.length === 0) {
          // Removing the last bullet ends the round, and this player starts the next one
          this.say(state, result.message, 'item');
          this.say(state, `That was the last bullet. ${name} starts the next round.`, 'round');
          this.startRound(state, `${name} starts Round ${state.round + 1}!`);
          return { ...result, roundOver: true };
        }
        break;
      }
      case 'lighter':
        bullet.lit = true;
        result = { ok: true, message: `${name} heats the gun with a Lighter. If the current bullet is live, it does double damage!` };
        break;
      case 'handcuffs': {
        const prisoner = target as Player;
        prisoner.skipNext = true;
        prisoner.arrestedThisRound = true;
        result = { ok: true, message: `${name} handcuffs ${prisoner.name}. They will skip their next turn.` };
        break;
      }
      case 'revive':
        player.reviveArmed = true;
        player.reviveUsedThisRound = true;
        result = { ok: true, message: `${name} drinks a Revive Potion. If they drop to 0 HP this round, they come back with 2 HP.` };
        break;
      case 'shield':
        player.shield = true;
        result = { ok: true, message: `${name} raises a Shield. It blocks the next live hit on them this round.` };
        break;
      case 'absorber':
        player.absorber = true;
        result = {
          ok: true,
          message: `${name} switches on an Absorber. The next bullet shot at them is absorbed, and a live one heals them, until their next turn or the end of the round.`,
        };
        break;
      case 'cash': {
        const bought = this.dealItems(state, player, 2);
        const list = bought.length ? bought.map((t) => ITEMS[t].name).join(' and ') : 'nothing (no items can be dealt)';
        result = { ok: true, message: `${name} pays the dealer with Cash and gets ${list}.` };
        break;
      }
    }

    this.say(state, result.message, 'item');
    return result;
  }

  // Extra dealer text for a revealed bullet that an Inverter flipped: tells everyone how it was loaded
  private flipNote(bullet: Bullet): string {
    return bullet.inverted ? ` It had been flipped by an Inverter (it was loaded ${bullet.live ? 'BLANK' : 'LIVE'}).` : '';
  }

  // The current player fires the current bullet at targetId (which can be themself)
  shoot(state: GameState, targetId: number): ShotResult {
    const shooter = this.current(state);
    const target = state.players[targetId];
    const bullet = state.gun.shift() as Bullet;
    state.fired.push(bullet);
    shooter.stats.shotsFired++;

    const selfShot = target.id === shooter.id;
    const flipped = this.flipNote(bullet); // reveals an Inverter flip, if there was one
    const aim = selfShot ? `${shooter.name} points the gun at themself` : `${shooter.name} shoots at ${target.name}`;
    const result: ShotResult = {
      live: bullet.live,
      lit: bullet.lit,
      targetId,
      selfShot,
      damage: 0,
      blocked: false,
      absorbed: false,
      healed: 0,
      revived: false,
      eliminated: false,
      extraTurn: false,
      roundOver: false,
      gameOver: false,
    };

    if (target.absorber) {
      // The Absorber takes any bullet (before a Shield). Live heals 1 (2 if lit); blank just uses it up.
      target.absorber = false;
      result.absorbed = true;
      if (bullet.live) {
        const before = target.hp;
        target.hp = Math.min(state.config.maxHp, target.hp + (bullet.lit ? 2 : 1));
        result.healed = target.hp - before;
        this.say(state, `${aim}... BANG! A live bullet, but ${target.name}'s Absorber soaks it up and heals ${result.healed} HP.${flipped}`, 'live');
      } else {
        this.say(state, `${aim}... click. A blank, but it still uses up ${target.name}'s Absorber.${flipped}`, 'blank');
        result.extraTurn = selfShot; // still a blank, so a blank at yourself still gives another turn
      }
    } else if (!bullet.live) {
      this.say(state, `${aim}... click. It was a blank.${flipped}`, 'blank');
      // Only a blank at yourself earns another turn
      result.extraTurn = selfShot;
    } else if (target.shield && !bullet.lit) {
      target.shield = false;
      result.blocked = true;
      this.say(state, `${aim}... BANG! A live bullet, but ${target.name}'s Shield blocks it.${flipped}`, 'live');
    } else {
      // Sudden death: one live bullet does the maximum HP in damage. Otherwise 1, or 2 if lit.
      const damage = state.suddenDeath ? Math.max(state.config.maxHp, bullet.lit ? 2 : 1) : bullet.lit ? 2 : 1;
      const before = target.hp;
      target.hp = Math.max(0, target.hp - damage);
      result.damage = before - target.hp;
      target.stats.damageTaken += result.damage;
      if (!selfShot) {
        shooter.stats.livesHitOnOthers++;
      }
      const litText = bullet.lit ? ' The lit bullet burns through for double damage!' : '';
      this.say(state, `${aim}... BANG! A live bullet. ${target.name} loses ${result.damage} HP.${litText}${flipped}`, 'live');

      if (target.hp <= 0) {
        if (target.reviveArmed) {
          target.reviveArmed = false;
          target.hp = Math.min(2, state.config.maxHp);
          result.revived = true;
          this.say(state, `The Revive Potion kicks in! ${target.name} is back with ${target.hp} HP.`, 'item');
        } else {
          target.alive = false;
          target.items = [];
          target.shield = false;
          target.absorber = false;
          target.skipNext = false;
          result.eliminated = true;
          this.say(state, `${target.name} is knocked out!`, 'danger');
        }
      }
    }

    // Last player standing wins
    const alive = this.alivePlayers(state);
    if (alive.length <= 1) {
      state.phase = 'over';
      state.winnerId = alive.length === 1 ? alive[0].id : null;
      state.banner = null;
      result.gameOver = true;
      this.say(state, alive.length === 1 ? `${alive[0].name} is the last one standing and wins!` : 'Nobody is left standing.', 'win');
      return result;
    }

    if (!result.extraTurn) {
      this.advanceTurn(state);
    }

    if (state.gun.length === 0) {
      // Empty gun: the round is over. Turn order continues into the next round.
      result.roundOver = true;
      const starter = this.current(state);
      const starterBanner = result.extraTurn ? `${starter.name} starts Round ${state.round + 1} (extra turn)!` : undefined;
      if (result.extraTurn) {
        this.say(state, `That was the last bullet. Because of the extra turn, ${starter.name} starts the next round.`, 'round');
      }
      this.startRound(state, starterBanner);
    } else if (result.extraTurn) {
      this.setBanner(state, `${shooter.name} gets an extra turn!`, 'extra');
      this.say(state, `${shooter.name} survived their own shot and goes again.`, 'info');
    } else {
      this.say(state, `It is ${this.current(state).name}'s turn.`, 'info');
    }

    return result;
  }

  // Moves the turn to the next living player clockwise, skipping anyone who is handcuffed
  advanceTurn(state: GameState): void {
    const count = state.players.length;
    let index = state.currentIndex;
    // At most 2 laps: each handcuffed player is only skipped once, so this always finishes
    for (let step = 0; step < count * 2; step++) {
      index = (index + 1) % count;
      const p = state.players[index];
      if (!p.alive) {
        continue;
      }
      // The Absorber lasts until its owner's turn comes around again (even if that turn is skipped)
      if (p.absorber) {
        p.absorber = false;
        this.say(state, `${p.name}'s Absorber wears off.`, 'item');
      }
      if (p.skipNext) {
        p.skipNext = false;
        this.say(state, `${p.name} is handcuffed and skips this turn.`, 'item');
        this.setBanner(state, `${p.name} is handcuffed!`, 'skip');
        continue;
      }
      break;
    }
    state.currentIndex = index;
  }

  // Used at the start of a round: if the starting player can't play, move to the next one
  settleTurn(state: GameState): void {
    const p = this.current(state);
    if (!p.alive) {
      this.advanceTurn(state);
    } else if (p.skipNext) {
      p.skipNext = false;
      this.say(state, `${p.name} is handcuffed and skips this turn.`, 'item');
      this.advanceTurn(state);
    }
  }

  // Adds a line to the dealer log
  say(state: GameState, text: string, kind: LogKind): void {
    state.log.push({ id: state.nextId++, text, kind });
    if (state.log.length > MAX_LOG) {
      state.log.splice(0, state.log.length - MAX_LOG);
    }
  }

  setBanner(state: GameState, text: string, kind: Banner['kind']): void {
    state.banner = { id: state.nextId++, text, kind };
  }
}
