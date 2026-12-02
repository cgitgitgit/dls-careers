// POST /api/apply
// Receives one application from the form and saves it to the database.

import { neon } from '@neondatabase/serverless';

const POSITIONS = [
  'Account Manager',
  'Studio Photographer / In-House Content Creator',
];

const clean = (value, max) => String(value ?? '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // Spam trap: real people never see this field, so if it has a value it's a bot.
  // Answer "ok" so the bot moves on, but save nothing.
  if (clean(body.company, 200)) return res.status(200).json({ ok: true });

  const position = clean(body.position, 100);
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const link = clean(body.link, 500);
  const about = clean(body.about, 4000);

  if (!POSITIONS.includes(position)) return res.status(400).json({ error: 'Please pick a position.' });
  if (!name) return res.status(400).json({ error: 'Please add your name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please add a valid email.' });
  if (!/^https?:\/\/\S+\.\S+/i.test(link)) return res.status(400).json({ error: 'Please add a link that starts with https://' });
  if (!about) return res.status(400).json({ error: 'Please tell us a little about yourself.' });

  try {
    const sql = neon(process.env.DATABASE_URL);

    // The table creates itself the first time someone applies.
    await sql`
      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        position TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        link TEXT NOT NULL,
        about TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;

    await sql`
      INSERT INTO applications (position, name, email, phone, link, about)
      VALUES (${position}, ${name}, ${email}, ${phone || null}, ${link}, ${about})`;

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Apply failed:', err);
    return res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
  }
}
