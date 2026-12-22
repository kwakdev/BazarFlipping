/* Bazaar Flips: live Hypixel SkyBlock bazaar flips from the Coflnet SkyApi.
   Coflnet's field names use Hypixel's instabuy/instasell wording:
     flip.sellPrice = highest buy order  -> we place a BUY ORDER one tick above it
     flip.buyPrice  = lowest sell offer  -> we place a SELL OFFER one tick below it */
(() => {
  "use strict";

  const API = "https://sky.coflnet.com/api";
  const REFRESH_MS = 30000;
  const MAX_ORDER = 71680;           // Hypixel caps one order at 71,680 items
  const HERO_AND_TILES = 10;         // hero + 9 tiles fill the first viewport
  const STORE = "bazaar-flips-v1";

  // ---------- state ----------
  const saved = load();
  const S = {
    purse: saved.purse ?? 30_000_000,
    tax: saved.tax ?? 0.0125,
    maxFill: saved.maxFill ?? 10800,
    minVol: saved.minVol ?? 5000,
    showManip: saved.showManip ?? false,
    view: saved.view ?? "best",
    running: saved.running ?? [],
    done: saved.done ?? [],
    search: "",
    items: [],          // normalized flips
    byTag: new Map(),
    prev: new Map(),    // tag -> {buyAt, sellAt} from the previous refresh
    changed: new Set(), // tags whose prices moved on the last refresh
    updatedAt: 0,
    error: null,
    loading: false,
    moreLimit: 30,
    detailTag: null,
  };

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
  function persist() {
    const { purse, tax, maxFill, minVol, showManip, view, running, done } = S;
    try { localStorage.setItem(STORE, JSON.stringify({ purse, tax, maxFill, minVol, showManip, view, running, done: done.slice(0, 200) })); } catch {}
  }

  // ---------- formatting ----------
  const nf1 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  const price = (n) => nf1.format(n);
  const coins = (n) => nf0.format(Math.round(n));
  const signed = (n) => (n >= 0 ? "+" : "−") + coins(Math.abs(n));
  function short(n) {
    const a = Math.abs(n), s = n < 0 ? "−" : "";
    if (a >= 1e9) return s + (a / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2) + "M";
    if (a >= 1e4) return s + (a / 1e3).toFixed(0) + "k";
    return s + coins(a);
  }
  const signedShort = (n) => (n >= 0 ? "+" : "") + short(n);
  function dur(sec) {
    if (!isFinite(sec) || sec <= 0) return "unknown";
    if (sec < 90) return "~1 min";
    if (sec < 3600) return "~" + Math.round(sec / 60) + " min";
    if (sec < 86400) { const h = sec / 3600; return "~" + (h < 10 ? h.toFixed(1).replace(/\.0$/, "") : Math.round(h)) + " h"; }
    const d = sec / 86400; return d > 7 ? "over a week" : "~" + d.toFixed(d < 3 ? 1 : 0).replace(/\.0$/, "") + " days";
  }
  const tick = (n) => Math.round(n * 10) / 10;           // bazaar prices move in 0.1 steps
  const plain = (n) => String(tick(n));                  // what the game's custom-price box accepts
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tier = (sec) => (sec <= 1800 ? "fast" : sec <= 7200 ? "mid" : "slow");
  function parseCoins(str) {
    const s = String(str).trim().toLowerCase().replace(/[, _]/g, "");
    const m = s.match(/^(\d+(?:\.\d+)?)([kmb])?$/);
    if (!m) return NaN;
    return parseFloat(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
  }

  // ---------- data ----------
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const title = (t) => t.replace(/\b([a-z])/g, (m) => m.toUpperCase());
  function prettyName(name, tag) {
    let n = name || tag.replace(/_/g, " ").toLowerCase();
    const ench = n.match(/^(.+?) (\d+) enchant$/i);              // Coflnet: "ice cold 1 enchant"
    if (ench) return `${title(ench[1].replace(/^ultimate /i, ""))} ${ROMAN[+ench[2]] || ench[2]} (book)`;
    return n === n.toLowerCase() ? title(n) : n;
  }

  function normalize(raw) {
    const f = raw.flip || {};
    const bid = f.sellPrice, ask = f.buyPrice;
    if (!f.itemTag || !(bid > 0) || !(ask > 0)) return null;
    const buyAt = tick(bid + 0.1);
    const sellAt = tick(ask - 0.1);
    const each = sellAt * (1 - S.tax) - buyAt;
    return {
      tag: f.itemTag,
      name: prettyName(raw.itemName, f.itemTag),
      bid, ask, buyAt, sellAt, each,
      margin: each / buyAt,
      vol: f.volume || 0,
      perHour: (f.volume || 0) / 168,
      buyFill: f.estimatedBuyFillSeconds,
      sellFill: f.estimatedSellFillSeconds,
      pph: f.profitPerHour || 0,
      median: f.medianBuyPrice,
      manip: !!raw.isManipulated,
    };
  }

  function locked() { return S.running.filter((r) => r.stage === "buying").reduce((a, r) => a + r.qty * r.buyAt, 0); }
  function free() { return Math.max(0, S.purse - locked()); }

  // Suggested quantity: what you can afford, capped by ~2 hours of real trade and the order limit.
  function qtyFor(it, budget = free()) {
    const byMoney = Math.floor(budget / it.buyAt);
    const byMarket = Math.max(1, Math.floor(it.perHour * 2));
    return Math.max(0, Math.min(byMoney, byMarket, MAX_ORDER));
  }

  function eligible() {
    const q = S.search.trim().toLowerCase();
    return S.items.filter((it) =>
      it.each > 0 &&
      (S.showManip || !it.manip) &&
      it.vol >= S.minVol &&
      it.buyFill <= S.maxFill &&
      qtyFor(it) >= 1 &&
      (!q || it.name.toLowerCase().includes(q) || it.tag.toLowerCase().includes(q))
    );
  }

  function ranked(view) {
    const list = eligible().map((it) => ({ it, qty: qtyFor(it) })).map((x) => ({ ...x, total: x.qty * x.it.each }));
    if (view === "fast") return list.filter((x) => x.it.buyFill <= 1800).sort((a, b) => b.total - a.total);
    if (view === "big") return list.sort((a, b) => b.it.each - a.it.each);
    // best: Coflnet's profit-per-hour model, which weighs margin against how fast both sides trade
    return list.sort((a, b) => b.it.pph - a.it.pph);
  }

  async function refresh(manual = false) {
    if (S.loading) return;
    S.loading = true; renderLive();
    try {
      const res = await fetch(API + "/flip/bazaar/spread", { cache: "no-store" });
      if (!res.ok) throw new Error("Coflnet answered " + res.status);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("unexpected response");
      const items = data.map(normalize).filter(Boolean);
      S.prev = new Map(S.items.map((it) => [it.tag, { buyAt: it.buyAt, sellAt: it.sellAt }]));
      S.changed = new Set();
      if (S.prev.size) for (const it of items) {
        const p = S.prev.get(it.tag);
        if (p && (p.buyAt !== it.buyAt || p.sellAt !== it.sellAt)) S.changed.add(it.tag);
      }
      S.items = items;
      S.byTag = new Map(items.map((it) => [it.tag, it]));
      S.updatedAt = Date.now();
      S.error = null;
      if (manual) toast("Prices refreshed");
    } catch (e) {
      S.error = e.message || "network error";
      if (manual || !S.items.length) toast("Couldn't reach Coflnet. Retrying in 30s.", null, true);
    } finally {
      S.loading = false;
      render();
      if (S.detailTag) renderDetail(S.detailTag, true);
    }
  }

  // ---------- copy ----------
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {}
      ta.remove(); return ok;
    }
  }
  function flashCopied(btn) {
    const use = btn.querySelector("use");
    if (!use) return;
    btn.classList.add("copied"); use.setAttribute("href", "#i-check");
    setTimeout(() => { btn.classList.remove("copied"); use.setAttribute("href", "#i-copy"); }, 1400);
  }

  // ---------- running flips ----------
  function startFlip(tag, qty) {
    const it = S.byTag.get(tag); if (!it) return;
    qty = Math.max(1, Math.floor(qty || qtyFor(it) || 1));
    S.running.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), tag, name: it.name, qty, buyAt: it.buyAt, sellAt: it.sellAt, stage: "buying", at: Date.now() });
    persist(); render();
    toast(`Tracking ${qty.toLocaleString("en-US")} × ${it.name}`, { label: "view running", fn: () => setView("running") });
  }
  function runAlert(r) {
    const it = S.byTag.get(r.tag);
    if (!it) return null;
    if (r.stage === "buying" && it.bid > r.buyAt + 0.05) return { msg: `Outbid. Top buy order is now ${price(it.bid)}.`, fix: tick(it.bid + 0.1), field: "buyAt" };
    if (r.stage === "selling" && it.ask < r.sellAt - 0.05) return { msg: `Undercut. Lowest sell offer is now ${price(it.ask)}.`, fix: tick(it.ask - 0.1), field: "sellAt" };
    return null;
  }

  // ---------- render ----------
  const $ = (s) => document.querySelector(s);
  const view = $("#view");

  function priceBtn(kind, value, it, extraCls = "") {
    const label = kind === "buy" ? "buy order at" : "sell offer at";
    const old = S.changed.has(it.tag) ? S.prev.get(it.tag) : null;
    const was = old ? (kind === "buy" ? old.buyAt : old.sellAt) : null;
    const struck = was != null && was !== value ? `<s>${price(was)}</s>` : "";
    const long = price(value).length > 11 ? " long" : "";
    return `<button class="price-btn${long} ${extraCls}" data-copy="${plain(value)}" data-kind="${kind}" data-tag="${esc(it.tag)}" aria-label="Copy ${label} price ${price(value)}">
      <span class="k">${label}</span><span class="v">${struck}${price(value)}<svg><use href="#i-copy"/></svg></span></button>`;
  }

  function heroTile(x) {
    const { it, qty, total } = x;
    return `<article class="tile hero ${S.changed.has(it.tag) ? "flip" : ""}" data-open="${esc(it.tag)}" tabindex="0" aria-label="${esc(it.name)}, top flip">
      <div class="dots"></div>
      <h2 class="t-name">${esc(it.name)}</h2>
      ${it.manip ? "<p class='sub'><span class='warn'>flagged as manipulated</span></p>" : ""}
      <div class="h-facts">
        <div><span>buy order fills</span><b>${dur(it.buyFill)}</b></div>
        <div><span>margin after tax</span><b>${(it.margin * 100).toFixed(1)}%</b></div>
        <div><span>sold per week</span><b>${short(it.vol)}</b></div>
        <div><span>Coflnet est. / hour</span><b>${short(it.pph)}</b></div>
      </div>
      <div class="t-prices">${priceBtn("buy", it.buyAt, it)}${priceBtn("sell", it.sellAt, it)}</div>
      <div class="t-foot">
        <div class="t-profit">${signed(it.each)} each<small>buy ${qty.toLocaleString("en-US")} → ${signedShort(total)} total after tax</small></div>
        <button class="act" data-start="${esc(it.tag)}" data-qty="${qty}"><svg><use href="#i-plus"/></svg>track this flip</button>
      </div>
    </article>`;
  }

  function smallTile(x, rank) {
    const { it, qty, total } = x;
    return `<article class="tile ${tier(it.buyFill)} ${S.changed.has(it.tag) ? "flip" : ""}" data-open="${esc(it.tag)}" tabindex="0" aria-label="${esc(it.name)}, rank ${rank}">
      <h3 class="t-name">${esc(it.name)}</h3>
      <p class="sub">fills ${dur(it.buyFill)}${it.manip ? " · <span class='warn'>manipulated</span>" : ""}</p>
      <div class="t-prices">${priceBtn("buy", it.buyAt, it)}${priceBtn("sell", it.sellAt, it)}</div>
      <div class="t-foot"><span class="t-profit">${signed(it.each)}</span><span class="t-fill">×${short(qty)} = ${signedShort(total)}</span></div>
    </article>`;
  }

  function row(x) {
    const { it, qty, total } = x;
    return `<div class="row" data-open="${esc(it.tag)}" tabindex="0">
      <span class="r-name"><i class="sw sw-${tier(it.buyFill)}" aria-hidden="true"></i>${esc(it.name)}</span>
      ${priceBtn("buy", it.buyAt, it)}
      ${priceBtn("sell", it.sellAt, it)}
      <span class="r-profit">${signed(it.each)}</span>
      <span class="r-num">${dur(it.buyFill)}</span>
      <span class="r-num r-vol">×${short(qty)} = ${signedShort(total)}</span>
    </div>`;
  }

  function notice(title, body, action) {
    return `<div class="notice"><h2>${title}</h2><p>${body}</p>${action || ""}</div>`;
  }

  function renderWall() {
    if (!S.items.length) {
      if (S.error) return void (view.innerHTML = notice("can't reach the bazaar", `Coflnet didn't answer (${esc(S.error)}). Check your connection; this page retries every 30 seconds.`, `<button class="act" data-action="refresh"><svg><use href="#i-refresh"/></svg>try again</button>`));
      view.innerHTML = `<div class="wall" aria-busy="true"><div class="skel hero"></div>${'<div class="skel"></div>'.repeat(9)}</div>`;
      return;
    }
    const list = ranked(S.view);
    if (!list.length) {
      const why = S.search ? `Nothing matches “${esc(S.search)}” with your current filters.` :
        free() < 1000 ? "All your coins are tied up in running buy orders." :
        S.view === "fast" ? "No affordable flip fills in under 30 minutes right now. Try best now, or loosen the filters in settings." :
        "No flip passes your filters right now. Loosen them in settings, or raise your purse.";
      const act = !S.search && free() < 1000 ? `<button class="act" data-view-go="running">see running flips</button>` : `<button class="act" data-action="settings">open settings</button>`;
      view.innerHTML = notice("nothing fits right now", why, act);
      return;
    }
    const top = list.slice(0, HERO_AND_TILES);
    const rest = list.slice(HERO_AND_TILES, HERO_AND_TILES + S.moreLimit);
    view.innerHTML = `<div class="wall">${heroTile(top[0])}${top.slice(1).map((x, i) => smallTile(x, i + 2)).join("")}</div>
      ${rest.length ? `<h2 class="more-head">more flips <small>${list.length.toLocaleString("en-US")} fit your purse and filters</small></h2>
      <div class="rows">${rest.map(row).join("")}</div>
      ${list.length > HERO_AND_TILES + S.moreLimit ? `<button class="act light load-more" data-action="more" style="color:var(--ink);border-color:#555">show 30 more</button>` : ""}` : ""}`;
  }

  function renderRunning() {
    if (!S.running.length && !S.done.length) {
      view.innerHTML = notice("no flips running", "Pick a flip, copy its buy-order price into the bazaar, then press <b>track this flip</b>. It shows up here, and you'll be warned if someone outbids you.", `<button class="act" data-view-go="best">find a flip</button>`);
      return;
    }
    const cards = S.running.map((r) => {
      const al = runAlert(r);
      const it = S.byTag.get(r.tag);
      const exp = r.qty * (r.sellAt * (1 - S.tax) - r.buyAt);
      const stageText = r.stage === "buying" ? "1 · buy order placed" : "2 · sell offer placed";
      const msg = al ? al.msg : r.stage === "buying"
        ? `When ${coins(r.qty)} have filled, collect them and press <b>bought</b>.`
        : `Waiting for buyers. Press <b>sold</b> when it's done.`;
      const copyVal = r.stage === "buying" ? r.buyAt : r.sellAt;
      return `<article class="run ${al ? "alert" : r.stage}" data-run="${r.id}">
        <div class="run-top"><h3 class="run-name">${esc(r.name)}</h3><span class="run-stage">${stageText}</span></div>
        <p class="run-msg">${msg}</p>
        <div class="run-grid">
          <label>${r.stage === "buying" ? "buy order at" : "bought at"}<input data-edit="buyAt" value="${price(r.buyAt)}" inputmode="decimal"></label>
          <label>${r.stage === "buying" ? "then sell offer at" : "sell offer at"}<input data-edit="sellAt" value="${price(r.sellAt)}" inputmode="decimal"></label>
          <label>amount<input data-edit="qty" value="${coins(r.qty)}" inputmode="numeric"></label>
        </div>
        <div class="run-sum"><span>${r.stage === "buying" ? "coins in order " + short(r.qty * r.buyAt) : "now " + (it ? price(it.ask) + " lowest offer" : "no live price")}</span><span>expected <b>${signedShort(exp)}</b></span></div>
        <div class="run-actions">
          ${al ? `<button class="act" data-fix="${r.id}" title="Copies the new price and updates this flip"><svg><use href="#i-copy"/></svg>copy ${price(al.fix)}</button>` :
            `<button class="act go" data-copy="${plain(copyVal)}"><svg><use href="#i-copy"/></svg>copy ${r.stage === "buying" ? "buy" : "sell"} price</button>`}
          ${r.stage === "buying" ? `<button class="act light" data-advance="${r.id}">bought <svg><use href="#i-arrow"/></svg></button>` : `<button class="act light" data-sold="${r.id}">sold <svg><use href="#i-check"/></svg></button>`}
          <button class="act light" data-cancel="${r.id}">cancel</button>
        </div>
      </article>`;
    }).join("");
    const made = S.done.reduce((a, d) => a + d.profit, 0);
    const doneRows = S.done.slice(0, 40).map((d) => `<div class="done-row"><span>${esc(d.name)}</span><span class="r-num">${coins(d.qty)} × ${price(d.buyAt)}</span><span class="r-num">→ ${price(d.sellAt)}</span><span class="${d.profit >= 0 ? "pos" : "neg"}">${signed(d.profit)}</span><button class="icon-btn" data-undo="${d.id}" aria-label="Remove ${esc(d.name)} from history"><svg><use href="#i-close"/></svg></button></div>`).join("");
    view.innerHTML = (S.running.length ? `<div class="run-wall">${cards}</div>` : notice("nothing running", "Your finished flips are below.", `<button class="act" data-view-go="best">find a flip</button>`)) +
      (S.done.length ? `<h2 class="more-head">finished <small>${signed(made)} after tax from ${S.done.length} flip${S.done.length === 1 ? "" : "s"}</small></h2><div class="done-list">${doneRows}</div>` : "");
  }

  function renderStatus() {
    const lk = locked();
    $("#freeCoins").textContent = short(free());
    $("#locked").textContent = short(lk);
    const exp = S.running.reduce((a, r) => a + r.qty * (r.sellAt * (1 - S.tax) - r.buyAt), 0);
    const ex = $("#expected"); ex.textContent = signedShort(exp);
    $("#made").textContent = signedShort(S.done.reduce((a, d) => a + d.profit, 0));
    const alerts = S.running.filter(runAlert).length;
    $("#runCount").textContent = S.running.length;
    const ra = $("#runAlert"); ra.hidden = !alerts; ra.textContent = `${alerts} flip${alerts === 1 ? " needs" : "s need"} action`;
    document.title = alerts ? `(${alerts}) Bazaar Flips` : "Bazaar Flips";
  }

  function renderLive() {
    const b = $("#refresh"), t = $("#liveText");
    b.classList.toggle("is-loading", S.loading);
    b.classList.toggle("is-error", !!S.error && !S.loading);
    if (S.loading && !S.updatedAt) t.textContent = "loading…";
    else if (S.error && !S.loading) t.textContent = "offline · retrying";
    else if (S.updatedAt) {
      const s = Math.round((Date.now() - S.updatedAt) / 1000);
      t.textContent = S.loading ? "updating…" : `live · ${s < 5 ? "just now" : s + "s ago"}`;
    }
  }

  function render() {
    document.querySelectorAll(".pivot").forEach((p) => p.setAttribute("aria-selected", String(p.dataset.view === S.view)));
    $(".legend").hidden = S.view === "running";
    if (S.view === "running") renderRunning(); else renderWall();
    renderStatus(); renderLive();
    S.changed = new Set(); // flip animation plays once per refresh
  }

  function setView(v) {
    S.view = v; S.moreLimit = 30; persist(); render();
    window.scrollTo({ top: 0 });
  }

  // ---------- detail pane ----------
  const detail = $("#detail"), dBody = $("#detailBody");
  let lastFocus = null;

  async function renderDetail(tag, quiet) {
    const it = S.byTag.get(tag);
    if (!it) return;
    S.detailTag = tag;
    const qty = qtyFor(it);
    const keep = quiet ? dBody.querySelector("#dQty")?.value : null;
    dBody.innerHTML = `
      <div class="d-top"><div><h2 class="d-name" id="detailName">${esc(it.name)}</h2><p class="d-tag">${esc(it.tag)}${it.manip ? " · flagged as manipulated" : ""}</p></div>
        <button class="icon-btn" data-action="close" aria-label="Close details"><svg><use href="#i-close"/></svg></button></div>
      <div class="d-prices">
        <button class="d-price buy" data-copy="${plain(it.buyAt)}"><span class="k">1 · buy order at</span><span class="v">${price(it.buyAt)}<svg><use href="#i-copy"/></svg></span></button>
        <button class="d-price" data-copy="${plain(it.sellAt)}"><span class="k">2 · sell offer at</span><span class="v">${price(it.sellAt)}<svg><use href="#i-copy"/></svg></span></button>
      </div>
      <div class="d-facts">
        <div><span>profit each, after tax</span><b class="pos">${signed(it.each)}</b></div>
        <div><span>margin</span><b>${(it.margin * 100).toFixed(1)}%</b></div>
        <div><span>buy order fills</span><b>${dur(it.buyFill)}</b></div>
        <div><span>sell offer fills</span><b>${dur(it.sellFill)}</b></div>
        <div><span>sold per week</span><b>${coins(it.vol)}</b></div>
        <div><span>Coflnet est. profit / hour</span><b>${short(it.pph)}</b></div>
      </div>
      <div class="qty-pick">
        <label>how many<input id="dQty" inputmode="numeric" value="${keep || qty || 1}"></label>
        <button class="act go" data-start-detail="${esc(it.tag)}"><svg><use href="#i-plus"/></svg>track this flip</button>
      </div>
      <p class="muted" id="dQtyNote"></p>
      <h3 class="d-h">last 24 hours</h3>
      <div id="dChart"><p class="muted">loading price history…</p></div>
      <h3 class="d-h">order book now</h3>
      <div id="dBook"><p class="muted">loading orders…</p></div>`;
    updateQtyNote(it);
    if (!quiet) {
      lastFocus = document.activeElement;
      detail.classList.add("open"); detail.setAttribute("aria-hidden", "false");
      dBody.querySelector("[data-action=close]").focus({ preventScroll: true });
    }
    const [hist, snap] = await Promise.allSettled([
      fetch(`${API}/bazaar/${encodeURIComponent(tag)}/history/day`).then((r) => r.ok ? r.json() : Promise.reject(r.status)),
      fetch(`${API}/bazaar/${encodeURIComponent(tag)}/snapshot`).then((r) => r.ok ? r.json() : Promise.reject(r.status)),
    ]);
    if (S.detailTag !== tag) return;
    const c = $("#dChart"), b = $("#dBook");
    if (c) c.innerHTML = hist.status === "fulfilled" && hist.value.length ? chart(hist.value, it) : `<p class="muted">No price history available.</p>`;
    if (b) b.innerHTML = snap.status === "fulfilled" ? book(snap.value, it) : `<p class="muted">Couldn't load the order book.</p>`;
  }

  function updateQtyNote(it) {
    const n = Math.floor(parseCoins($("#dQty")?.value || "0"));
    const note = $("#dQtyNote"); if (!note) return;
    if (!(n > 0)) { note.textContent = "Enter how many you'll buy."; return; }
    const cost = n * it.buyAt;
    note.innerHTML = `costs ${short(cost)} · returns ${signedShort(n * it.each)} after tax` + (cost > free() ? ` · <span style="color:var(--amber)">more than your free coins</span>` : "") + (n > MAX_ORDER ? ` · <span style="color:var(--amber)">over the 71,680 order limit</span>` : "");
  }

  function chart(points, it) {
    const pts = points.filter((p) => p.buy > 0 && p.sell > 0).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    if (pts.length < 2) return `<p class="muted">Not enough history yet.</p>`;
    const W = 460, H = 170, pad = 4;
    const ys = pts.flatMap((p) => [p.buy, p.sell]);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi === lo) { hi += 1; lo -= 1; }
    const x = (i) => pad + (i / (pts.length - 1)) * (W - pad * 2);
    const y = (v) => pad + (1 - (v - lo) / (hi - lo)) * (H - pad * 2 - 14);
    const line = (k) => pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
    const area = `${line("buy")} L${x(pts.length - 1)},${y(pts[pts.length - 1].sell)} ${pts.slice().reverse().map((p, i) => `L${x(pts.length - 1 - i).toFixed(1)},${y(p.sell).toFixed(1)}`).join("")}Z`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Price history: sell offers between ${short(lo)} and ${short(hi)}">
        <path d="${area}" fill="rgba(155,203,28,.12)"/>
        <path d="${line("buy")}" fill="none" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
        <path d="${line("sell")}" fill="none" stroke="#00b7eb" stroke-width="1.6" vector-effect="non-scaling-stroke"/>
        <text x="${W - pad}" y="${H - 2}" fill="#8a8a8a" font-size="11" text-anchor="end">now</text>
        <text x="${pad}" y="${H - 2}" fill="#8a8a8a" font-size="11">24 h ago</text>
      </svg>
      <p class="chart-legend"><span><i style="background:#00b7eb"></i>top buy order (you buy here)</span><span><i style="background:#fff"></i>lowest sell offer (you sell here)</span></p>
      <p class="muted">range ${short(lo)} – ${short(hi)}; the green band is the spread you earn.</p>`;
  }

  function book(snap, it) {
    // Coflnet keeps Hypixel's naming: snapshot.buyOrders are the offers you'd buy from instantly (sell offers),
    // snapshot.sellOrders are the bids you'd sell into instantly (buy orders).
    const bids = (snap.sellOrders || []).slice().sort((a, b) => b.pricePerUnit - a.pricePerUnit).slice(0, 6);
    const asks = (snap.buyOrders || []).slice().sort((a, b) => a.pricePerUnit - b.pricePerUnit).slice(0, 6);
    const li = (o) => `<li><span>${price(o.pricePerUnit)}</span><span>${coins(o.amount)}</span></li>`;
    return `<div class="book">
      <div><h4>buy orders (you'd sit on top)</h4><ul><li class="you"><span>${price(it.buyAt)}</span><span>you</span></li>${bids.map(li).join("") || "<li>none</li>"}</ul></div>
      <div><h4>sell offers (you'd sit below)</h4><ul><li class="you"><span>${price(it.sellAt)}</span><span>you</span></li>${asks.map(li).join("") || "<li>none</li>"}</ul></div>
    </div>`;
  }

  function closeDetail() {
    S.detailTag = null;
    detail.classList.remove("open"); detail.setAttribute("aria-hidden", "true");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(text, action, err) {
    const t = $("#toast");
    t.classList.toggle("err", !!err);
    t.innerHTML = `<span>${text}</span>${action ? `<button>${esc(action.label)}</button>` : ""}`;
    if (action) t.querySelector("button").onclick = () => { action.fn(); t.classList.remove("show"); };
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), action ? 6000 : 2600);
  }

  // ---------- events ----------
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("button, [data-open]");
    if (!el) return;
    const d = el.dataset;

    if (d.copy) {
      e.stopPropagation();
      const ok = await copy(d.copy);
      if (!ok) return toast("Copy failed. Select the number and copy it by hand.", null, true);
      flashCopied(el);
      const it = d.tag && S.byTag.get(d.tag);
      if (it && d.kind === "buy" && !S.running.some((r) => r.tag === it.tag && r.stage === "buying")) {
        const q = qtyFor(it);
        toast(`Copied ${price(+d.copy)}. Paste it as your buy order${q ? ` for ${q.toLocaleString("en-US")}` : ""}.`, { label: "track it", fn: () => startFlip(it.tag, q) });
      } else toast(`Copied ${price(+d.copy)}`);
      return;
    }
    if (d.view) return setView(d.view);
    if (d.viewGo) return setView(d.viewGo);
    if (d.start) { e.stopPropagation(); return startFlip(d.start, +d.qty); }
    if (d.startDetail) { const n = Math.floor(parseCoins($("#dQty").value)); startFlip(d.startDetail, n > 0 ? n : undefined); return closeDetail(); }
    if (d.advance) { const r = S.running.find((x) => x.id === d.advance); if (r) { r.stage = "selling"; const it = S.byTag.get(r.tag); if (it) r.sellAt = it.sellAt; persist(); render(); const ok = await copy(plain(r.sellAt)); toast(ok ? `Copied ${price(r.sellAt)}. List them as a sell offer.` : "Now list them as a sell offer."); } return; }
    if (d.sold) { const i = S.running.findIndex((x) => x.id === d.sold); if (i > -1) { const r = S.running.splice(i, 1)[0]; const profit = r.qty * (r.sellAt * (1 - S.tax) - r.buyAt); S.done.unshift({ ...r, profit, doneAt: Date.now() }); S.purse = Math.max(0, S.purse + profit); $("#purse").value = coins(S.purse); persist(); render(); toast(`${signed(profit)} coins after tax. Purse updated.`); } return; }
    if (d.cancel) { S.running = S.running.filter((x) => x.id !== d.cancel); persist(); render(); return; }
    if (d.undo) { S.done = S.done.filter((x) => x.id !== d.undo); persist(); render(); return; }
    if (d.fix) {
      const r = S.running.find((x) => x.id === d.fix); const al = r && runAlert(r);
      if (al) { r[al.field] = al.fix; persist(); render(); const ok = await copy(plain(al.fix)); toast(ok ? `Copied ${price(al.fix)}. Cancel your old order in game and place this one.` : `New price ${price(al.fix)}`); }
      return;
    }
    if (d.action === "refresh") return refresh(true);
    if (d.action === "settings") return toggleSettings(true);
    if (d.action === "more") { S.moreLimit += 30; return render(); }
    if (d.action === "close") return closeDetail();
    if (d.open && !e.target.closest("button")) return renderDetail(d.open);
  });

  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    if (e.key === "Escape") { if (detail.classList.contains("open")) closeDetail(); else if (typing) document.activeElement.blur(); return; }
    if ((e.key === "Enter" || e.key === " ") && document.activeElement?.dataset?.open && !typing) { e.preventDefault(); renderDetail(document.activeElement.dataset.open); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const views = ["best", "fast", "big", "running"];
    if (e.key >= "1" && e.key <= "4") setView(views[+e.key - 1]);
    else if (e.key.toLowerCase() === "r") refresh(true);
    else if (e.key === "/") { e.preventDefault(); $("#search").focus(); }
  });

  // pivots: arrow keys move between tabs
  $(".pivots").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const tabs = [...document.querySelectorAll(".pivot")];
    const i = tabs.indexOf(document.activeElement);
    const n = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    n.focus(); setView(n.dataset.view);
  });

  const purseIn = $("#purse");
  purseIn.value = coins(S.purse);
  purseIn.addEventListener("change", () => {
    const v = parseCoins(purseIn.value);
    if (isFinite(v) && v >= 0) { S.purse = v; persist(); render(); }
    purseIn.value = coins(S.purse);
  });
  purseIn.addEventListener("keydown", (e) => { if (e.key === "Enter") purseIn.blur(); });
  purseIn.title = "Type a number like 45m, 2.5b or 300k";

  let searchT;
  $("#search").addEventListener("input", (e) => { clearTimeout(searchT); searchT = setTimeout(() => { S.search = e.target.value; if (S.view === "running") S.view = "best"; render(); }, 120); });

  document.addEventListener("change", (e) => {
    const inp = e.target.closest("[data-edit]"); if (!inp) return;
    const r = S.running.find((x) => x.id === inp.closest("[data-run]").dataset.run); if (!r) return;
    const v = parseCoins(inp.value);
    if (isFinite(v) && v > 0) r[inp.dataset.edit] = inp.dataset.edit === "qty" ? Math.floor(v) : tick(v);
    persist(); render();
  });
  document.addEventListener("input", (e) => { if (e.target.id === "dQty") { const it = S.byTag.get(S.detailTag); if (it) updateQtyNote(it); } });

  function toggleSettings(force) {
    const panel = $("#settings"), btn = $("#settingsBtn");
    const open = force ?? panel.hidden;
    panel.hidden = !open; btn.setAttribute("aria-expanded", String(open));
    if (open) panel.querySelector("select").focus();
  }
  $("#settingsBtn").addEventListener("click", () => toggleSettings());
  const bindSel = (id, key, num = true) => { const el = $(id); el.value = String(S[key]); el.addEventListener("change", () => { S[key] = num ? +el.value : el.value; if (key === "tax") S.items = S.items.map((it) => ({ ...it, each: it.sellAt * (1 - S.tax) - it.buyAt, margin: (it.sellAt * (1 - S.tax) - it.buyAt) / it.buyAt })); persist(); render(); }); };
  bindSel("#tax", "tax"); bindSel("#maxFill", "maxFill"); bindSel("#minVol", "minVol");
  const man = $("#showManip"); man.checked = S.showManip; man.addEventListener("change", () => { S.showManip = man.checked; persist(); render(); });

  // Alt-tab back in: refresh right away if the data is older than 10 seconds.
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - S.updatedAt > 10000) refresh(); });
  window.addEventListener("focus", () => { if (Date.now() - S.updatedAt > 10000) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
  setInterval(renderLive, 1000);

  render();
  refresh();
})();
