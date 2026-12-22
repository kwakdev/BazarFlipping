# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: static HTML/CSS/JS, with no build step and no dependencies. The user opens `index.html` straight from disk. Live data comes from the public Coflnet SkyApi (`https://sky.coflnet.com/api`), which sends `access-control-allow-origin: *` and needs no key.

## Users

One Hypixel SkyBlock player in the mid game, with a purse of about 10M–100M coins. They check flips by **alt-tabbing out of the game on a single PC monitor**: a quick look, copy a price, back into the game. (A phone view beside the game was considered first and deferred; desktop is primary.) They want to know which item to place a buy order on, at what price, and what to list it at afterwards, without doing bazaar math themselves.

## Product Purpose

A bazaar flipping tracker. It turns Coflnet's live spread data into plain instructions: "Buy order X at this price, sell offer at that price, profit per item, how long it takes to fill." Success means the player picks a flip and types the two prices into the game in seconds, then keeps track of the flips they have running.

## Positioning

Raw bazaar tools show "buy price" and "sell price" in Hypixel's own terms. Those terms invert what a flipper actually does: the instabuy price is the one you *sell* at. This tracker restates every number as the action the player takes, filters by what they can afford, and hides manipulated items.

## Operating Context

- Desktop browser on the same monitor as the game, reached by alt-tab. Visits last seconds, so the decision and the price to copy must be visible without scrolling, and copying a price takes one click.
- Bazaar flow: place a **buy order** a hair (0.1 coins) above the highest buy order, wait for it to fill, then place a **sell offer** a hair below the lowest sell offer. Hypixel takes a tax on sales, and Coflnet supplies `estimatedFees` for it.
- Data: `GET /api/flip/bazaar/spread` returns about 1,800 items, each with `buyPrice` (instabuy, the price to sell at), `sellPrice` (instasell, the price to bid at), `profitPerHour`, `volume`, `estimatedFees`, `medianBuyPrice`, `estimatedBuyFillSeconds`, `estimatedSellFillSeconds` and `isManipulated`. Per-item order books and history come from `/api/bazaar/{tag}/snapshot` and `/api/bazaar/{tag}/history/day`.

## Capabilities and Constraints

- Live flip list, refreshable, ranked by what makes a flip good: profit, speed and affordability.
- Purse/budget input that sizes order quantity and total profit.
- Personal tracking of active flips (bought at, target sell, quantity), stored locally in the browser.
- No account and no server. All state stays in localStorage.
- Coflnet field names are misleading. The UI must always speak in player actions ("Buy order at", "Sell offer at").

## Evidence on Hand

Live API data only. Make no claims about guaranteed profit; every figure is an estimate from Coflnet.

## Product Principles

1. Every number answers "what do I type into the game?"
2. Safe by default: hide manipulated items, respect the budget, show how slow a fill will be.
3. One glance, one decision. Ranking does the thinking.
4. Alt-tab speed: open, decide, copy, gone. The desktop viewport is the primary screen; phone stays usable.
