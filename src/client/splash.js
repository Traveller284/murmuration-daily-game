import { requestExpandedMode } from '@devvit/web/client';

const day = Math.floor(Date.now() / 86400000);
const names = ['The long way round', 'Through the gap', 'The copper sky', 'A pocket of calm', 'Over the orchard', 'The last warm light', 'Home before dark'];
const puzzle = names[((day % names.length) + names.length) % names.length];
document.getElementById('date').textContent = new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date()).toUpperCase();
document.getElementById('puzzle').textContent = puzzle;
document.getElementById('play').addEventListener('click', (event) => {
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) {
    location.href = './game.html';
    return;
  }
  requestExpandedMode(event, 'game', { title: 'Murmuration · Today’s flight' });
});

