# Sunrise Market Tycoon

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![game](https://img.shields.io/badge/game-tycoon-green)](https://github.com/tomoyasu-muse/tycoon-sunrise-market-entry)
[![license](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)

A complete, original tycoon game built for the [make.fun](https://make.fun/bounty/best-tycoon-game-20261203-0400) bounty **best-tycoon-game-20261203-0400** — *Make the best tycoon game*.

Open a seaside market and grow it for 30 days. Build five kinds of shops on a 12-plot market square — Lemonade Stand, Bakery, Flower Stall, Toy Shop and Tea House — each with its own cost, price, service time and upkeep. Customers walk in through the market gate, queue at the counters, pay, and leave happy or storm off when the queue is too long. Hire clerks to serve 35% faster and hawkers to pull in 30% more customers. End each day to see the overnight accounts (sales income, upkeep, wages, rent, profit), then trade on. After day 30 the final profit screen ranks your fortune from Struggling Stallholder to Sunrise Tycoon.

## Play

Serve it locally and open http://localhost:8080:

```sh
node serve.ts
```

- **Mouse:** click a build card (or press 1–5), then click an empty plot to build. Click a built shop to select it, then Upgrade or Sell. Click a staff card to hire. Click **END DAY** (or press **N**) to close the day.
- **Keys:** Space/Enter start · P pause · N end day · M mute · 1–5 pick a shop · Esc deselect.
- **Goal:** finish 30 days with the biggest fortune. Good play profits; standing still earns nothing while rent and upkeep tick on.

## Tech

Plain static files under `game/` — Canvas 2D, vanilla ES modules, no libraries, no network requests. Sound is synthesised WebAudio only. Screenshots are real renders of the game's own code via `?shot=start|play|staff|profit&seed=1`.
