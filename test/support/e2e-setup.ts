import { prepareDatabase, startServers, testEnv } from './servers';

/** Live updates go through the app's own address here, the way a single-server install works. */
export default async function setup() {
  delete testEnv.SOCKET_PUBLIC_URL;
  testEnv.SOCKET_PORT = '3001';
  prepareDatabase();
  return startServers();
}
