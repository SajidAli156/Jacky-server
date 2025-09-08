import { createClient } from 'redis';

export const rClient = createClient({
  url: process.env.REDIS
});

rClient.on('error', (err) => console.error('Redis Client Error', err));

await rClient.connect();