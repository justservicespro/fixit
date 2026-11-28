/**
 * Fetches the active subscriber list from the Google Apps Script backend.
 * Server-side only (this runs inside a Vercel function, never in the browser) —
 * that's what lets us call the Apps Script endpoint without hitting CORS,
 * and keep SHEETS_ADMIN_TOKEN out of any client-facing code.
 *
 * Requires two Vercel environment variables:
 *   SHEETS_ENDPOINT     — the Apps Script web app URL (ends in /exec)
 *   SHEETS_ADMIN_TOKEN  — must match ADMIN_TOKEN inside google-apps-script.gs
 *
 * Returns { ok: true, subscribers: [...] } or { ok: false, error, subscribers: [] }
 * — callers should treat "not configured yet" as a normal, expected state
 * (mirrors how the rest of this site treats the Sheets backend as optional).
 */
async function fetchSubscribers() {
  const { SHEETS_ENDPOINT, SHEETS_ADMIN_TOKEN } = process.env;

  if (!SHEETS_ENDPOINT || SHEETS_ENDPOINT.indexOf('PASTE_YOUR') === 0 || !SHEETS_ADMIN_TOKEN) {
    return {
      ok: false,
      error: 'Google Sheets backend is not configured yet (SHEETS_ENDPOINT / SHEETS_ADMIN_TOKEN missing on Vercel).',
      subscribers: [],
    };
  }

  const url = `${SHEETS_ENDPOINT}?action=subscribers&token=${encodeURIComponent(SHEETS_ADMIN_TOKEN)}`;

  try {
    const r = await fetch(url);
    const data = await r.json();
    if (!data.ok) {
      return { ok: false, error: data.error || 'Sheets endpoint returned an error.', subscribers: [] };
    }
    return { ok: true, subscribers: data.subscribers || [] };
  } catch (err) {
    return { ok: false, error: 'Could not reach the Sheets backend: ' + err.message, subscribers: [] };
  }
}

/** Fire-and-forget: tells the Sheet a campaign was sent, for the admin's records. Never throws. */
async function logCampaignSend(campaignId, recipientCount, result) {
  const { SHEETS_ENDPOINT, SHEETS_ADMIN_TOKEN } = process.env;
  if (!SHEETS_ENDPOINT || !SHEETS_ADMIN_TOKEN) return;
  try {
    const url =
      `${SHEETS_ENDPOINT}?action=logCampaign&token=${encodeURIComponent(SHEETS_ADMIN_TOKEN)}` +
      `&campaign=${encodeURIComponent(campaignId)}&recipients=${recipientCount}&result=${encodeURIComponent(result)}`;
    await fetch(url);
  } catch (e) {
    // Logging failure should never break a send — just ignore it.
  }
}


const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/;

/** True only for a single, well-formed address (so "name@x@y.com" is rejected). */
function isValidEmail(e) {
  return typeof e === 'string' && e.length <= 254 && EMAIL_RE.test(e);
}

function sheetsConfigured() {
  const { SHEETS_ENDPOINT, SHEETS_ADMIN_TOKEN } = process.env;
  return !!(SHEETS_ENDPOINT && SHEETS_ENDPOINT.indexOf('PASTE_YOUR') !== 0 && SHEETS_ADMIN_TOKEN);
}

/**
 * Adds clients to the email list through the SAME public "Subscribers" route the
 * website forms already use (so no Apps Script change/redeploy is needed).
 * Safe by design: the Sheet ignores addresses that already have a row, which also
 * means someone who unsubscribed is never silently re-subscribed.
 *
 * items: [{ email, name }]. Returns counts, worked out by comparing the list before/after.
 */
async function addSubscribers(items, source) {
  if (!sheetsConfigured()) {
    return { ok: false, error: 'Google Sheets backend is not configured yet (SHEETS_ENDPOINT / SHEETS_ADMIN_TOKEN missing on Vercel).' };
  }
  const seen = new Set();
  const clean = [];
  const invalid = [];
  (items || []).forEach((it) => {
    const email = String((it && it.email) || '').trim().toLowerCase();
    if (!email) return;
    if (!isValidEmail(email)) { invalid.push(email); return; }
    if (seen.has(email)) return;
    seen.add(email);
    clean.push({ email, name: String((it && it.name) || '').trim().slice(0, 120) });
  });

  const before = await fetchSubscribers();
  if (!before.ok) return { ok: false, error: before.error };
  const active = new Set(before.subscribers.map((s) => String(s.email).toLowerCase()));
  const toAdd = clean.filter((c) => !active.has(c.email));
  const alreadyOnList = clean.length - toAdd.length;

  const { SHEETS_ENDPOINT } = process.env;
  let failed = 0;
  for (const c of toAdd) {
    try {
      const r = await fetch(SHEETS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ _sheet: 'Subscribers', email: c.email, name: c.name, source: source || 'admin-import' }),
      });
      const j = await r.json().catch(() => ({}));
      if (j && j.ok === false) failed++;
    } catch (e) {
      failed++;
    }
  }

  const after = await fetchSubscribers();
  const nowActive = new Set((after.subscribers || []).map((s) => String(s.email).toLowerCase()));
  const added = toAdd.filter((c) => nowActive.has(c.email)).length;
  // Sent to the Sheet but not active afterwards = the address already had a row (e.g. it unsubscribed earlier).
  const heldBack = toAdd.length - added - failed;

  return { ok: true, received: clean.length + invalid.length, added, alreadyOnList, invalid, failed, heldBack: Math.max(0, heldBack), total: nowActive.size };
}

module.exports = { fetchSubscribers, logCampaignSend, addSubscribers, isValidEmail };
