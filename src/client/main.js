const $ = (id) => document.getElementById(id);
const svg = $('sky');
const NS = 'http://www.w3.org/2000/svg';
const START = { x: 103, y: 306 };
const NEST = { x: 704, y: 291 };
const BIRDS = 7;
const dayKey = new Date().toISOString().slice(0, 10);

const skies = [
  { name: 'The long way round', wind: 'A steady breeze from the west', strength: 'STEADY', vector: { x: 0, y: -1 }, pockets: [[337, 270, 37], [500, 342, 43]], note: 'A crosswind is sweeping down from the ridge. Give the flock room to drift.', arrow: '↑' },
  { name: 'Through the gap', wind: 'A northerly, coming in soft', strength: 'GENTLE', vector: { x: 1, y: 0.52 }, pockets: [[304, 337, 42], [472, 251, 38]], note: 'A little tailwind in the open. Mind the clouds near the middle.', arrow: '↗' },
  { name: 'The copper sky', wind: 'A lively gust from the south', strength: 'LIVELY', vector: { x: 0.5, y: -1 }, pockets: [[300, 254, 40], [469, 356, 39], [558, 249, 33]], note: 'The wind is changing its mind. A calm, low route may be your friend.', arrow: '↖' },
  { name: 'A pocket of calm', wind: 'A light breeze from the east', strength: 'LIGHT', vector: { x: -1, y: 0.24 }, pockets: [[375, 335, 44], [536, 268, 42]], note: 'A calm day, if you can find the lane between the storm pockets.', arrow: '←' },
  { name: 'Over the orchard', wind: 'A playful gust from the north', strength: 'PLAYFUL', vector: { x: -0.3, y: 1 }, pockets: [[286, 344, 38], [420, 244, 42], [560, 342, 37]], note: 'A playful gust will try to lift the flock. Leave a little headroom.', arrow: '↘' },
  { name: 'The last warm light', wind: 'A strong crosswind from the east', strength: 'STRONG', vector: { x: 1, y: 0.5 }, pockets: [[338, 252, 39], [469, 344, 43]], note: 'Strong wind over the valley. Keep the flock close to the centre.', arrow: '↗' },
  { name: 'Home before dark', wind: 'A quiet breeze from the south', strength: 'QUIET', vector: { x: 0.7, y: -0.6 }, pockets: [[322, 350, 39], [522, 252, 40]], note: 'The sky is kind today. A smooth, sweeping arc should carry them through.', arrow: '↖' },
];
const utcDay = Math.floor(Date.now() / 86400000);
const puzzleIndex = ((utcDay % skies.length) + skies.length) % skies.length;
const thermalSets = [
  [[226, 207, 52], [626, 219, 46]], [[393, 168, 48], [620, 350, 44]],
  [[196, 213, 46], [652, 380, 48]], [[257, 202, 51], [637, 390, 44]],
  [[190, 220, 48], [650, 214, 44]], [[213, 377, 45], [621, 176, 50]],
  [[224, 207, 48], [652, 377, 46]],
];
const puzzle = { ...skies[puzzleIndex], thermals: thermalSets[puzzleIndex] };

let points = [];
let drawing = false;
let phase = 'ready';
let toastTimer;
let animationFrame;
let attempts = 0;
let lastResult = null;
let flightBirdNodes = [];
let flightTrailNodes = [];
let flightTrailPoints = [];
let flightFrame = 0;

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (parent) parent.appendChild(node);
  return node;
}

function utcLabel(date) {
  return new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(date).toUpperCase();
}

function initHeader() {
  const today = new Date();
  const label = utcLabel(today);
  $('top-date').textContent = label;
  $('date-chip').textContent = label;
  $('flight-name').textContent = puzzle.name;
  $('wind-copy').textContent = puzzle.wind;
  $('wind-glyph').textContent = puzzle.arrow;
  $('wind-arrow').textContent = puzzle.arrow;
  $('wind-strength').textContent = puzzle.strength;
  $('weather-note').textContent = puzzle.note;
  $('birds-value').textContent = String(BIRDS).padStart(2, '0');
  $('streak-value').textContent = String(Number(localStorage.getItem('murmuration:streak') || 0)).padStart(2, '0');
  const saved = Number(localStorage.getItem(`murmuration:${dayKey}:best`) || 0);
  $('saved-value').textContent = saved ? String(saved).padStart(2, '0') : '—';
  refreshCommunity();
}

async function refreshCommunity() {
  try {
    const response = await fetch(`/api/community?day=${encodeURIComponent(dayKey)}`);
    if (response.ok) paintCommunity(await response.json());
  } catch { /* The local preview runs without a Reddit server. */ }
}

function paintCommunity(data) {
  const players = Number(data.players) || 0;
  const birds = Number(data.birdsHome) || 0;
  $('community-copy').innerHTML = players
    ? `<b>${players.toLocaleString()} ${players === 1 ? 'flight' : 'flights'}</b> · ${birds.toLocaleString()} birds home in this community today.`
    : 'Every route is a little different. <b>Be the first to guide the flock.</b>';
  if (data.ownScore !== null && data.ownScore !== undefined) {
    $('saved-value').textContent = String(Number(data.ownScore)).padStart(2, '0');
  }
}

async function submitCommunityScore(score) {
  try {
    const response = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: dayKey, score }),
    });
    if (response.ok) paintCommunity(await response.json());
  } catch { /* Keep the game playable when the server is unavailable. */ }
}

function addMarkers() {
  const g = $('markers');
  g.replaceChildren();
  el('circle', { cx: START.x, cy: START.y, r: 24, class: 'start-ring' }, g);
  el('circle', { cx: START.x, cy: START.y, r: 5, class: 'start-core' }, g);
  el('circle', { cx: NEST.x, cy: NEST.y, r: 34, class: 'nest-ring' }, g);
  el('ellipse', { cx: NEST.x, cy: NEST.y + 2, rx: 18, ry: 10, class: 'nest-core' }, g);
  const sprig = el('path', { d: `M${NEST.x} ${NEST.y}q-4-17 6-25m-4 15q-11-11-16-6m17-2q8-10 14-8`, class: 'nest-sprig' }, g);
  sprig.setAttribute('opacity', '.8');
  const nestLabel = el('text', { x: NEST.x, y: NEST.y + 24, 'text-anchor': 'middle', fill: '#edf0d9', 'font-size': '8', 'font-family': 'DM Mono, monospace', 'letter-spacing': '1' }, g);
  nestLabel.textContent = 'HOME';
}

function addHazards() {
  const g = $('hazards');
  g.replaceChildren();
  for (const [x, y, r] of puzzle.pockets) {
    const cloud = el('g', { class: 'storm-pocket', filter: 'url(#shadow)' }, g);
    el('circle', { cx: x, cy: y, r: r + 12, class: 'hazard-halo' }, cloud);
    el('path', { d: `M${x-r*.58} ${y+5}c-14 0-15-17-1-19 5-16 26-20 36-7 14-7 29 6 23 20 12 3 10 17-3 17h-54c-14 0-15-10-1-11Z`, class: 'storm-cloud' }, cloud);
    el('path', { d: `m${x+3} ${y-13}-9 16h8l-3 12 13-19h-8l4-9Z`, class: 'storm-bolt' }, cloud);
  }
}

function addThermals() {
  const g = $('thermals');
  g.replaceChildren();
  puzzle.thermals.forEach(([x, y, r], i) => {
    const pocket = el('g', { class: 'thermal-pocket', style: `--thermal-delay:${i * -1.1}s` }, g);
    el('circle', { cx: x, cy: y, r: r + 9, class: 'thermal-aura' }, pocket);
    el('circle', { cx: x, cy: y, r, class: 'thermal-ring' }, pocket);
    el('path', { d: `M${x} ${y-r*.48}c${r*.52} 0 ${r*.52} ${r*.76} 0 ${r*.76}c-${r*.34} 0-${r*.34}-.5 0-.5`, class: 'thermal-swirl' }, pocket);
    el('path', { d: `M${x-r*.42} ${y+2}q${r*.3} ${-r*.28} ${r*.6} 0`, class: 'thermal-mark' }, pocket);
  });
}

function createBird(parent, x, y, i, opacity = 1) {
  const g = el('g', { class: 'bird', opacity, 'data-bird': i }, parent);
  el('path', { d: 'M-6 1 -12-3 -10 1 -12 5 -5 3Z', class: 'bird-tail' }, g);
  el('path', { d: 'M-7 1q3-4 8-3 4-4 8-1 4 2 0 5-5 4-11 1Z', class: 'bird-body' }, g);
  el('path', { d: 'M-1 0q-5-9-10-7 1 6 8 10Z', class: 'bird-wing' }, g);
  el('path', { d: 'M1 0q5-9 10-7-1 6-8 10Z', class: 'bird-wing alt' }, g);
  el('circle', { cx: 6.8, cy: -1.1, r: .8, class: 'bird-eye' }, g);
  el('path', { d: 'm9-2 4 1-4 1Z', class: 'bird-beak' }, g);
  g.style.setProperty('--bird-delay', `${i * -0.17}s`);
  g.setAttribute('transform', `translate(${x} ${y})`);
  return g;
}

function addFlock() {
  const g = $('flight-birds');
  g.replaceChildren();
  const offsets = [[-15,-12],[3,-17],[19,-7],[-20,4],[0,5],[17,7],[-7,17]];
  offsets.forEach(([dx,dy], i) => createBird(g, START.x + dx, START.y + dy, i).classList.add('idle-bird'));
}

function pointerPoint(event) {
  const rect = svg.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * 800 / rect.width, y: (event.clientY - rect.top) * 470 / rect.height };
}

function clamp(v, low, high) { return Math.max(low, Math.min(high, v)); }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function smoothPoint(raw) {
  if (points.length && dist(points[points.length - 1], raw) < 2.5) return;
  points.push({ x: clamp(raw.x, 12, 788), y: clamp(raw.y, 14, 456) });
  drawRoute();
}

function routeD(route) {
  if (!route.length) return '';
  if (route.length === 1) return `M${route[0].x} ${route[0].y}`;
  let d = `M${route[0].x.toFixed(1)} ${route[0].y.toFixed(1)}`;
  for (let i = 1; i < route.length - 1; i++) {
    const mid = { x: (route[i].x + route[i + 1].x) / 2, y: (route[i].y + route[i + 1].y) / 2 };
    d += ` Q${route[i].x.toFixed(1)} ${route[i].y.toFixed(1)} ${mid.x.toFixed(1)} ${mid.y.toFixed(1)}`;
  }
  const last = route.at(-1), before = route.at(-2);
  d += ` Q${before.x.toFixed(1)} ${before.y.toFixed(1)} ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function flightCurve(route) {
  if (route.length < 3) return route;
  const curve = [route[0]];
  for (let i = 0; i < route.length - 1; i++) {
    const p0 = route[Math.max(0, i - 1)], p1 = route[i];
    const p2 = route[i + 1], p3 = route[Math.min(route.length - 1, i + 2)];
    const steps = Math.max(2, Math.ceil(dist(p1, p2) / 5));
    for (let j = 1; j <= steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      curve.push({
        x: clamp(.5 * (2*p1.x + (-p0.x+p2.x)*t + (2*p0.x-5*p1.x+4*p2.x-p3.x)*t2 + (-p0.x+3*p1.x-3*p2.x+p3.x)*t3), 12, 788),
        y: clamp(.5 * (2*p1.y + (-p0.y+p2.y)*t + (2*p0.y-5*p1.y+4*p2.y-p3.y)*t2 + (-p0.y+3*p1.y-3*p2.y+p3.y)*t3), 14, 456),
      });
    }
  }
  return curve;
}

function drawRoute() {
  const d = routeD(points);
  $('route-under').setAttribute('d', d);
  $('route-path').setAttribute('d', d);
  const nodes = $('route-nodes');
  nodes.replaceChildren();
  if (points.length > 1) {
    for (const p of [points[0], points[points.length - 1]]) el('circle', { cx: p.x, cy: p.y, r: 4, class: 'route-node' }, nodes);
  }
  $('fly-button').disabled = points.length < 2 || phase !== 'ready';
}

function getPolylineLengths(route) {
  const lengths = [0];
  for (let i = 1; i < route.length; i++) lengths.push(lengths[i - 1] + dist(route[i - 1], route[i]));
  return { lengths, total: lengths.at(-1) || 0 };
}

function pointAt(route, t, birdIndex, wind = true) {
  const { lengths, total } = getPolylineLengths(route);
  if (!total) return route[0] || START;
  const target = clamp(t, 0, 1) * total;
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < target) i++;
  const segmentLength = Math.max(1, lengths[i] - lengths[i - 1]);
  const mix = (target - lengths[i - 1]) / segmentLength;
  const a = route[i - 1], b = route[i];
  let x = a.x + (b.x - a.x) * mix;
  let y = a.y + (b.y - a.y) * mix;
  if (wind) {
    const progress = clamp(t, 0, 1);
    const turbulence = 1 + Math.sin(progress * Math.PI * 5 + puzzleIndex) * .12;
    const rawDrift = Math.sin(Math.PI * progress) * 54 * turbulence;
    const calm = puzzle.thermals.reduce((best, [tx, ty, radius]) => {
      const distance = Math.hypot(x - tx, y - ty);
      return Math.max(best, clamp(1 - distance / (radius + 18), 0, 1));
    }, 0);
    const drift = rawDrift * (1 - calm * .82);
    x += puzzle.vector.x * drift;
    y += puzzle.vector.y * drift;
  }
  const wing = (birdIndex - 3) * 4;
  return { x, y: y + wing * Math.sin(Math.PI * clamp(t, 0, 1)), rawX: x, rawY: y };
}

function collides(point) {
  if (point.x < 15 || point.x > 785 || point.y < 16 || point.y > 454) return true;
  if (dist(point, START) < 20 || dist(point, NEST) < 27) return false;
  return puzzle.pockets.some(([x,y,r]) => Math.hypot(point.x - x, point.y - y) < r * .76);
}

function calculateFlight(route) {
  return Array.from({ length: BIRDS }, (_, birdIndex) => {
    let lostAt = null;
    for (let sample = 2; sample <= 100; sample++) {
      const t = sample / 100;
      const p = pointAt(route, t, birdIndex);
      if (collides(p)) { lostAt = { t, point: p }; break; }
    }
    if (!lostAt) {
      const end = pointAt(route, 1, birdIndex);
      if (dist(end, NEST) > 64) lostAt = { t: 1, point: end };
    }
    return { lostAt, safe: !lostAt };
  });
}

function showToast(message) {
  const node = $('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2300);
}

function showBoardChip(message) {
  $('board-overlay').replaceChildren();
  const chip = document.createElement('span');
  chip.className = 'overlay-chip';
  chip.textContent = message;
  $('board-overlay').append(chip);
  setTimeout(() => { if (chip.isConnected) chip.remove(); }, 2000);
}

function beginDraw(event) {
  if (phase !== 'ready') return;
  const p = pointerPoint(event);
  if (dist(p, START) > 82) {
    showToast('Begin at the orange circle by the flock.');
    showBoardChip('Start your line at the flock ↙');
    return;
  }
  drawing = true;
  svg.classList.add('is-drawing');
  points = [START];
  phase = 'drawing';
  svg.setPointerCapture?.(event.pointerId);
  if (dist(p, START) > 2.5) smoothPoint(p);
  $('map-caption').textContent = 'DOODLE YOUR WAY HOME · CURVES WELCOME';
}

function moveDraw(event) {
  if (!drawing) return;
  for (const sample of (event.getCoalescedEvents?.() || [event])) smoothPoint(pointerPoint(sample));
}

function endDraw(event) {
  if (!drawing) return;
  drawing = false;
  svg.classList.remove('is-drawing');
  const end = pointerPoint(event);
  if (dist(end, NEST) > 92 || points.length < 2) {
    points = [];
    phase = 'ready';
    drawRoute();
    $('map-caption').textContent = 'DOODLE A PATH · CURVES WELCOME';
    showToast('Keep doodling until you reach the green nest.');
    return;
  }
  points[points.length - 1] = NEST;
  phase = 'ready';
  drawRoute();
  const forecast = calculateFlight(flightCurve(points)).filter((bird) => bird.safe).length;
  const caughtThermals = routeThermalCount(points);
  $('map-caption').textContent = caughtThermals ? `THERMAL CAUGHT · ${forecast} BIRDS LOOK SAFE` : `PATH SET · ${forecast} BIRDS LOOK SAFE`;
  $('fly-button').innerHTML = `<span>TAKE FLIGHT · ${forecast}/7 LOOK SAFE</span><span class="button-arrow">↗</span>`;
  $('microcopy').textContent = caughtThermals ? `${caughtThermals} warm updraft${caughtThermals > 1 ? 's' : ''} will soften the wind.` : forecast === BIRDS ? 'Lovely line. Let the flock fly.' : 'Try bending through a golden updraft to calm the wind.';
  $('fly-button').disabled = false;
}

function routeThermalCount(route) {
  return puzzle.thermals.filter(([x, y, radius]) => route.some((point) => Math.hypot(point.x - x, point.y - y) < radius)).length;
}

function renderBirds(results, elapsed, route) {
  const maxT = elapsed / 3800;
  for (let i = 0; i < BIRDS; i++) {
    const { safe, lostAt } = results[i];
    const stagger = i * .025;
    const t = clamp((maxT - stagger) / (1 - stagger), 0, 1);
    let at = t;
    let opacity = 1;
    if (!safe && lostAt) {
      if (t >= lostAt.t) { at = lostAt.t; opacity = Math.max(0, 1 - (t - lostAt.t) * 3); }
    }
    const p = pointAt(route, at, i);
    const bird = flightBirdNodes[i];
    if (!bird) continue;
    const ahead = pointAt(route, Math.min(1, at + .012), i, false);
    const angle = Math.atan2(ahead.y - p.y, ahead.x - p.x) * 180 / Math.PI;
    bird.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`);
    bird.setAttribute('opacity', opacity);
    bird.classList.toggle('bird-lost', !safe && t >= lostAt?.t);
    bird.classList.toggle('bird-home', safe && t >= .98);
    if (flightTrailNodes[i] && flightFrame % 4 === 0 && t > 0.04 && (flightFrame % 8 === i % 8)) {
      flightTrailPoints[i].push({ x: p.x, y: p.y });
      if (flightTrailPoints[i].length > 13) flightTrailPoints[i].shift();
      flightTrailNodes[i].setAttribute('d', routeD(flightTrailPoints[i]));
    }
  }
  flightFrame++;
}

function finishFlight(results) {
  phase = 'done';
  const score = results.filter((r) => r.safe).length;
  const previous = Number(localStorage.getItem(`murmuration:${dayKey}:best`) || 0);
  const best = Math.max(previous, score);
  localStorage.setItem(`murmuration:${dayKey}:best`, String(best));
  const lastPlayed = localStorage.getItem('murmuration:last-played');
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let streak = Number(localStorage.getItem('murmuration:streak') || 0);
  if (lastPlayed !== dayKey) streak = lastPlayed === yesterday ? streak + 1 : 1;
  localStorage.setItem('murmuration:streak', String(streak));
  localStorage.setItem('murmuration:last-played', dayKey);
  $('saved-value').textContent = String(best).padStart(2, '0');
  $('streak-value').textContent = String(streak).padStart(2, '0');
  $('result-score').textContent = String(score);
  $('result-panel').hidden = false;
  const perfect = score === BIRDS;
  $('result-title').textContent = perfect ? 'A whole sky, safely home.' : score >= 5 ? 'That was a brave flight.' : score >= 3 ? 'The flock found a way.' : 'The wind won this round.';
  $('result-message').textContent = perfect ? `Perfect flight! You caught the wind just right. ${streak}-day streak and rising.` : `${score} of 7 made it home. ${routeThermalCount(points) ? 'The golden updrafts helped.' : 'Try a golden updraft to calm the gusts.'} ${streak}-day streak.`;
  $('result-emblem').textContent = perfect ? '✦' : score >= 5 ? '✳' : '↗';
  $('turn-label').innerHTML = `FLIGHT COMPLETE <span>${String(score).padStart(2,'0')} / 07 HOME</span>`;
  $('map-caption').textContent = perfect ? 'ALL HOME · WHAT A FLIGHT' : `${score} OF 7 HOME · TRY ANOTHER ROUTE`;
  $('fly-button').hidden = true;
  $('reset-button').hidden = false;
  $('microcopy').textContent = 'Your best flight today is saved on this device.';
  lastResult = { score, dayKey, puzzle: puzzle.name };
  submitCommunityScore(score);
  if (score === BIRDS) celebrateFlight();
  else if (score >= 5) showBoardChip('A lovely flight! ✨');
  else if (score === 0) showBoardChip('The flock will try again with you.');
}

function celebrateFlight() {
  const overlay = $('board-overlay');
  showBoardChip('A PERFECT FLIGHT ✦ ALL 7 HOME');
  const burst = document.createElement('div');
  burst.className = 'celebration';
  burst.setAttribute('aria-hidden', 'true');
  const colors = ['#f6c85f', '#f28f67', '#91b99a', '#fff4cf', '#9ec9d8'];
  for (let i = 0; i < 30; i++) {
    const feather = document.createElement('i');
    feather.className = 'celebration-feather';
    feather.style.setProperty('--x', `${(i * 37) % 100}%`);
    feather.style.setProperty('--delay', `${(i % 9) * 55}ms`);
    feather.style.setProperty('--sway', `${((i * 13) % 80) - 40}px`);
    feather.style.setProperty('--color', colors[i % colors.length]);
    burst.append(feather);
  }
  overlay.append(burst);
  setTimeout(() => burst.remove(), 2600);
}

function fly() {
  if (phase !== 'ready' || points.length < 2) return;
  phase = 'flying';
  attempts++;
  $('fly-button').disabled = true;
  $('reset-button').hidden = true;
  $('map-caption').textContent = 'WINGS UP · FOLLOW THE FLOCK';
  $('turn-label').innerHTML = 'IN THE AIR <span>✳</span>';
  $('board-overlay').replaceChildren();
  const trailLayer = $('flight-trails');
  trailLayer.replaceChildren();
  $('flight-birds').replaceChildren();
  const offsets = [[-15,-12],[3,-17],[19,-7],[-20,4],[0,5],[17,7],[-7,17]];
  flightBirdNodes = offsets.map(([dx, dy], i) => createBird($('flight-birds'), START.x + dx, START.y + dy, i));
  flightTrailPoints = offsets.map(() => []);
  flightTrailNodes = offsets.map((_, i) => el('path', { class: 'flight-trail', 'data-trail': i }, trailLayer));
  flightFrame = 0;
  const route = flightCurve(points.map((p) => ({ ...p })));
  const results = calculateFlight(route);
  const started = performance.now();
  const duration = 3800;
  const tick = (now) => {
    const elapsed = now - started;
    renderBirds(results, elapsed, route);
    if (elapsed < duration) animationFrame = requestAnimationFrame(tick);
    else {
      results.forEach((r, i) => { if (r.safe) { const b = $('flight-birds').querySelector(`[data-bird="${i}"]`); b?.classList.add('saved-bird'); } });
      setTimeout(() => finishFlight(results), 350);
    }
  };
  animationFrame = requestAnimationFrame(tick);
}

function reset() {
  cancelAnimationFrame(animationFrame);
  phase = 'ready';
  points = [];
  $('route-path').setAttribute('d', '');
  $('route-under').setAttribute('d', '');
  $('route-nodes').replaceChildren();
  $('flight-trails').replaceChildren();
  flightBirdNodes = [];
  flightTrailNodes = [];
  $('result-panel').hidden = true;
  $('fly-button').hidden = false;
  $('fly-button').disabled = true;
  $('fly-button').innerHTML = '<span>DRAW A FLIGHT PATH</span><span class="button-arrow">↗</span>';
  $('reset-button').hidden = true;
  $('turn-label').innerHTML = `YOUR TURN <span>${String(Math.min(attempts + 1, 99)).padStart(2,'0')} / ∞</span>`;
  $('map-caption').textContent = 'DOODLE A PATH · CURVES WELCOME';
  $('microcopy').textContent = 'Start at the flock. Finish at the nest.';
  addFlock();
}

function copyFlight() {
  if (!lastResult) return;
  const score = lastResult.score;
  const streak = Number(localStorage.getItem('murmuration:streak') || 0);
  const card = `Murmuration · ${lastResult.dayKey}\n${lastResult.puzzle}\n${'🕊️'.repeat(score)}${'▫️'.repeat(BIRDS-score)}  ${score}/${BIRDS} home\n🔥 ${streak}-day flight streak\nCan you bring them all home?`;
  if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    navigator.share({ title: 'My Murmuration flight', text: card }).catch(() => {});
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(card).then(() => showToast('Flight card copied. See you in the comments!')).catch(() => showToast(card));
  } else showToast(card.replaceAll('\n', ' · '));
}

function goToComments() {
  if (!lastResult) {
    showToast('Take a flight first, then share your score.');
    return;
  }
  copyFlight();
}

function init() {
  initHeader();
  addMarkers();
  addHazards();
  addThermals();
  addFlock();
  svg.addEventListener('pointerdown', (event) => { event.preventDefault(); beginDraw(event); });
  svg.addEventListener('pointermove', (event) => { if (drawing) { event.preventDefault(); moveDraw(event); } });
  svg.addEventListener('pointerup', (event) => { if (drawing) moveDraw(event); endDraw(event); });
  svg.addEventListener('pointercancel', (event) => { if (drawing) moveDraw(event); endDraw(event); });
  $('fly-button').addEventListener('click', fly);
  $('reset-button').addEventListener('click', reset);
  $('share-button').addEventListener('click', copyFlight);
  $('comment-button').addEventListener('click', goToComments);
  $('wind-arrow').style.transform = `rotate(${Math.atan2(puzzle.vector.y, puzzle.vector.x) * 180 / Math.PI}deg)`;
}

init();

