import { prepareDatabase, startServers } from './servers';

export default async function setup() {
  prepareDatabase();
  return startServers();
}
