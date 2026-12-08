"use strict";
const PAGE_SIZE = 48;
const state = {
  data: null,
  allEntries: [],
  filteredEntries: [],
  visibleCount: PAGE_SIZE,
  fullDictLoaded: false,
  category: "全部",
  accent: "sixian",
  phoneticTab: "initials",
  searchTimer: null,
  toastTimer: null
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const normalize = s => (s || "").toLocaleLowerCase().replace(/[ˊˇˋ⁺\s]/g, "");

document.addEventListener("DOMContentLoaded", init);

async function init() {
  bindTabs();
  bindDictionary();
  bindStudio();
  bindPhonetic();
  try {
    const r = await fetch("data/hakka_data.json");
    if (!r.ok) throw Error("HTTP " + r.status);
    state.data = await r.json();
    if (!Array.isArray(state.data.pinyin_entries) || !Array.isArray(state.data.song_themes) || !Array.isArray(state.data.music_genres)) {
      throw Error("資料格式不完整");
    }
    state.allEntries = state.data.pinyin_entries.map(prepareEntry);
    renderPhonetic();
    renderFilters();
    renderDictionary(true);
    fillSelect($("#theme-select"), state.data.song_themes);
    fillSelect($("#genre-select"), state.data.music_genres);
    renderInspiration();
    loadFullDictionary();
  } catch (e) {
    console.warn("詞庫載入失敗", e);
    $("#load-error").hidden = false;
    $("#result-count").textContent = "詞庫尚未載入";
  }
}

function prepareEntry(x) {
  const sx = x.sixian_pinyin || x.sx || "";
  const hl = x.hailu_pinyin || x.hl || "";
  const word = x.hakka_word || x.w || "";
  const mandarin = x.mandarin || x.m || "";
  const en = x.english_approx || "";
  const ja = x.japanese_approx || "";
  return {
    hakka_word: word,
    category: x.category || "教育部辭典",
    mandarin: mandarin,
    sixian_pinyin: sx,
    hailu_pinyin: hl,
    english_approx: en,
    japanese_approx: ja,
    tone_note: x.tone_note || "",
    example: x.example || x.ex || "",
    pos: x.pos || "",
    is_moe: !x.category,
    _wLower: word.toLocaleLowerCase(),
    _searchNorm: normalize([word, mandarin, sx, hl, en, ja].join(" "))
  };
}

async function loadFullDictionary() {
  try {
    $("#result-count").textContent = "精選詞庫已就緒，正在載入教育部完整辭典…";
    const r = await fetch("data/hakka_dict_full.json");
    if (!r.ok) return;
    const fullRaw = await r.json();
    if (!Array.isArray(fullRaw)) return;
    const fullPrepared = fullRaw.map(prepareEntry);
    state.allEntries = state.allEntries.concat(fullPrepared);
    state.fullDictLoaded = true;
    renderFilters();
    renderDictionary(false);
  } catch (e) {
    console.warn("完整辭典載入略過", e);
  }
}

function bindTabs() {
  $$(".tab-button").forEach(b => b.addEventListener("click", () => {
    $$(".tab-button").forEach(x => {
      x.classList.toggle("is-active", x === b);
      x.setAttribute("aria-selected", String(x === b));
    });
    $("#dictionary-panel").hidden = b.dataset.tab !== "dictionary";
    $("#studio-panel").hidden = b.dataset.tab !== "studio";
  }));
}

function bindPhonetic() {
  $$("[data-phonetic]").forEach(b => b.addEventListener("click", () => {
    state.phoneticTab = b.dataset.phonetic;
    $$("[data-phonetic]").forEach(x => x.classList.toggle("is-active", x === b));
    renderPhonetic();
  }));
}

function renderPhonetic() {
  const box = $("#phonetic-content");
  if (!box || !state.data || !state.data.phonetic_system) return;
  box.replaceChildren();
  const sys = state.data.phonetic_system;
  if (state.phoneticTab === "initials") {
    const grid = document.createElement("div");
    grid.className = "phonetic-grid";
    sys.initials.forEach(item => {
      const d = document.createElement("div");
      d.className = "phonetic-item";
      const h = document.createElement("div");
      const st = document.createElement("strong");
      st.textContent = item.symbol;
      const ipa = document.createElement("span");
      ipa.className = "ipa";
      ipa.textContent = item.ipa + " · " + item.dialect;
      h.append(st, ipa);
      const ex = document.createElement("p");
      ex.textContent = "例：" + item.example;
      const nt = document.createElement("p");
      nt.textContent = item.note;
      d.append(h, ex, nt);
      grid.append(d);
    });
    box.append(grid);
  } else if (state.phoneticTab === "finals") {
    const grid = document.createElement("div");
    grid.className = "phonetic-grid";
    grid.style.gridTemplateColumns = "repeat(auto-fill,minmax(240px,1fr))";
    sys.finals_groups.forEach(item => {
      const d = document.createElement("div");
      d.className = "phonetic-item";
      const st = document.createElement("strong");
      st.textContent = item.group;
      const p = document.createElement("p");
      p.textContent = item.items;
      d.append(st, p);
      grid.append(d);
    });
    box.append(grid);
  } else {
    const tbl = document.createElement("table");
    tbl.className = "phonetic-table";
    const thead = document.createElement("thead");
    thead.innerHTML = "<tr><th>調類</th><th>四縣腔</th><th>海陸腔</th><th>舉例</th></tr>";
    const tbody = document.createElement("tbody");
    sys.tones.forEach(t => {
      const tr = document.createElement("tr");
      [t.name, t.sixian, t.hailu, t.example].forEach(val => {
        const td = document.createElement("td");
        td.textContent = val;
        tr.append(td);
      });
      tbody.append(tr);
    });
    tbl.append(thead, tbody);
    box.append(tbl);
  }
}

function bindDictionary() {
  $("#search-input").addEventListener("input", () => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => renderDictionary(true), 120);
  });
  $("#clear-search").addEventListener("click", () => {
    $("#search-input").value = "";
    renderDictionary(true);
    $("#search-input").focus();
  });
  $("#reset-filters").addEventListener("click", () => {
    $("#search-input").value = "";
    state.category = "全部";
    renderFilters();
    renderDictionary(true);
  });
  $$('input[name="accent"]').forEach(x => x.addEventListener("change", () => {
    state.accent = x.value;
    renderDictionary(false);
  }));
  $("#load-more-btn").addEventListener("click", () => {
    state.visibleCount += PAGE_SIZE;
    paintCards();
  });
}

function bindStudio() {
  $("#theme-select").addEventListener("change", renderInspiration);
  $("#genre-select").addEventListener("change", renderPrompt);
  $("#voice-select").addEventListener("change", renderPrompt);
  $("#randomize-button").addEventListener("click", randomize);
  $("#copy-prompt").addEventListener("click", () => copyText($("#prompt-textarea").value));
  $("#copy-inspiration").addEventListener("click", () => copyText(fullInspiration()));
}

function renderFilters() {
  const box = $("#category-filters");
  box.replaceChildren();
  const cats = ["全部", ...new Set(state.allEntries.map(x => x.category))];
  cats.forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-chip" + (state.category === c ? " is-active" : "");
    b.textContent = c === "教育部辭典" ? "教育部辭典 (15,400+)" : c;
    b.setAttribute("aria-pressed", String(state.category === c));
    b.addEventListener("click", () => {
      state.category = c;
      renderFilters();
      renderDictionary(true);
    });
    box.append(b);
  });
}

function renderDictionary(resetPage = true) {
  if (!state.data) return;
  if (resetPage) state.visibleCount = PAGE_SIZE;
  const rawQ = $("#search-input").value.trim().toLocaleLowerCase();
  const qNorm = normalize(rawQ);
  let list = state.allEntries.filter(x => {
    if (state.category !== "全部" && x.category !== state.category) return false;
    if (!qNorm) return true;
    return x._searchNorm.includes(qNorm);
  });

  if (qNorm) {
    list.sort((a, b) => scoreMatch(b, rawQ) - scoreMatch(a, rawQ));
  } else {
    list.sort((a, b) => (a.hakka_word.includes("□") ? 1 : 0) - (b.hakka_word.includes("□") ? 1 : 0));
  }

  state.filteredEntries = list;
  const suffix = state.fullDictLoaded ? "" : "（精選詞庫）";
  $("#result-count").textContent = "共找到 " + list.length.toLocaleString() + " 筆詞彙" + suffix;
  $("#empty-state").hidden = list.length > 0;
  paintCards();
}

function scoreMatch(x, rawQ) {
  if (x._wLower === rawQ) return 4;
  if (x._wLower.startsWith(rawQ)) return 3;
  if (x._wLower.includes(rawQ)) return 2;
  if (!x.is_moe) return 1;
  return 0;
}

function paintCards() {
  const grid = $("#dictionary-grid");
  grid.replaceChildren();
  const slice = state.filteredEntries.slice(0, state.visibleCount);
  const frag = document.createDocumentFragment();
  slice.forEach(x => frag.append(card(x)));
  grid.append(frag);

  const hasMore = state.filteredEntries.length > state.visibleCount;
  $("#load-more-wrap").hidden = !hasMore;
  if (hasMore) {
    const remaining = state.filteredEntries.length - state.visibleCount;
    $("#load-more-hint").textContent = `目前顯示 ${slice.length.toLocaleString()} / ${state.filteredEntries.length.toLocaleString()} 筆（還有 ${remaining.toLocaleString()} 筆）`;
  }
}

function card(x) {
  const c = document.createElement("article");
  c.className = "word-card card";
  const top = document.createElement("div");
  top.className = "word-card-top";
  const tag = document.createElement("span");
  tag.className = "category-tag" + (x.is_moe ? " category-tag-moe" : "");
  tag.textContent = x.category;
  top.append(tag);
  if (x.pos) {
    const pos = document.createElement("span");
    pos.className = "pos-tag";
    pos.textContent = x.pos;
    top.append(pos);
  }
  const h = document.createElement("h3");
  h.textContent = x.hakka_word;
  const m = document.createElement("p");
  m.className = "mandarin";
  m.textContent = x.mandarin || "（暫無華語釋義）";
  c.append(top, h, m);

  if (state.accent !== "hailu" && x.sixian_pinyin) c.append(pinyin("四縣腔", x.sixian_pinyin));
  if (state.accent !== "sixian" && x.hailu_pinyin) c.append(pinyin("海陸腔", x.hailu_pinyin));
  if (x.english_approx) c.append(pinyin("English", x.english_approx));
  if (x.japanese_approx) c.append(pinyin("日本語", x.japanese_approx));

  if (x.tone_note) {
    const n = document.createElement("p");
    n.className = "word-note";
    n.textContent = "發音／文化小註：" + x.tone_note;
    c.append(n);
  }
  if (x.example) {
    const e = document.createElement("p");
    e.className = "word-example";
    e.textContent = "例句：" + x.example;
    c.append(e);
  }
  const actions = document.createElement("div");
  actions.className = "word-card-actions";
  const b = document.createElement("button");
  b.type = "button";
  b.className = "button button-secondary copy-word";
  b.textContent = "複製拼音";
  b.addEventListener("click", () => {
    let p = state.accent === "hailu" ? (x.hailu_pinyin || x.sixian_pinyin)
      : state.accent === "both" ? [x.sixian_pinyin ? "四縣 " + x.sixian_pinyin : "", x.hailu_pinyin ? "海陸 " + x.hailu_pinyin : ""].filter(Boolean).join("／")
      : (x.sixian_pinyin || x.hailu_pinyin);
    copyText(x.hakka_word + "（" + p + "）");
  });
  actions.append(b);
  c.append(actions);
  return c;
}

function pinyin(label, value) {
  const r = document.createElement("div");
  r.className = "pinyin-row";
  const l = document.createElement("span");
  l.className = "pinyin-label";
  l.textContent = label;
  const v = document.createElement("span");
  v.className = "pinyin-value";
  v.textContent = value;
  r.append(l, v);
  return r;
}

function fillSelect(el, items) {
  el.replaceChildren();
  items.forEach(x => {
    const o = document.createElement("option");
    o.value = x.id;
    o.textContent = x.name;
    el.append(o);
  });
}

function theme() { return state.data.song_themes.find(x => x.id === $("#theme-select").value); }
function genre() { return state.data.music_genres.find(x => x.id === $("#genre-select").value); }

function renderInspiration() {
  if (!state.data) return;
  const t = theme();
  if (!t) return;
  $("#selected-theme-name").textContent = t.name;
  const moods = $("#theme-moods");
  moods.replaceChildren();
  t.mood_tags.forEach(x => {
    const s = document.createElement("span");
    s.className = "mood-tag";
    s.textContent = x;
    moods.append(s);
  });
  $("#verse-idea").textContent = t.verse_idea;
  $("#chorus-idea").textContent = t.chorus_idea;
  $("#bridge-idea").textContent = t.bridge_idea;
  $("#sample-lyric").textContent = t.sample_lyric || "";
  const box = $("#recommended-words");
  box.replaceChildren();
  t.recommended_words.forEach(w => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "word-chip";
    b.textContent = w;
    b.addEventListener("click", () => wordDetail(w));
    box.append(b);
  });
  $("#word-detail").hidden = true;
  renderPrompt();
}

function wordDetail(w) {
  const x = state.allEntries.find(e => e.hakka_word === w), d = $("#word-detail");
  if (!x) return;
  d.replaceChildren();
  const h = document.createElement("h4");
  h.textContent = x.hakka_word + "｜" + x.mandarin;
  d.append(h);
  const rows = [
    x.sixian_pinyin ? "四縣腔：" + x.sixian_pinyin : "",
    x.hailu_pinyin ? "海陸腔：" + x.hailu_pinyin : "",
    x.english_approx ? "English: " + x.english_approx : "",
    x.japanese_approx ? "日本語：" + x.japanese_approx : ""
  ].filter(Boolean);
  rows.forEach(t => {
    const p = document.createElement("p");
    p.textContent = t;
    d.append(p);
  });
  d.hidden = false;
}

function renderPrompt() {
  if (!state.data) return;
  const t = theme(), g = genre();
  if (!t || !g) return;
  $("#prompt-textarea").value = g.prompt_template + " Theme: " + t.name + ". Emotional direction: " + t.mood_tags.join(", ") + ". Vocal setup: " + $("#voice-select").value + ". Include natural Taiwanese Hakka lyrics and weave in these words where appropriate: " + t.recommended_words.join(", ") + ". Create a memorable chorus, clear verse-chorus structure, and an emotionally evolving bridge. Respect Hakka pronunciation and cultural context.";
}

function randomize() {
  if (!state.data) return;
  $("#theme-select").selectedIndex = Math.floor(Math.random() * state.data.song_themes.length);
  $("#genre-select").selectedIndex = Math.floor(Math.random() * state.data.music_genres.length);
  $("#voice-select").selectedIndex = Math.floor(Math.random() * $("#voice-select").options.length);
  renderInspiration();
  toast("新的創作組合已準備好！");
}

function fullInspiration() {
  const t = theme(), g = genre(), words = t.recommended_words.map(w => {
    const x = state.allEntries.find(e => e.hakka_word === w);
    return x ? x.hakka_word + "（四縣：" + x.sixian_pinyin + "；海陸：" + x.hailu_pinyin + "；華語：" + x.mandarin + (x.english_approx ? "；English: " + x.english_approx : "") + (x.japanese_approx ? "；日本語：" + x.japanese_approx : "") + "）" : w;
  });
  return [
    "主題：" + t.name,
    "情緒：" + t.mood_tags.join("、"),
    "曲風：" + g.name + "（" + g.bpm + "）",
    "人聲：" + $("#voice-select").selectedOptions[0].textContent,
    "",
    "Verse（主歌）：" + t.verse_idea,
    "Chorus（副歌）：" + t.chorus_idea,
    "Bridge（橋段）：" + t.bridge_idea,
    "示範副歌：" + (t.sample_lyric || ""),
    "",
    "推薦客語詞彙：\n- " + words.join("\n- "),
    "",
    "AI Prompt：\n" + $("#prompt-textarea").value
  ].join("\n");
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("已複製到剪貼簿！");
  } catch (e) {
    toast("複製失敗，請手動選取複製");
  }
}

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
}
