const { getDb } = require('../../lib/db');
const { isAuthenticated, sendJson } = require('../../lib/http');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'method_not_allowed' });
  }
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'not_authenticated' });
  }

  try {
    const db = getDb();
    const result = await db.execute({
      sql: `SELECT id, interviewer_name, subject_name, status, recording_url, created_at, updated_at
            FROM sessions
            ORDER BY created_at DESC
            LIMIT 100`,
      args: [],
    });
    return sendJson(res, 200, { sessions: result.rows });
  } catch (err) {
    return sendJson(res, 500, { error: 'db_error', message: err.message });
  }
};
