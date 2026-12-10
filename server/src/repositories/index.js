import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JsonRepository } from './JsonRepository.js';
import { MongoRepository } from './MongoRepository.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STORE_PATH = path.resolve(__dirname, '../../data/store.json');

let repositoryInstance = null;

export function getRepository() {
  if (repositoryInstance) return repositoryInstance;

  const engine = (process.env.STORAGE_ENGINE || 'json').toLowerCase();
  if (engine === 'mongodb') {
    repositoryInstance = new MongoRepository(process.env.MONGODB_URI);
  } else {
    repositoryInstance = new JsonRepository(DEFAULT_STORE_PATH);
  }
  return repositoryInstance;
}
