import { createClient } from 'redis';
import cacheFactory from 'express-redis-cache';

const redisClient = createClient();
await redisClient.connect();


const cache = cacheFactory({
  client: redisClient,
});

export default cache;
