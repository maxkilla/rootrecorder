const { createClient } = require('@libsql/client');

let client;

function getDb() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url || !authToken) {
      throw new Error('TURSO_DATABASE_URL / TURSO_AUTH_TOKEN is not configured on this deployment.');
    }
    client = createClient({ url, authToken });
  }
  return client;
}

module.exports = { getDb };
