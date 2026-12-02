// GET /api/list?key=YOUR_ADMIN_KEY
// Private page showing every application. Add &csv=1 to download a spreadsheet.

import { neon } from '@neondatabase/serverless';

// Applicants type this text, so it is escaped before it goes on the page.
const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Quote CSV cells, and stop spreadsheet apps from treating a cell as a formula.
const csvCell = (value) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};

const when = (date) => new Date(date).toLocaleString('en-US', { timeZone: 'America/Detroit' });

export default async function handler(req, res) {
  const key = String(req.query.key ?? '');
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    let rows = [];
    try {
      rows = await sql`SELECT * FROM applications ORDER BY created_at DESC`;
    } catch (err) {
      // "42P01" means the table doesn't exist yet, i.e. nobody has applied.
      if (err.code !== '42P01') throw err;
    }

    if (req.query.csv) {
      const header = ['Position', 'Name', 'Email', 'Phone', 'Link', 'About', 'Submitted'];
      const lines = rows.map((r) =>
        [r.position, r.name, r.email, r.phone, r.link, r.about, when(r.created_at)].map(csvCell).join(','));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="dls-applications.csv"');
      return res.status(200).send([header.map(csvCell).join(','), ...lines].join('\r\n'));
    }

    const counts = {};
    for (const r of rows) counts[r.position] = (counts[r.position] || 0) + 1;
    const summary = Object.entries(counts).map(([p, n]) => `${n} ${esc(p)}`).join(' · ');

    const cards = rows.map((r) => `
      <article>
        <p class="pos">${esc(r.position)}</p>
        <h2>${esc(r.name)}</h2>
        <p class="meta">
          <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>
          ${r.phone ? ' · ' + esc(r.phone) : ''}
          · ${esc(when(r.created_at))}
        </p>
        <p><a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${esc(r.link)}</a></p>
        <p class="about">${esc(r.about)}</p>
      </article>`).join('');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Applications | Driveline Studios</title>
<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;500;700&display=swap" rel="stylesheet">
<style>
  body{background:#000;color:#fff;font-family:'Kanit',sans-serif;font-weight:300;padding:48px 24px;max-width:820px;margin:0 auto;line-height:1.5}
  h1{text-transform:uppercase;font-weight:700;letter-spacing:.05em;font-size:28px;margin:0 0 8px}
  .stats{color:#A0A0A0;margin:0 0 32px;font-size:15px}
  article{border-top:1px solid #222;padding:24px 0}
  article p{margin:0 0 8px}
  h2{font-weight:500;font-size:22px;margin:0 0 4px}
  .pos{color:#FDB515;text-transform:uppercase;letter-spacing:.1em;font-size:12px;font-weight:500}
  .meta{color:#A0A0A0;font-size:15px}
  .about{white-space:pre-wrap;margin-top:12px}
  a{color:#fff;overflow-wrap:anywhere}
</style></head><body>
<h1>Applications</h1>
<p class="stats">${rows.length} total${summary ? ' · ' + summary : ''} ·
  <a href="/api/list?key=${encodeURIComponent(key)}&amp;csv=1">Download CSV</a></p>
${cards || '<p class="stats">No applications yet.</p>'}
</body></html>`);
  } catch (err) {
    console.error('List failed:', err);
    return res.status(500).json({ error: 'Database error' });
  }
}
