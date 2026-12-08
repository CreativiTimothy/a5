import { GameConfig, GameState, ItemType } from '../models/game.models';
import { botItemAttempts, botPickItem, botPickTarget } from './bot';
import { GameEngine, ordinal } from './game-engine';

/*
  Unit tests for the game rules (run with "npm test").
  describe() groups tests, it() is one test, and expect(...) checks a result.
  The tricky item combinations are tested here so they don't have to be found by playing.
*/

const config: GameConfig = {
  maxHp: 5,
  minBullets: 3,
  maxBullets: 3,
  minItems: 0, // no random items, so each test controls exactly what players hold
  maxItems: 0,
  holdLimit: 6,
  roundLimit: 10,
  enabledItems: ['bandage', 'shield'],
};

// Makes a game with the given number of players, then replaces the gun with a known order
function setup(playerCount: number, gun: boolean[], overrides: Partial<GameConfig> = {}): { engine: GameEngine; state: GameState } {
  const engine = new GameEngine(() => 0); // rng always 0: randInt gives the minimum, pick gives the first
  const seats = Array.from({ length: playerCount }, (_, i) => ({ name: `P${i + 1}`, isBot: false }));
  const state = engine.createGame({ ...config, ...overrides }, seats, 'multi');
  state.gun = gun.map((live) => ({ live, lit: false }));
  state.currentIndex = 0;
  state.banner = null;
  return { engine, state };
}

function give(state: GameState, playerIndex: number, ...items: ItemType[]): void {
  state.players[playerIndex].items.push(...items);
}

describe('shooting', () => {
  it('a live bullet does 1 damage and passes the turn', () => {
    const { engine, state } = setup(2, [true, false]);
    const result = engine.shoot(state, 1);
    expect(result.damage).toBe(1);
    expect(state.players[1].hp).toBe(4);
    expect(state.currentIndex).toBe(1);
  });

  it('a blank at yourself gives an extra turn', () => {
    const { engine, state } = setup(2, [false, true]);
    const result = engine.shoot(state, 0);
    expect(result.extraTurn).toBe(true);
    expect(state.currentIndex).toBe(0);
    expect(state.banner?.kind).toBe('extra');
  });

  it('a blank at an opponent passes the turn', () => {
    const { engine, state } = setup(2, [false, true]);
    engine.shoot(state, 1);
    expect(state.currentIndex).toBe(1);
  });

  it('an extra turn on the last bullet means you start the next round', () => {
    const { engine, state } = setup(2, [false]);
    const result = engine.shoot(state, 0);
    expect(result.roundOver).toBe(true);
    expect(state.round).toBe(2);
    expect(state.currentIndex).toBe(0);
    expect(state.banner?.kind).toBe('next-round');
  });

  it('otherwise the next round continues the turn order', () => {
    const { engine, state } = setup(3, [false]);
    engine.shoot(state, 1); // P1 shoots P2 with a blank, last bullet
    expect(state.round).toBe(2);
    expect(state.currentIndex).toBe(1); // P2 starts the next round
  });
});

describe('items', () => {
  it('Lighter doubles damage, and the Inverter keeps it lit', () => {
    const { engine, state } = setup(2, [false, true]);
    give(state, 0, 'lighter', 'inverter');
    engine.useItem(state, 0); // light the blank
    engine.useItem(state, 0); // invert it to live
    const result = engine.shoot(state, 1);
    expect(result.live).toBe(true);
    expect(result.damage).toBe(2);
  });

  it('cannot light a bullet twice', () => {
    const { engine, state } = setup(2, [true, true]);
    give(state, 0, 'lighter', 'lighter');
    expect(engine.useItem(state, 0).ok).toBe(true);
    expect(engine.useItem(state, 0).ok).toBe(false);
  });

  it('Shield blocks a normal live hit but not a lit one', () => {
    const { engine, state } = setup(2, [true, true, true]);
    state.players[1].shield = true;
    const blocked = engine.shoot(state, 1);
    expect(blocked.blocked).toBe(true);
    expect(state.players[1].hp).toBe(5);

    state.currentIndex = 0;
    state.players[1].shield = true;
    give(state, 0, 'lighter');
    engine.useItem(state, 0);
    const burned = engine.shoot(state, 1);
    expect(burned.blocked).toBe(false);
    expect(state.players[1].hp).toBe(3);
  });

  it('Revive brings a player back at 2 HP once', () => {
    const { engine, state } = setup(2, [true, true, true]);
    state.players[1].hp = 1;
    give(state, 1, 'revive');
    state.currentIndex = 1;
    engine.useItem(state, 0);
    state.currentIndex = 0;
    const result = engine.shoot(state, 1);
    expect(result.revived).toBe(true);
    expect(state.players[1].hp).toBe(2);
    expect(state.players[1].alive).toBe(true);
  });

  it('Handcuffs make the chosen player skip their next turn, once per round', () => {
    const { engine, state } = setup(3, [false, false, false]);
    give(state, 0, 'handcuffs', 'handcuffs');
    expect(engine.useItem(state, 0, { targetId: 1 }).ok).toBe(true);
    expect(engine.useItem(state, 0, { targetId: 1 }).ok).toBe(false); // already arrested this round
    engine.shoot(state, 2); // blank at P3: turn passes, P2 is skipped
    expect(state.currentIndex).toBe(2);
  });

  it('Pliers on the last bullet lets the user start the next round', () => {
    const { engine, state } = setup(2, [true]);
    give(state, 0, 'pliers');
    const result = engine.useItem(state, 0);
    expect(result.roundOver).toBe(true);
    expect(state.round).toBe(2);
    expect(state.currentIndex).toBe(0);
  });

  it('Cash only works when it is the only item, and gives 2 items', () => {
    const { engine, state } = setup(2, [true]);
    give(state, 0, 'cash', 'bandage');
    expect(engine.whyCannotUse(state, state.players[0], 'cash')).not.toBeNull();
    state.players[0].items = ['cash'];
    engine.useItem(state, 0);
    expect(state.players[0].items.length).toBe(2);
  });

  it('Cash still works when every held item is Cash, and spends only 1', () => {
    const { engine, state } = setup(2, [true], { enabledItems: ['bandage'] });
    give(state, 0, 'cash', 'cash', 'cash');
    expect(engine.whyCannotUse(state, state.players[0], 'cash')).toBeNull();
    expect(engine.useItem(state, 0).ok).toBe(true);
    expect(state.players[0].items).toEqual(['cash', 'cash', 'bandage', 'bandage']);
  });

  it('an inverted bullet is marked when revealed, and the log says how it was loaded', () => {
    const { engine, state } = setup(2, [true, true]);
    give(state, 0, 'inverter');
    engine.useItem(state, 0); // live becomes blank
    engine.shoot(state, 1);
    expect(state.fired[0]).toEqual({ live: false, lit: false, inverted: true });
    expect(state.log.at(-2)?.text).toContain('it was loaded LIVE');
  });

  it('inverting the same bullet twice cancels the Inverter mark', () => {
    const { engine, state } = setup(2, [true, true]);
    give(state, 0, 'inverter', 'inverter', 'pliers');
    engine.useItem(state, 0);
    engine.useItem(state, 0);
    engine.useItem(state, 0); // Pliers reveal it
    expect(state.fired[0]).toEqual({ live: true, lit: false, inverted: false });
  });

  it('Lasso steals a chosen item but never another Lasso', () => {
    const { engine, state } = setup(2, [true]);
    give(state, 0, 'lasso');
    give(state, 1, 'lasso', 'shield');
    expect(engine.useItem(state, 0, { targetId: 1, stealIndex: 0 }).ok).toBe(false);
    expect(engine.useItem(state, 0, { targetId: 1, stealIndex: 1 }).ok).toBe(true);
    expect(state.players[0].items).toEqual(['shield']);
    expect(state.players[1].items).toEqual(['lasso']);
  });

  it('Bandage cannot heal above max HP', () => {
    const { engine, state } = setup(2, [true]);
    give(state, 0, 'bandage');
    expect(engine.useItem(state, 0).ok).toBe(false);
    state.players[0].hp = 4;
    engine.useItem(state, 0);
    expect(state.players[0].hp).toBe(5);
  });

  it('items stop being dealt at the hold limit', () => {
    const { engine, state } = setup(2, [true], { holdLimit: 2 });
    engine.dealItems(state, state.players[0], 5);
    expect(state.players[0].items.length).toBe(2);
  });
});

describe('Absorber', () => {
  it('turns a live hit into +1 HP (capped at max HP) and is used up', () => {
    const { engine, state } = setup(2, [true, true, true]);
    state.players[1].hp = 3;
    state.players[1].absorber = true;
    const result = engine.shoot(state, 1);
    expect(result.absorbed).toBe(true);
    expect(result.healed).toBe(1);
    expect(state.players[1].hp).toBe(4);
    expect(state.players[1].absorber).toBe(false);

    state.players[1].hp = 5;
    state.players[1].absorber = true;
    state.currentIndex = 0;
    engine.shoot(state, 1);
    expect(state.players[1].hp).toBe(5); // already full, no overheal
  });

  it('heals +2 from a lit bullet', () => {
    const { engine, state } = setup(2, [true, true]);
    state.players[1].hp = 2;
    state.players[1].absorber = true;
    give(state, 0, 'lighter');
    engine.useItem(state, 0);
    engine.shoot(state, 1);
    expect(state.players[1].hp).toBe(4);
  });

  it('a blank still uses it up, and a blank at yourself still gives an extra turn', () => {
    const { engine, state } = setup(2, [false, true]);
    give(state, 0, 'absorber');
    engine.useItem(state, 0);
    const result = engine.shoot(state, 0);
    expect(result.absorbed).toBe(true);
    expect(result.extraTurn).toBe(true);
    expect(state.players[0].absorber).toBe(false);
  });

  it('you can shoot yourself to heal', () => {
    const { engine, state } = setup(2, [true, true]);
    state.players[0].hp = 3;
    give(state, 0, 'absorber');
    engine.useItem(state, 0);
    engine.shoot(state, 0);
    expect(state.players[0].hp).toBe(4);
    expect(state.currentIndex).toBe(1); // a live bullet still ends your turn
  });

  it('takes the bullet before a Shield', () => {
    const { engine, state } = setup(2, [true, true]);
    state.players[1].absorber = true;
    state.players[1].shield = true;
    engine.shoot(state, 1);
    expect(state.players[1].absorber).toBe(false);
    expect(state.players[1].shield).toBe(true);
  });

  it("wears off when the owner's turn comes back around", () => {
    const { engine, state } = setup(3, [false, false, false, false]);
    give(state, 0, 'absorber');
    engine.useItem(state, 0);
    engine.shoot(state, 1); // P1 -> P2
    expect(state.players[0].absorber).toBe(true);
    engine.shoot(state, 2); // P2 -> P3 (P3's Absorber would catch it if they had one)
    expect(state.players[0].absorber).toBe(true);
    engine.shoot(state, 1); // P3 -> back to P1
    expect(state.currentIndex).toBe(0);
    expect(state.players[0].absorber).toBe(false);
  });

  it('wears off at the end of the round', () => {
    const { engine, state } = setup(2, [false]);
    give(state, 0, 'absorber');
    engine.useItem(state, 0);
    state.players[1].absorber = true;
    engine.shoot(state, 0); // blank at self is absorbed; the gun is now empty, so the round ends
    expect(state.round).toBe(2);
    expect(state.players[1].absorber).toBe(false);
  });

  it('cannot be used while one is already active', () => {
    const { engine, state } = setup(2, [true]);
    give(state, 0, 'absorber', 'absorber');
    expect(engine.useItem(state, 0).ok).toBe(true);
    expect(engine.useItem(state, 0).ok).toBe(false);
  });
});

describe('end of game', () => {
  it('sudden death: one live bullet does max HP damage', () => {
    const { engine, state } = setup(2, [true, true]);
    state.suddenDeath = true;
    engine.shoot(state, 1);
    expect(state.players[1].alive).toBe(false);
    expect(state.phase).toBe('over');
    expect(state.winnerId).toBe(0);
  });

  it('sudden death starts after the round limit', () => {
    const { engine, state } = setup(2, [false], { roundLimit: 1 });
    engine.shoot(state, 1); // ends round 1
    expect(state.suddenDeath).toBe(true);
  });

  it('with 3 players, knocked out players are skipped until one is left', () => {
    const { engine, state } = setup(3, [true, false, true, true]);
    state.players[1].hp = 1;
    engine.shoot(state, 1); // P2 knocked out, turn skips to P3
    expect(state.players[1].alive).toBe(false);
    expect(state.currentIndex).toBe(2);
    expect(state.phase).toBe('playing');
  });
});

describe('bot', () => {
  it('rolls holdLimit / 2 item attempts, rounding .5 randomly', () => {
    expect(botItemAttempts(6)).toBe(3);
    expect(botItemAttempts(5, () => 0.1)).toBe(2);
    expect(botItemAttempts(5, () => 0.9)).toBe(3);
    expect(botItemAttempts(0)).toBe(0);
  });

  it('shoots an opponent when live >= blank, otherwise itself', () => {
    const { engine, state } = setup(2, [true, false]);
    const bot = state.players[0];
    expect(botPickTarget(engine, state, bot, () => 0)).toBe(1);
    state.gun = [{ live: false, lit: false }, { live: false, lit: false }, { live: true, lit: false }];
    expect(botPickTarget(engine, state, bot, () => 0)).toBe(0);
  });

  it('ignores items it cannot use', () => {
    const { engine, state } = setup(2, [true]);
    const bot = state.players[0];
    bot.items = ['bandage']; // full HP, so the bandage is not usable
    expect(botPickItem(engine, state, bot, () => 0)).toBeNull();
  });
});

describe('helpers', () => {
  it('makes ordinals', () => {
    expect([1, 2, 3, 4, 11, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '22nd']);
  });
});
