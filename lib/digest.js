/**
 * Builds the dynamic part of every bi-weekly client email:
 *   - "What's new on FixIT"  (from lib/updates.js, last 60 days, max 6)
 *   - "Latest guides"        (read live from the website's blog list)
 * and slots it into whichever campaign is being sent.
 */
const { UPDATES } = require('./updates');

const SITE_URL = 'https://fixit.justservices.pro';
const WINDOW_DAYS = 60;
const MAX_UPDATES = 6;

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function recentUpdates(now) {
  const cutoff = (now || new Date()).getTime() - WINDOW_DAYS * 86400000;
  return UPDATES.filter((u) => new Date(u.date + 'T00:00:00Z').getTime() >= cutoff).slice(0, MAX_UPDATES);
}

/** Reads the blog list from the live site. Never throws; returns [] if the site can't be reached. */
async function latestPosts(n) {
  try {
    const r = await fetch(SITE_URL + '/index.html');
    const html = await r.text();
    const m = html.match(/var POSTS = (\[[\s\S]*?\]);/);
    if (!m) return [];
    return JSON.parse(m[1]).slice(0, n || 3);
  } catch (e) {
    return [];
  }
}

async function buildExtras(now) {
  const ups = recentUpdates(now);
  const posts = await latestPosts(3);
  let html = '';
  if (ups.length) {
    html += '<div style="margin:24px 0 6px; padding-top:18px; border-top:1px solid #eee;"><b style="font-size:16px;">What\u2019s new on FixIT</b></div><ul style="padding-left:18px; margin:8px 0;">';
    ups.forEach((u) => {
      html += '<li style="margin-bottom:8px;"><b>' + esc(u.title) + '</b><br>' + esc(u.text) +
        (u.url ? ' <a href="' + esc(u.url) + '" style="color:#E35F00;">Open</a>' : '') + '</li>';
    });
    html += '</ul>';
  }
  if (posts.length) {
    html += '<div style="margin:20px 0 6px;"><b style="font-size:16px;">Latest guides</b></div><ul style="padding-left:18px; margin:8px 0;">';
    posts.forEach((p) => {
      html += '<li style="margin-bottom:6px;"><a href="' + SITE_URL + '/' + esc(p.slug) + '.html" style="color:#171A21; font-weight:bold;">' + esc(p.title) + '</a></li>';
    });
    html += '</ul><p style="font-size:13px;"><a href="' + SITE_URL + '/blog/" style="color:#E35F00;">All guides \u2192</a></p>';
  }
  return html;
}

/** Slots the extras in just above the WhatsApp button that every campaign template ends with. */
function inject(campaignHtml, extras) {
  if (!extras) return campaignHtml;
  const marker = '<div style="margin-top:26px; text-align:center;">';
  const i = campaignHtml.indexOf(marker);
  if (i === -1) return campaignHtml;
  return campaignHtml.slice(0, i) + extras + campaignHtml.slice(i);
}

async function composeCampaign(campaign, now) {
  const extras = await buildExtras(now);
  return { subject: campaign.subject, html: inject(campaign.html, extras) };
}

module.exports = { composeCampaign, buildExtras, recentUpdates };
