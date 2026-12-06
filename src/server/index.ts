import { Hono } from 'hono';
import { context, createServer, getServerPort, redis, reddit } from '@devvit/web/server';

const app = new Hono();
const DAY = 86400;
const validDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

app.get('/api/community', async (c) => {
  const day = c.req.query('day') ?? '';
  if (!validDay(day)) return c.json({ error: 'Invalid day.' }, 400);
  const scoresKey = `murmuration:${day}:scores`;
  const entries = await redis.zRange(scoresKey, 0, -1);
  const players = entries.length;
  const birdsHome = entries.reduce((sum, entry) => sum + Number(entry.score), 0);
  const ownScore = context.userId ? await redis.zScore(scoresKey, context.userId) : null;
  return c.json({ players, birdsHome, ownScore: ownScore === null ? null : Number(ownScore) });
});

app.post('/api/score', async (c) => {
  let payload: { day?: string; score?: number } = {};
  try { payload = await c.req.json<{ day?: string; score?: number }>(); } catch { /* Bad JSON is handled below. */ }
  if (!payload.day || !validDay(payload.day) || !Number.isInteger(payload.score) || payload.score! < 0 || payload.score! > 7) {
    return c.json({ error: 'Invalid flight score.' }, 400);
  }
  if (!context.userId) return c.json({ error: 'Sign in to save your flight.' }, 401);
  const scoresKey = `murmuration:${payload.day}:scores`;
  const current = await redis.zScore(scoresKey, context.userId);
  const best = Math.max(Number(current ?? 0), payload.score!);
  await redis.zAdd(scoresKey, { member: context.userId, score: best });
  const entries = await redis.zRange(scoresKey, 0, -1);
  const birdsHome = entries.reduce((sum, entry) => sum + Number(entry.score), 0);
  return c.json({ players: entries.length, birdsHome, ownScore: best });
});

app.post('/internal/menu/create-post', async (c) => {
  try {
    const post = await reddit.submitCustomPost({
      title: '🕊️ Murmuration · Bring them all home',
      entry: 'default',
      textFallback: 'Draw a flight path through today’s wind and guide the flock to its nest. Play Murmuration in the Reddit app.',
      styles: { height: 'TALL', backgroundColor: '#F5F2E9FF', backgroundColorDark: '#17272FFF' },
    });
    return c.json({ navigateTo: post, showToast: { text: 'Today’s Murmuration flight is ready.', appearance: 'success' } });
  } catch (error) {
    console.error('Could not create Murmuration post:', error);
    return c.json({ showToast: { text: 'Could not create the flight post. Try again in a moment.', appearance: 'neutral' } }, 500);
  }
});

const server = createServer(app);
server.on('error', (error) => console.error('Murmuration server error:', error));
server.listen(getServerPort());

