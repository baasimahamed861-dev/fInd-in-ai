/**
 * BaseRepository defines the storage contract used by all services and AI agents.
 *
 * WHY THIS DESIGN:
 * By coding against an async repository interface instead of reading/writing files
 * directly inside Express routes, we can run immediately with zero-config JSON
 * persistence and swap to MongoDB later without touching a single line of agent
 * or controller logic.
 */
export class BaseRepository {
  async getState() {
    throw new Error('getState() must be implemented by subclass');
  }

  async saveState(_nextState) {
    throw new Error('saveState() must be implemented by subclass');
  }

  async resetState() {
    throw new Error('resetState() must be implemented by subclass');
  }

  async updateState(updaterFn) {
    const current = await this.getState();
    const updated = await updaterFn(structuredClone(current));
    await this.saveState(updated);
    return updated;
  }
}
