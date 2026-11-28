const { fetchSubscribers, addSubscribers } = require('../lib/subscribers');
const { getCurrentCampaign } = require('../lib/campaigns');
const { isAdminAuthorized } = require('../lib/adminAuth');

/**
 * GET  /api/subscribers            -> count + preview + the campaign that is due
 * GET  /api/subscribers?all=1      -> the full client email list (admin "View list")
 * POST /api/subscribers            -> bulk add clients: { items: [{ email, name }], source }
 *                                     (the admin dashboard sends these in small batches)
 */
module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!isAdminAuthorized(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    body = body || {};
    const items = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
    if (items.length === 0) {
      return res.status(400).json({ ok: false, error: 'No email addresses were sent.' });
    }
    const result = await addSubscribers(items, body.source || 'admin-import');
    return res.status(result.ok ? 200 : 500).json(result);
  }

  const result = await fetchSubscribers();
  const current = getCurrentCampaign();
  const all = req.query && req.query.all === '1';

  return res.status(200).json({
    ok: result.ok,
    error: result.ok ? undefined : result.error,
    count: result.subscribers.length,
    preview: all ? undefined : result.subscribers.slice(0, 25),
    list: all ? result.subscribers.slice(0, 3000) : undefined,
    currentCampaign: { id: current.id, subject: current.subject },
  });
};
