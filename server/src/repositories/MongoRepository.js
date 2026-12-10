import { BaseRepository } from './BaseRepository.js';
import { createSeedData } from '../data/seedData.js';

/**
 * MongoDB-ready Repository Adapter (Blueprint for future database upgrade).
 *
 * To activate in production:
 * 1. Install `mongodb` (`npm install mongodb` inside server/)
 * 2. Set `STORAGE_ENGINE=mongodb` and `MONGODB_URI=...` in server/.env
 * 3. Connect `MongoClient` and store the mission state document (or split collections
 *    for zones, depots, vehicles, missions, and swarmLogs) using this exact interface.
 */
export class MongoRepository extends BaseRepository {
  constructor(mongoUri) {
    super();
    this.mongoUri = mongoUri;
    this.fallbackSeed = createSeedData();
  }

  async getState() {
    throw new Error(
      `MongoRepository is a ready-to-wire adapter (URI configured: ${Boolean(this.mongoUri)}). ` +
        'Install the "mongodb" driver and implement collection bindings, or keep STORAGE_ENGINE=json.'
    );
  }

  async saveState(_nextState) {
    return this.getState();
  }

  async resetState() {
    return this.fallbackSeed;
  }
}
