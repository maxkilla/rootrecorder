const crypto = require('crypto');
const { getDb } = require('../../lib/db');
const { isAuthenticated, readJsonBody, sendJson } = require('../../lib/http');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'method_not_allowed' });
  }
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'not_authenticated' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: 'invalid_json' });
  }

  const interviewerName = typeof body.interviewer_name === 'string' ? body.interviewer_name.slice(0, 200) : null;
  const subjectName = typeof body.subject_name === 'string' ? body.subject_name.slice(0, 200) : null;
  const consentGiven = body.consent_given === true;

  if (!subjectName) {
    return sendJson(res, 400, { error: 'subject_name_required' });
  }
  if (!consentGiven) {
    return sendJson(res, 400, { error: 'consent_required' });
  }

  const id = crypto.randomUUID();

  try {
    const db = getDb();
    await db.execute({
      sql: `INSERT INTO sessions (id, interviewer_name, subject_name, status, consent_given)
            VALUES (?, ?, ?, 'recording', 1)`,
      args: [id, interviewerName, subjectName],
    });
  } catch (err) {
    return sendJson(res, 500, { error: 'db_error', message: err.message });
  }

  return sendJson(res, 200, { id });
};
