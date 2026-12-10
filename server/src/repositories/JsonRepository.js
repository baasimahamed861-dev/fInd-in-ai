import fs from 'node:fs/promises';
import path from 'node:path';
import { BaseRepository } from './BaseRepository.js';
import { createSeedData } from '../data/seedData.js';

/**
 * Persistent JSON-file storage implementation.
 * Uses an internal promise queue so concurrent API calls or background simulation
 * ticks never corrupt store.json with overlapping writes.
 */
export class JsonRepository extends BaseRepository {
  constructor(filePath) {
    super();
    this.filePath = filePath;
    this.writeQueue = Promise.resolve();
    this.cache = null;
  }

  async ensureInitialized() {
    if (this.cache) return;
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      this.cache = JSON.parse(raw);
    } catch {
      const seed = createSeedData();
      this.cache = seed;
      await this.#writeDisk(seed);
    }
  }

  async #writeDisk(data) {
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    await fs.rename(tempPath, this.filePath);
  }

  async getState() {
    await this.ensureInitialized();
    return structuredClone(this.cache);
  }

  async saveState(nextState) {
    await this.ensureInitialized();
    this.writeQueue = this.writeQueue.then(async () => {
      this.cache = structuredClone(nextState);
      await this.#writeDisk(this.cache);
    });
    await this.writeQueue;
    return structuredClone(this.cache);
  }

  async resetState() {
    const seed = createSeedData();
    return this.saveState(seed);
  }

  async updateState(updaterFn) {
    await this.ensureInitialized();
    let result;
    this.writeQueue = this.writeQueue.then(async () => {
      const draft = structuredClone(this.cache);
      const updated = await updaterFn(draft);
      this.cache = updated;
      await this.#writeDisk(this.cache);
      result = structuredClone(this.cache);
    });
    await this.writeQueue;
    return result;
  }
}
