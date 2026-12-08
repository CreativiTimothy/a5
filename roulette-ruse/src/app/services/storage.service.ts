import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences'; // Capacitor plugin: key/value storage saved on the device

/*
  Saves and loads app data with Capacitor Preferences (device storage).
  Preferences can only store strings, so every object is turned into a JSON string
  with JSON.stringify() before saving and turned back into an object with JSON.parse().
  On a phone this uses the device's native storage; in a browser it uses localStorage.
*/
@Injectable({
  providedIn: 'root', // one shared instance of this service for the whole app (dependency injection)
})
export class StorageService {
  // Loads a saved value. If nothing is saved or the JSON is broken, the fallback is returned,
  // so corrupted data can never crash the app.
  async load<T>(key: string, fallback: T): Promise<T> {
    try {
      const { value } = await Preferences.get({ key }); // await waits for the Promise to finish
      if (value === null) {
        return fallback;
      }
      return JSON.parse(value) as T;
    } catch (error) {
      console.warn(`Saved data for "${key}" could not be read, so defaults are used.`, error);
      return fallback;
    }
  }

  async save<T>(key: string, value: T): Promise<void> {
    try {
      await Preferences.set({ key, value: JSON.stringify(value) });
    } catch (error) {
      console.error(`Could not save "${key}".`, error);
    }
  }

  async remove(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  // Deletes everything this app saved (Settings > Clear all saved data)
  async clearAll(): Promise<void> {
    await Preferences.clear();
  }
}
