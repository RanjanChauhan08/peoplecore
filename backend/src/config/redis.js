const IORedis = require('ioredis');

function makeConnection() {
  if (!process.env.REDIS_URL) return null;
  return new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
}

module.exports = { makeConnection };
