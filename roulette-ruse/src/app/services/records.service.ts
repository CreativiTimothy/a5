import { computed, Injectable, signal } from '@angular/core';
import { GameState, ItemType, MatchRecord } from '../models/game.models';
import { ITEM_TYPES } from '../models/items.data';
import { StorageService } from './storage.service';

const RECORDS_KEY = 'rr-records';
const MAX_RECORDS = 100; // keep the newest 100 games so storage stays small

/*
  Match history for the Records tab. Every finished game is saved to device storage
  as part of a JSON array, and summary stats are computed from that list.
*/
@Injectable({
  providedIn: 'root',
})
export class RecordsService {
  readonly records = signal<MatchRecord[]>([]);

  // computed() makes a signal whose value is recalculated whenever "records" changes
  readonly totalGames = computed(() => this.records().length);

  // Wins per player name (humans and bots), most wins first
  readonly leaderboard = computed(() => {
    const table = new Map<string, { name: string; isBot: boolean; wins: number; games: number }>();
    for (const record of this.records()) {
      for (const p of record.players) {
        const key = `${p.name}|${p.isBot}`;
        const row = table.get(key) ?? { name: p.name, isBot: p.isBot, wins: 0, games: 0 };
        row.games++;
        if (p.won) {
          row.wins++;
        }
        table.set(key, row);
      }
    }
    return [...table.values()].sort((a, b) => b.wins - a.wins || b.games - a.games).slice(0, 10);
  });

  // How often each item has been used across all saved games, most used first
  readonly itemTotals = computed(() => {
    const totals = ITEM_TYPES.map((type) => ({
      type,
      count: this.records().reduce((sum, r) => sum + (r.itemUsage[type] ?? 0), 0),
    }));
    return totals.filter((t) => t.count > 0).sort((a, b) => b.count - a.count);
  });

  constructor(private storage: StorageService) {}

  async load(): Promise<void> {
    const saved = await this.storage.load<MatchRecord[]>(RECORDS_KEY, []);
    this.records.set(Array.isArray(saved) ? saved : []);
  }

  // Turns a finished game into a record and saves it (newest first)
  async addFromGame(state: GameState): Promise<void> {
    const winner = state.players.find((p) => p.id === state.winnerId);
    const record: MatchRecord = {
      id: state.id,
      date: Date.now(),
      mode: state.mode,
      rounds: state.round,
      suddenDeath: state.suddenDeath,
      winnerName: winner?.name ?? 'Nobody',
      winnerIsBot: winner?.isBot ?? false,
      players: state.players.map((p) => ({
        name: p.name,
        isBot: p.isBot,
        won: p.id === state.winnerId,
        hpLeft: p.hp,
        stats: { ...p.stats },
      })),
      itemUsage: { ...state.itemUsage } as Partial<Record<ItemType, number>>,
    };
    // Don't save the same game twice (for example if the page is reloaded on the results screen)
    const others = this.records().filter((r) => r.id !== record.id);
    this.records.set([record, ...others].slice(0, MAX_RECORDS));
    await this.storage.save(RECORDS_KEY, this.records());
  }

  async deleteRecord(id: string): Promise<void> {
    this.records.set(this.records().filter((r) => r.id !== id));
    await this.storage.save(RECORDS_KEY, this.records());
  }

  async clear(): Promise<void> {
    this.records.set([]);
    await this.storage.remove(RECORDS_KEY);
  }
}
