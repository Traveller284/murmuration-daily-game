# Murmuration

**Bring them all home.** Murmuration is a bite-sized daily flock-guiding game built for Reddit Interactive Posts. Draw a route across the sky, compensate for the day's wind, and see how many of seven little birds reach their nest.

## Play locally

```sh
npm install
npm run preview:local
```

Open the local Vite URL. The preview opens the complete game; the Reddit feed card is available at `/splash.html`. The sky changes by UTC day, and a local best score is saved in the current browser. Local preview runs without a Reddit login.

## Playtest on Reddit

1. Install Node.js and authenticate the Devvit CLI with the Reddit account connected to Developer Platform.
2. From this folder, run `npm install` and `npm run dev` (or `npm run playtest`).
3. Follow the Devvit CLI prompts to select a test subreddit and open its playtest post.
4. Submit the Devpost project with the app listing and a public Reddit post running the game. Keep the app private during the hackathon; do not run `npm run upload` unless you intend to upload a version for review.

`devvit.json` defines a compact inline feed card and a full-screen game entry point. `vite.config.ts` uses Reddit's Devvit Vite plugin; the Hono server creates game posts from a moderator menu and stores each player's daily best in the subreddit leaderboard using Devvit Redis. The visible community total reflects each player's best flight for the day. Local preview falls back to device storage when no Devvit server is available.

## Controls

- Press or touch inside the orange flock marker and drag a route to the green nest marker.
- Keep the route clear of storm clouds. Golden thermal rings soften the wind when the flock passes close to them.
- Release at the nest to see the flight forecast and whether your line catches an updraft.
- Press **Take Flight** to launch the flock.
- Follow the birds during the flight, improve your best score, and build a daily streak.
- Your best result for today's sky is saved on this device in the Render preview or in Reddit for this subreddit. You can retry freely to explore routes.

## Project structure

- `src/client/splash.html` — compact inline Reddit feed card
- `src/client/game.html` — expanded daily game and community result card
- `src/client/index.html` — local preview entry point
- `src/client/style.css` — responsive visual design and motion
- `src/client/main.js` — daily sky, thermal wind physics, route forecast, flock animation, collision scoring, streaks, Reddit score sync, and share card
- `src/server/index.ts` — post creation and Redis-backed community scores
- `devvit.json` — Reddit app configuration
- `vite.config.ts` — Devvit-aware Vite build

## Hackathon checklist

- [x] Built as a Devvit Web Interactive Post
- [x] Bite-sized shared daily challenge, determined by UTC date
- [x] Touch-first, mobile-responsive route drawing
- [x] Clear first screen, tutorial copy, score, replay, and shareable result card
- [x] No purchases, external game services, or third-party data needed
- [ ] Run the Devvit playtest from an authenticated developer account
- [ ] Create a public subreddit demo post and add the Devpost app listing
- [ ] Capture a sub-60-second demo video showing play inside Reddit

For the hackathon's exact deadlines and submission requirements, see the [official rules](https://redditgameofday2026.devpost.com/rules).
