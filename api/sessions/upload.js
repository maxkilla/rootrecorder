const { put } = require('@vercel/blob');
const { getDb } = require('../../lib/db');
const { isAuthenticated, readRawBody, sendJson } = require('../../lib/http');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'method_not_allowed' });
  }
  if (!isAuthenticated(req)) {
    return sendJson(res, 401, { error: 'not_authenticated' });
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    return sendJson(res, 500, { error: 'blob_not_configured', message: 'BLOB_READ_WRITE_TOKEN is not configured on this deployment.' });
  }

  const url = new URL(req.url, `https://${req.headers.host}`);
  const sessionId = url.searchParams.get('session_id');
  if (!sessionId) {
    return sendJson(res, 400, { error: 'session_id_required' });
  }

  let buffer;
  try {
    buffer = await readRawBody(req);
  } catch (err) {
    return sendJson(res, 400, { error: 'invalid_body' });
  }
  if (!buffer || buffer.length === 0) {
    return sendJson(res, 400, { error: 'empty_body' });
  }

  const contentType = req.headers['content-type'] || 'audio/webm';
  const ext = contentType.includes('ogg') ? 'ogg' : contentType.includes('mp4') ? 'm4a' : 'webm';

  let blob;
  try {
    blob = await put(`sessions/${sessionId}/recording.${ext}`, buffer, {
      access: 'public',
      contentType,
      token,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
  } catch (err) {
    return sendJson(res, 500, { error: 'blob_upload_failed', message: err.message });
  }

  try {
    const db = getDb();
    await db.execute({
      sql: `UPDATE sessions SET recording_url = ?, status = 'recorded', updated_at = datetime('now') WHERE id = ?`,
      args: [blob.url, sessionId],
    });
  } catch (err) {
    return sendJson(res, 500, { error: 'db_error', message: err.message });
  }

  return sendJson(res, 200, { url: blob.url });
};
