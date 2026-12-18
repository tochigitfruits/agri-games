// とちぎ農研セ タブレットゲーム 共通部品
// 使い方は LABS_SPEC.md の「共通部品」を参照。<script src="labs_common.js"> を body の最後（ゲームの script の前）で読み込む。
"use strict";
// ---- 画面の拡大（ピンチ・ダブルタップ）をふせぐ。iPhone/iPad の Safari は user-scalable=no を無視するため ----
(function noZoom() {
  const stop = e => e.preventDefault();
  ["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener("touchmove", e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener("dblclick", stop, { passive: false });
  // それでも拡大されてしまったら、ビューポートを設定しなおして元の大きさにもどす
  const vv = window.visualViewport, meta = document.querySelector('meta[name="viewport"]');
  if (vv && meta) {
    const base = meta.getAttribute("content");
    let t = 0;
    vv.addEventListener("resize", () => {
      if (vv.scale <= 1.01) return;
      clearTimeout(t);
      t = setTimeout(() => {
        meta.setAttribute("content", "width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no");
        setTimeout(() => meta.setAttribute("content", base), 300);
      }, 150);
    });
  }
})();

const LAB = (() => {
  const $ = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
  let opt = null, bar, stage, toastEl, toastT = 0, scoreEl, timeEl, curLevel = "normal", timerObj = null;
  // 4だんかい。key は "easy" | "normal" | "hard" | "super"
  const LEVELS = [["easy", "イージー", "#2e9e44", "<ruby>小学<rt>しょうがく</rt></ruby> 1〜3<ruby>年<rt>ねん</rt></ruby>"], ["normal", "ノーマル", "#f57c00", "<ruby>小学<rt>しょうがく</rt></ruby> 4<ruby>年<rt>ねん</rt></ruby>〜<ruby>中学<rt>ちゅうがく</rt></ruby>"],
                  ["hard", "ハード", "#d32f2f", "<ruby>高校<rt>こうこう</rt></ruby>・<ruby>農大生<rt>のうだいせい</rt></ruby>"], ["super", "スーパーハード", "#8e24aa", "<ruby>大人<rt>おとな</rt></ruby>も <ruby>手<rt>て</rt></ruby>こずる"]];
  const LEVEL_NAME = { easy: "イージー", normal: "ノーマル", hard: "ハード", super: "スーパーハード" };
  const kanji = () => curLevel !== "easy";
  // 漢字にふりがな：LAB.r("品種", "ひんしゅ") → <ruby>品種<rt>ひんしゅ</rt></ruby>
  const ruby = (k, y) => `<ruby>${k}<rt>${y}</rt></ruby>`;
  // 和梨（にっこり 等）の絵。🍐 は洋梨なので使わない。LAB.nashi() で <svg> の文字列（大きさは font-size で決まる 1em 角）
  const NASHI_SVG = '<svg class="nashi-ic" viewBox="-46 -58 92 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="width:1em;height:1em;vertical-align:-0.12em"><defs><radialGradient id="__ID__" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="42" fx="-14" fy="-16"><stop offset="0" stop-color="#f3cc6c"/><stop offset=".55" stop-color="#c58a26"/><stop offset="1" stop-color="#7a4c0c"/></radialGradient></defs><path d="M0 -34Q2 -44.8 7.2 -52" stroke="#4e2c0e" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="16.8" cy="-47.5" rx="12" ry="5.2" transform="rotate(-28.6 16.8 -47.5)" fill="#2e7d32" stroke="rgba(25,10,0,.85)" stroke-width="2"/><ellipse rx="40" ry="37.2" fill="url(#__ID__)" stroke="rgba(25,10,0,.85)" stroke-width="2.8"/><g fill="rgba(95,55,10,.6)"><circle cx="4.4" cy="0.0" r="1.2"/><circle cx="-5.6" cy="4.8" r="1.2"/><circle cx="0.8" cy="-9.1" r="1.2"/><circle cx="7.1" cy="8.6" r="1.2"/><circle cx="-13.0" cy="-2.1" r="1.2"/><circle cx="12.2" cy="-7.3" r="1.2"/><circle cx="-4.0" cy="14.2" r="1.2"/><circle cx="-7.9" cy="-14.0" r="1.2"/><circle cx="17.0" cy="5.7" r="1.2"/><circle cx="-17.6" cy="6.9" r="1.2"/><circle cx="8.3" cy="-17.0" r="1.2"/><circle cx="6.5" cy="18.6" r="1.2"/><circle cx="-19.1" cy="-10.0" r="1.2"/><circle cx="22.2" cy="-4.8" r="1.2"/><circle cx="-13.3" cy="18.2" r="1.2"/><circle cx="-3.5" cy="-22.5" r="1.2"/><circle cx="19.5" cy="14.8" r="1.2"/><circle cx="-25.9" cy="1.4" r="1.2"/><circle cx="18.6" cy="-17.8" r="1.2"/><circle cx="-0.8" cy="25.5" r="1.2"/><circle cx="-18.4" cy="-19.7" r="1.2"/><circle cx="28.6" cy="3.0" r="1.2"/><circle cx="-23.8" cy="16.1" r="1.2"/><circle cx="6.0" cy="-27.4" r="1.2"/><circle cx="15.9" cy="24.5" r="1.2"/><circle cx="-30.1" cy="-8.2" r="1.2"/><circle cx="28.7" cy="-13.1" r="1.2"/><circle cx="-11.8" cy="28.2" r="1.2"/><circle cx="-12.1" cy="-28.7" r="1.2"/><circle cx="30.3" cy="13.8" r="1.2"/></g><ellipse cx="-15.2" cy="-16.8" rx="8.8" ry="4.8" transform="rotate(-34.4 -15.2 -16.8)" fill="rgba(255,255,255,.35)"/></svg>';
  let nashiN = 0;
  // ---- AI スプライト（labs_sprites.js の window.KD_SPRITES）。無ければ fallback をそのまま返す ----
  const sprUrl = id => { try { return (window.KD_SPRITES || {})[id] || null; } catch (e) { return null; } };
  // HTML 用：<img class="spr">（大きさは font-size／CSS で決まる 1em 高さ）。cls に追加クラス、sty に style
  const spr = (id, fb, cls, sty) => { const u = sprUrl(id); return u ? `<img class="spr${cls ? " " + cls : ""}" src="${u}" alt="" draggable="false"${sty ? ` style="${sty}"` : ""}>` : (fb == null ? "" : fb); };
  // SVG 用：<image>（x,y,w,h の枠に収める）。無ければ fb（SVG 文字列）
  const sprSvg = (id, x, y, w, h, fb, extra) => { const u = sprUrl(id); return u ? `<image href="${u}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"${extra ? " " + extra : ""}/>` : (fb == null ? "" : fb); };
  const nashi = () => NASHI_SVG.replace(/__ID__/g, "labNashi" + (++nashiN));

  // ---- 音（かんたんな合成音） ----
  let actx = null;
  function tone(freq, dur, type = "triangle", vol = 0.18, when = 0) {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  const SFX = {
    tap: () => tone(660, 0.06, "square", 0.08),
    ok: () => { tone(784, 0.1); tone(1175, 0.16, "sine", 0.16, 0.07); },
    ng: () => { tone(196, 0.22, "sawtooth", 0.16); tone(175, 0.25, "sawtooth", 0.12, 0.08); },
    tick: () => tone(880, 0.05, "square", 0.07),
    clear: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "square", 0.11, i * 0.09)),
    start: () => [659, 880].forEach((f, i) => tone(f, 0.14, "square", 0.1, i * 0.1))
  };
  function sfx(n) { (SFX[n] || SFX.tap)(); }

  // ---- べんり ----
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const best = () => { try { return Number(localStorage.getItem("labs_best_" + opt.id) || 0); } catch (e) { return 0; } };
  const saveBest = (s) => { try { if (s > best()) localStorage.setItem("labs_best_" + opt.id, String(s)); } catch (e) {} };
  // どこから来たか：?from=menu（統合メニュー）／?from=lab-fruit（絞り込みメニュー）／なし（単独で開いた）
  const FROM = (() => { try { return new URLSearchParams(location.search).get("from") || ""; } catch (e) { return ""; } })();
  const fromMenu = FROM === "menu" || /^lab-[a-z]+$/.test(FROM);
  function menuUrl() { return FROM === "menu" ? "index.html" : "index.html?lab=" + FROM.slice(4); }
  // 統合メニューから来たときだけメニューへ。単独で開いたときは、このゲームの さいしょの がめん へ
  function goMenu() { if (fromMenu) location.href = menuUrl(); else showTitle(); }


  // ---- 会場ランキング（labs_server.py が あるときだけ。file:// や GitHub Pages では ボタンを 出さない） ----
  const RANK_GAMES = ["ichigo", "yasai", "fruit", "budou", "flower", "ine", "mugi", "dna", "dojo", "kubiaka", "kankyo", "hinshu"];
  let rankP = null;
  // 会場の サーバーが あるか。「ある／ない」が はっきり したときだけ 覚える。
  // 時間切れ・通信エラー（Wi-Fi が こんでいる とき など）は 覚えずに、次に 呼ばれたとき もういちど 確かめる。
  function rankPing() {
    if (rankP) return rankP;
    const p = new Promise(res => {
      const unsure = () => { if (rankP === p) rankP = null; res(false); };
      try {
        if (!/^https?:$/.test(location.protocol) || !window.fetch) return res(false);
        const ac = window.AbortController ? new AbortController() : null;
        const to = setTimeout(() => { if (ac) ac.abort(); unsure(); }, 6000);
        fetch("/api/ping", { cache: "no-store", signal: ac ? ac.signal : undefined })
          .then(r => r.ok ? r.json().catch(() => null) : null).then(j => { clearTimeout(to); res(!!(j && j.ok === true)); })
          .catch(() => { clearTimeout(to); unsure(); });
      } catch (e) { res(false); }
    });
    rankP = p;
    return rankP;
  }
  const HIRA_ROWS = ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "や　ゆ　よ", "らりるれろ", "わをんー　"];
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const DAKU = { "か": "が", "き": "ぎ", "く": "ぐ", "け": "げ", "こ": "ご", "さ": "ざ", "し": "じ", "す": "ず", "せ": "ぜ", "そ": "ぞ", "た": "だ", "ち": "ぢ", "つ": "づ", "て": "で", "と": "ど",
                 "は": "ば", "ひ": "び", "ふ": "ぶ", "へ": "べ", "ほ": "ぼ", "ぱ": "ば", "ぴ": "び", "ぷ": "ぶ", "ぺ": "べ", "ぽ": "ぼ", "う": "ゔ" };
  const HANDAKU = { "は": "ぱ", "ひ": "ぴ", "ふ": "ぷ", "へ": "ぺ", "ほ": "ぽ", "ば": "ぱ", "び": "ぴ", "ぶ": "ぷ", "べ": "ぺ", "ぼ": "ぽ" };
  const SMALL = { "あ": "ぁ", "い": "ぃ", "う": "ぅ", "え": "ぇ", "お": "ぉ", "つ": "っ", "や": "ゃ", "ゆ": "ゅ", "よ": "ょ", "わ": "ゎ" };
  const rev = (m) => { const o = {}; Object.keys(m).forEach(k => { if (!(m[k] in o)) o[m[k]] = k; }); return o; };
  const UNDAKU = rev(DAKU);   // が→か、ば→は（ぱ は DAKU で ば に なる）
  const UNHAND = rev(HANDAKU), UNSMALL = rev(SMALL);
  // 直前の文字を かえる：゛（にごる）・゜（ぱぴぷぺぽ）・小（ちいさい字）。ぜんぶ 2かい おすと もとに もどる
  function modLast(name, kind) {
    if (!name) return name;
    const c = name.slice(-1);
    const n = kind === "daku" ? (UNDAKU[c] || DAKU[c]) : kind === "handaku" ? (HANDAKU[c] || UNHAND[c]) : (SMALL[c] || UNSMALL[c]);
    return n ? name.slice(0, -1) + n : name;
  }
  // ニックネーム入力画面（あそぶ 前に 出す）。ctx = { initial, onOK(name), onCancel() }
  let playerName = "", curName = "";   // この端末で 最後に 入れた 名前（つぎの ゲームでも 出しておく）
  try { const sv = sessionStorage.getItem("labs_nick") || ""; if (/^[\u3041-\u3096\u30A1-\u30FAーA-Za-z0-9]{1,8}$/.test(sv)) playerName = sv; } catch (e) {}
  function openNick(ctx) {
    let name = ctx.initial || "", tab = /^[A-Za-z0-9]+$/.test(name) ? "abc" : "hira", busy = false;
    const ov = $(`<div class="overlay nick" role="dialog" aria-label="ニックネーム">
      <div class="nk-head"><b>ニックネームを いれてね</b><small>ランキングに でるよ。ほんとうの なまえは かかないでね</small></div>
      <div class="nk-slots" aria-live="polite"></div>
      <div class="nk-tabs"><button class="nk-tab" data-t="hira">ひらがな</button><button class="nk-tab" data-t="abc">ABC・123</button></div>
      <div class="nk-keys"></div>
      <div class="nk-mods"><button class="nkey nkmod" data-m="daku">゛</button><button class="nkey nkmod" data-m="handaku">゜</button><button class="nkey nkmod" data-m="small">小</button><button class="nkey nkmod" data-act="del">けす（1字）</button></div>
      <div class="nk-acts"><button class="btn sub" data-act="cancel">もどる</button><button class="btn sub" data-act="clear">ぜんぶ けす</button><button class="btn orange" data-act="ok" disabled>${ctx.okLabel || "OK（はじめる）"}</button></div>
      <div class="nk-msg" role="status"></div></div>`);
    const slots = ov.querySelector(".nk-slots"), keys = ov.querySelector(".nk-keys"), msg = ov.querySelector(".nk-msg"), okb = ov.querySelector('[data-act="ok"]');
    slots.append($(`<span class="nkname"></span>`));
    function draw() {
      const box = slots.firstChild; box.textContent = name; box.classList.toggle("nkempty", !name.length);   // 1 つの 入力らん（文字数の 丸は 出さない）
      okb.disabled = busy || !name.length;
      ov.querySelectorAll(".nkmod[data-m]").forEach(b => { b.style.display = tab === "hira" ? "" : "none"; });
    }
    function fill() {
      keys.className = "nk-keys " + tab; keys.innerHTML = "";
      const cells = tab === "hira" ? [].concat(...HIRA_ROWS.map(r => [...r])) : [...ABC];
      cells.forEach(ch => {
        if (ch === "　") { keys.append($(`<span class="nkey nkgap"></span>`)); return; }
        const b = $(`<button class="nkey" data-c="${ch}">${ch}</button>`); keys.append(b);
      });
    }
    function say(t, bad) { msg.textContent = t; msg.className = "nk-msg" + (bad ? " bad" : ""); }
    function close() { ov.remove(); }
    ov.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || busy) return;
      if (b.classList.contains("nk-tab")) { tab = b.dataset.t; ov.querySelectorAll(".nk-tab").forEach(x => x.classList.toggle("nkon", x === b)); sfx("tap"); fill(); draw(); return; }
      if (b.dataset.c) { if (name.length < 8) { name += b.dataset.c; sfx("tap"); } else { say("これ いじょうは はいらないよ（8もじまで）", true); sfx("ng"); } draw(); return; }
      if (b.dataset.m) { name = modLast(name, b.dataset.m); sfx("tap"); say(""); draw(); return; }
      const act = b.dataset.act;
      if (act === "del") { name = name.slice(0, -1); sfx("tap"); say(""); draw(); }
      else if (act === "cancel") { sfx("tap"); close(); if (ctx.onCancel) ctx.onCancel(); }
      else if (act === "clear") { name = ""; sfx("tap"); say(""); draw(); }
      else if (act === "ok") {
        if (!name.length || busy) return;
        busy = true; draw(); say("かくにん しているよ…");
        const go = () => { playerName = name; try { sessionStorage.setItem("labs_nick", name); } catch (e) {} close(); ctx.onOK(name); };
        const ac = window.AbortController ? new AbortController() : null, to = setTimeout(() => { if (ac) ac.abort(); }, 5000);
        fetch("/api/name", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: ac ? ac.signal : undefined, body: JSON.stringify({ name }) })
          .then(r => r.json().catch(() => ({})))
          .then(j => {
            clearTimeout(to);
            if (j && j.ok) { go(); return; }
            busy = false; sfx("ng");
            say(j && j.reason === "ng" ? "その なまえは つかえないよ" : "その なまえは つかえないよ（ひらがな・カタカナ・ABC・すうじ）", true); draw();
          })
          .catch(() => { clearTimeout(to); go(); });   // つながらない ときは そのまま はじめる（あとで おくる）
      }
    });
    ov.querySelectorAll(".nk-tab").forEach(x => x.classList.toggle("nkon", x.dataset.t === tab));
    fill(); draw();
    stage.append(ov);
  }

  // ---- 画面 ----
  function init(o) {
    opt = o;
    document.documentElement.style.setProperty("--accent", o.color || "#2e7d32");
    document.title = o.title;
    bar = $(`<header id="labbar"><button class="back">${fromMenu ? "◀ メニュー" : "◀ さいしょへ"}</button>
      <div class="ttl">${o.lab ? `<small>${o.lab}</small>` : ""}${o.icon || ""} ${o.title}</div>
      <div class="pill" id="labtime" style="display:none"></div><div class="pill" id="labscore">0 てん</div></header>`);
    stage = document.getElementById("stage") || $(`<main id="stage"></main>`);
    document.body.prepend(bar); if (!stage.parentNode) document.body.append(stage);
    toastEl = $(`<div id="labtoast"></div>`); stage.append(toastEl);
    scoreEl = bar.querySelector("#labscore"); timeEl = bar.querySelector("#labtime");
    bar.querySelector(".back").addEventListener("click", () => { sfx("tap"); goMenu(); });
    // 画面の拡大・スクロールをふせぐ
    document.addEventListener("contextmenu", e => e.preventDefault());
    rankPing();
    showTitle();
  }
  function showBack() { if (bar) bar.querySelector(".back").style.visibility = ""; }
  function clearOverlays() { stage.querySelectorAll(".overlay").forEach(e => e.remove()); }
  function showTitle() {
    stopTimer(); clearOverlays();
    if (bar) bar.querySelector(".back").style.visibility = fromMenu ? "" : "hidden"; setScore(0); timeEl.style.display = "none";
    const b = best();
    const ov = $(`<div class="overlay">
      <div class="icon">${opt.icon || ""}</div>${opt.lab ? `<div class="lab">${opt.lab}</div>` : ""}<h1>${opt.title}</h1>
      <ul class="how">${(opt.how || []).map(l => `<li>${l}</li>`).join("")}</ul>
      <div class="nickchip" style="display:none"><span>なまえ：<b></b> さん</span><button class="btn sub nickchg">かえる</button></div>
      <div class="levels"></div>
      ${b ? `<div class="small">これまでの <ruby>最高<rt>さいこう</rt></ruby>：<b>${b}</b> <ruby>点<rt>てん</rt></ruby></div>` : ""}</div>`);
    const lv = ov.querySelector(".levels");
    const list = opt.levels === false ? [["normal", "スタート", opt.color || "#2e7d32", ""]] : LEVELS;
    list.forEach(([key, name, col, who]) => {
      const bt = $(`<button class="btn lvbtn" style="background:${col}">${name}${who ? `<small>${who}</small>` : ""}</button>`);
      bt.addEventListener("click", () => {
        sfx("start");
        const begin = () => { curLevel = key; ov.remove(); setScore(0); showBack(); opt.onStart(key); };
        if (RANK_GAMES.indexOf(opt.id) < 0) { curName = ""; begin(); return; }
        if (curName) { begin(); return; }                       // 名前は さいしょに 入れて ある
        rankPing().then(ok => {
          if (!ok) { curName = ""; begin(); return; }          // 会場の サーバーが ない とき（GitHub など）は 名前なしで はじめる
          if (stage.querySelector(".overlay.nick")) return;
          openNick({ initial: playerName, onOK: (nm) => { curName = nm; begin(); }, onCancel: () => {} });   // 名前を 入れずに 進んだ とき
        });
      });
      lv.append(bt);
    });
    stage.append(ov);
    // さいしょに 名前を きく（会場の サーバーが ある ときだけ）。入れた 名前は レベルの 上に 出し、「かえる」で 入れなおせる。
    const chip = ov.querySelector(".nickchip");
    const drawChip = () => { chip.style.display = curName ? "" : "none"; chip.querySelector("b").textContent = curName; fitOverlay(ov); };
    const askName = (initial) => openNick({ initial, okLabel: "OK（つぎへ）", onOK: (nm) => { curName = nm; drawChip(); },
                                            onCancel: () => { if (!curName && fromMenu) goMenu(); } });
    chip.querySelector(".nickchg").addEventListener("click", () => { sfx("tap"); askName(curName); });
    drawChip();
    if (RANK_GAMES.indexOf(opt.id) >= 0 && !curName) {
      rankPing().then(ok => { if (ok && !curName && ov.isConnected && !stage.querySelector(".overlay.nick")) askName(playerName); });
    }
  }
  // 中身が画面より長いときは、全体を少し縮めて 1 画面に収める（それでも足りなければスクロール）
  function fitOverlay(ov) {
    try {
      ov.style.zoom = "";
      const need = ov.scrollHeight, have = ov.clientHeight;
      if (need > have + 2) ov.style.zoom = String(Math.max(0.82, (have / need) * 0.98));
    } catch (e) {}
  }
  function setScore(n) { if (scoreEl) scoreEl.textContent = Math.round(n) + (kanji() ? " 点" : " てん"); }
  function setTime(sec) { if (!timeEl) return; timeEl.style.display = ""; timeEl.textContent = (kanji() ? "残り " : "のこり ") + Math.max(0, Math.ceil(sec)) + (kanji() ? " 秒" : " びょう"); }
  function setInfo(text) { if (!timeEl) return; timeEl.style.display = ""; timeEl.textContent = text; }   // 例：「3 / 5 もんめ」
  function stopTimer() { if (timerObj) { clearInterval(timerObj.h); timerObj = null; } }
  // seconds 秒のカウントダウン。onTick(のこり秒) を0.1秒ごと、onEnd() を最後に1回
  function timer(seconds, onTick, onEnd) {
    stopTimer();
    const t0 = performance.now(); let lastWhole = Math.ceil(seconds), paused = 0, pauseAt = 0;
    const me = { h: 0, pause() { if (!pauseAt) pauseAt = performance.now(); }, resume() { if (pauseAt) { paused += performance.now() - pauseAt; pauseAt = 0; } }, stop() { clearInterval(me.h); if (timerObj === me) timerObj = null; } };
    me.h = setInterval(() => {
      if (pauseAt) return;
      const left = seconds - (performance.now() - t0 - paused) / 1000;
      setTime(left);
      const w = Math.ceil(left); if (w !== lastWhole) { lastWhole = w; if (w <= 5 && w > 0) sfx("tick"); }
      if (onTick) onTick(Math.max(0, left));
      if (left <= 0) { me.stop(); if (onEnd) onEnd(); }
    }, 100);
    timerObj = me; setTime(seconds); return me;
  }
  function toast(text, good = true, ms = 900) {
    toastEl.innerHTML = text;   /* <ruby> も使える */ toastEl.className = "show" + (good ? "" : " ng");
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.className = ""; }, ms);
  }
  // 結果画面。stars は 0〜3。message は ほめことば。tips を省くと init の tips から 2 つ選ぶ
  function finish(r) {
    stopTimer(); clearOverlays(); if (timeEl) timeEl.style.display = "none";
    const score = Math.max(0, Math.round(r.score || 0)); setScore(score); saveBest(score);
    const stars = Math.max(0, Math.min(3, r.stars == null ? 0 : r.stars));
    const tips = (r.tips || shuffle(opt.tips || []).slice(0, 2));
    sfx("clear");
    const ov = $(`<div class="overlay">
      <div class="lab">${opt.lab ? opt.lab + "｜" : ""}${opt.title}${opt.levels === false ? "" : "｜" + LEVEL_NAME[curLevel]}</div>
      <div class="stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div>
      <div class="score pop">${score} <ruby>点<rt>てん</rt></ruby></div>
      <div class="big">${r.message || ""}</div>
      ${r.detail ? `<div>${r.detail}</div>` : ""}
      ${tips.length ? `<div class="tips"><b>💡 <ruby>豆知識<rt>まめちしき</rt></ruby></b>${tips.map(t => `<p>${t}</p>`).join("")}</div>` : ""}
      ${opt.booth ? `<div class="booth">👉 ${opt.booth}</div>` : ""}
      <div class="row"><button class="btn orange" id="again">もう<ruby>一度<rt>いちど</rt></ruby></button>${fromMenu ? '<button class="btn sub" id="menu">メニューへ</button>' : ""}</div></div>`);
    ov.querySelector("#again").addEventListener("click", () => { sfx("tap"); showTitle(); });
    const mb = ov.querySelector("#menu"); if (mb) mb.addEventListener("click", () => { sfx("tap"); goMenu(); });
    stage.append(ov);
    fitOverlay(ov);
    // 会場ランキング：名前を 入れて はじめた ときは、自動で ランキングに のせる（聞かない）
    const lvKey = opt.levels === false ? "normal" : curLevel, myName = curName;
    if (myName && RANK_GAMES.indexOf(opt.id) >= 0 && score <= 100000) {
      const box = $(`<div class="rankres">🏆 ランキングに おくっているよ…</div>`);
      ov.querySelector(".row").before(box); fitOverlay(ov);
      let tries = 0;
      const send = () => {
        tries++;
        const ac = window.AbortController ? new AbortController() : null, to = setTimeout(() => { if (ac) ac.abort(); }, 8000);
        fetch("/api/score", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: ac ? ac.signal : undefined,
                              body: JSON.stringify({ game: opt.id, level: lvKey, name: myName, score }) })
          .then(r => r.json().catch(() => ({})).then(j => ({ s: r.status, j })))
          .then(({ s, j }) => {
            clearTimeout(to);
            if (j && j.ok) {
              const lv = opt.levels === false ? "" : LEVEL_NAME[lvKey] + "で ";
              box.innerHTML = `🏆 <b class="rknm"></b> さんは ${lv}<b class="rk">${j.rank}</b><ruby>位<rt>い</rt></ruby>！${j.rank <= 5 && j.shown !== false ? " ランキング<ruby>画面<rt>がめん</rt></ruby>に でるよ！" : ""}`;
              box.querySelector(".rknm").textContent = myName; box.classList.add("ok"); fitOverlay(ov); return;
            }
            if (s === 429 && tries < 4) { setTimeout(send, 3200); return; }
            fail();
          })
          .catch(() => { clearTimeout(to); if (tries < 3) setTimeout(send, 2000); else fail(); });
      };
      const fail = () => {
        box.innerHTML = `ランキングに おくれなかったよ <button class="btn sub" id="rkretry">もういちど おくる</button>`;
        box.querySelector("#rkretry").addEventListener("click", () => { box.textContent = "🏆 ランキングに おくっているよ…"; tries = 0; send(); });
        fitOverlay(ov);
      };
      send();
    }
  }
  return { init, sfx, setScore, setTime, setInfo, timer, stopTimer, toast, finish, showTitle, rand, randInt, pick, shuffle, goMenu,
           get level() { return curLevel; }, get levelName() { return LEVEL_NAME[curLevel]; },
           /* ハード以上＝ヒントを出さない・専門用語を使ってよい */
           get expert() { return curLevel === "hard" || curLevel === "super"; },
           /* ノーマル以上＝ゲームの中身を漢字かなまじりで書く（イージーはひらがな中心） */
           get kanji() { return kanji(); },
           r: ruby, nashi, spr, sprSvg, sprUrl, get stage() { return stage; }, el: $ };
})();
