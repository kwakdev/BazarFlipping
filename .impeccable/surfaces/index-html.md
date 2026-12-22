---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface: Bazaar Flip tracker (index.html)

Mode: Operate. Desktop alt-tab primary (1440-1920 wide); phone stays usable.
Audience/job: mid-game SkyBlock player (10M-100M purse). Alt-tabs out, picks a flip, copies the buy-order price, goes back into the game. Later copies the sell-offer price and tracks running flips.
Content: live Coflnet `/api/flip/bazaar/spread` data. Prices are restated as player actions (buy order = Coflnet sellPrice + 0.1, sell offer = Coflnet buyPrice - 0.1). Manipulated items are hidden by default. Figures are estimates.
Constraints: static files, no build, opens from disk, localStorage only.

## Direction contract

THESIS: The best flip is a giant flat tile you read in one glance: the buy-order price at poster size, one click to copy. Rejected: the category's grey sortable table where every row weighs the same.

OWN-WORLD: Pure black ground. Flat cyan #00B7EB, magenta #E3008C, lime #9BCB1C and amber #F09609 tiles, with no gradients, bevels or radius. White light-weight lowercase grotesk (Hanken Grotesk 200-700). Cyan alone owns live, selected and copied states. Dot-matrix texture appears only on the hero tile corner. All numerals are tabular.

STORY: The visitor sees the single best affordable flip and its two prices, copies the buy price, and moves it to "running" with one click. When the buy order fills, they come back, copy the sell price, and mark it done. Profit is tallied.

FIRST VIEWPORT: Top row: giant lowercase pivot headers ("best now" big and white; "fast fill", "big ticket" and "running" dim grey; the last is cropped at the right edge). Under it, one line: purse input, coins locked, expected profit, last update. Grid: a hero tile 2 columns × 3 rows on the left (cyan; item name 54px light; BUY ORDER 64px bold, click to copy; SELL OFFER 64px; profit per item, quantity and total). To its right, a 3×3 grid of smaller tiles (ranks 2-10, coloured by profit tier) with a copy affordance on each. The primary action is the copy-buy button on the hero.

FORM: Metro typographic tiles (catalog challenger, bolder hand, chosen by the user). Signature move: live tiles flip (3D rotateX) when the price changes on refresh, with the old price struck through beside the new one for one cycle. seed:ca78d1049f2d6541 (reroll 2, bolder register; catalog digital-design-canon-metro-typographic-tiles).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
