# Zıpzıp Macera

**English** | [Türkçe](README.tr.md)

A landscape 2D platform game for Android with 150 levels across 6 worlds and 13 characters.

**Stack:** Phaser 3, JavaScript, Vite, Capacitor 6 and Expo Android shells, PHP server

## Highlights

- **Automated level checks.** A script verifies that the levels can be completed.
- **Ghost races** against your own best run or a friend's, with a live time difference.
- **Progression:** quests, daily rewards, achievements, chests, a shop and character unlocks.
- **Offline first.** The game is fully playable offline. Profiles, leaderboards and friends use an optional server.
- **Native bridge** for ads and purchases in the Expo shell. Other builds disable purchases instead of granting free items.

## Getting started

```bash
npm install
npm run dev               # play in the browser
npm run levels:check      # verify levels
npm run apk               # Capacitor APK, needs JDK 17
npm run apk:expo          # Expo APK
```

```bash
node src/meta/_test.mjs
node server/test.mjs
```

## Status

Version 1.0.1. The online server is not deployed yet, and ads run with Google's test IDs.

## Credits

Graphics: [Kenney](https://kenney.nl) Pixel Line Platformer (CC0).
