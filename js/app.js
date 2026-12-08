"use strict";
const state={data:null,category:"全部",accent:"sixian",phoneticTab:"initials",toastTimer:null};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
document.addEventListener("DOMContentLoaded",init);
async function init(){
  bindTabs();bindDictionary();bindStudio();bindPhonetic();
  try{
    const r=await fetch("data/hakka_data.json");
    if(!r.ok)throw Error("HTTP "+r.status);
    state.data=await r.json();
    if(!Array.isArray(state.data.pinyin_entries)||!Array.isArray(state.data.song_themes)||!Array.isArray(state.data.music_genres))throw Error("資料格式不完整");
    renderPhonetic();renderFilters();renderDictionary();
    fillSelect($("#theme-select"),state.data.song_themes);
    fillSelect($("#genre-select"),state.data.music_genres);
    renderInspiration();
  }catch(e){
    console.warn("詞庫載入失敗",e);
    $("#load-error").hidden=false;
    $("#result-count").textContent="詞庫尚未載入";
  }
}
function bindTabs(){
  $$(".tab-button").forEach(b=>b.addEventListener("click",()=>{
    $$(".tab-button").forEach(x=>{x.classList.toggle("is-active",x===b);x.setAttribute("aria-selected",String(x===b))});
    $("#dictionary-panel").hidden=b.dataset.tab!=="dictionary";
    $("#studio-panel").hidden=b.dataset.tab!=="studio";
  }));
}
function bindPhonetic(){
  $$("[data-phonetic]").forEach(b=>b.addEventListener("click",()=>{
    state.phoneticTab=b.dataset.phonetic;
    $$("[data-phonetic]").forEach(x=>x.classList.toggle("is-active",x===b));
    renderPhonetic();
  }));
}
function renderPhonetic(){
  const box=$("#phonetic-content");
  if(!box||!state.data||!state.data.phonetic_system)return;
  box.replaceChildren();
  const sys=state.data.phonetic_system;
  if(state.phoneticTab==="initials"){
    const grid=document.createElement("div");grid.className="phonetic-grid";
    sys.initials.forEach(item=>{
      const d=document.createElement("div");d.className="phonetic-item";
      const h=document.createElement("div");
      const st=document.createElement("strong");st.textContent=item.symbol;
      const ipa=document.createElement("span");ipa.className="ipa";ipa.textContent=item.ipa+" · "+item.dialect;
      h.append(st,ipa);
      const ex=document.createElement("p");ex.textContent="例："+item.example;
      const nt=document.createElement("p");nt.textContent=item.note;
      d.append(h,ex,nt);grid.append(d);
    });
    box.append(grid);
  }else if(state.phoneticTab==="finals"){
    const grid=document.createElement("div");grid.className="phonetic-grid";
    grid.style.gridTemplateColumns="repeat(auto-fill,minmax(240px,1fr))";
    sys.finals_groups.forEach(item=>{
      const d=document.createElement("div");d.className="phonetic-item";
      const st=document.createElement("strong");st.textContent=item.group;
      const p=document.createElement("p");p.textContent=item.items;
      d.append(st,p);grid.append(d);
    });
    box.append(grid);
  }else{
    const tbl=document.createElement("table");tbl.className="phonetic-table";
    const thead=document.createElement("thead");
    thead.innerHTML="<tr><th>調類</th><th>四縣腔</th><th>海陸腔</th><th>舉例</th></tr>";
    const tbody=document.createElement("tbody");
    sys.tones.forEach(t=>{
      const tr=document.createElement("tr");
      [t.name,t.sixian,t.hailu,t.example].forEach(val=>{
        const td=document.createElement("td");td.textContent=val;tr.append(td);
      });
      tbody.append(tr);
    });
    tbl.append(thead,tbody);box.append(tbl);
  }
}
function bindDictionary(){
  $("#search-input").addEventListener("input",renderDictionary);
  $("#clear-search").addEventListener("click",()=>{$("#search-input").value="";renderDictionary();$("#search-input").focus()});
  $("#reset-filters").addEventListener("click",()=>{$("#search-input").value="";state.category="全部";renderFilters();renderDictionary()});
  $$('input[name="accent"]').forEach(x=>x.addEventListener("change",()=>{state.accent=x.value;renderDictionary()}));
}
function bindStudio(){
  $("#theme-select").addEventListener("change",renderInspiration);
  $("#genre-select").addEventListener("change",renderPrompt);
  $("#voice-select").addEventListener("change",renderPrompt);
  $("#randomize-button").addEventListener("click",randomize);
  $("#copy-prompt").addEventListener("click",()=>copyText($("#prompt-textarea").value));
  $("#copy-inspiration").addEventListener("click",()=>copyText(fullInspiration()));
}
function renderFilters(){
  const box=$("#category-filters");box.replaceChildren();
  ["全部",...new Set(state.data.pinyin_entries.map(x=>x.category))].forEach(c=>{
    const b=document.createElement("button");b.type="button";
    b.className="filter-chip"+(state.category===c?" is-active":"");
    b.textContent=c;b.setAttribute("aria-pressed",String(state.category===c));
    b.addEventListener("click",()=>{state.category=c;renderFilters();renderDictionary()});
    box.append(b);
  });
}
function renderDictionary(){
  if(!state.data)return;
  const q=$("#search-input").value.trim().toLocaleLowerCase();
  const list=state.data.pinyin_entries.filter(x=>(state.category==="全部"||x.category===state.category)&&[x.hakka_word,x.mandarin,x.sixian_pinyin,x.hailu_pinyin,x.english_approx,x.japanese_approx].join(" ").toLocaleLowerCase().includes(q));
  $("#result-count").textContent="共找到 "+list.length+" 筆詞彙";
  $("#empty-state").hidden=list.length>0;
  const grid=$("#dictionary-grid");grid.replaceChildren();
  list.forEach(x=>grid.append(card(x)));
}
function card(x){
  const c=document.createElement("article");c.className="word-card card";
  const top=document.createElement("div");top.className="word-card-top";
  const tag=document.createElement("span");tag.className="category-tag";tag.textContent=x.category;top.append(tag);
  const h=document.createElement("h3");h.textContent=x.hakka_word;
  const m=document.createElement("p");m.className="mandarin";m.textContent=x.mandarin;
  c.append(top,h,m);
  if(state.accent!=="hailu")c.append(pinyin("四縣腔",x.sixian_pinyin));
  if(state.accent!=="sixian")c.append(pinyin("海陸腔",x.hailu_pinyin));
  c.append(pinyin("English",x.english_approx),pinyin("日本語",x.japanese_approx));
  const n=document.createElement("p");n.className="word-note";n.textContent="發音／文化小註："+x.tone_note;
  const e=document.createElement("p");e.className="word-example";e.textContent="例句："+x.example;
  const actions=document.createElement("div");actions.className="word-card-actions";
  const b=document.createElement("button");b.type="button";b.className="button button-secondary copy-word";b.textContent="複製拼音";
  b.addEventListener("click",()=>{
    let p=state.accent==="hailu"?x.hailu_pinyin:state.accent==="both"?"四縣 "+x.sixian_pinyin+"／海陸 "+x.hailu_pinyin:x.sixian_pinyin;
    copyText(x.hakka_word+"（"+p+"）");
  });
  actions.append(b);c.append(n,e,actions);return c;
}
function pinyin(label,value){
  const r=document.createElement("div");r.className="pinyin-row";
  const l=document.createElement("span");l.className="pinyin-label";l.textContent=label;
  const v=document.createElement("span");v.className="pinyin-value";v.textContent=value;
  r.append(l,v);return r;
}
function fillSelect(el,items){el.replaceChildren();items.forEach(x=>{const o=document.createElement("option");o.value=x.id;o.textContent=x.name;el.append(o)})}
function theme(){return state.data.song_themes.find(x=>x.id===$("#theme-select").value)}
function genre(){return state.data.music_genres.find(x=>x.id===$("#genre-select").value)}
function renderInspiration(){
  if(!state.data)return;
  const t=theme();if(!t)return;
  $("#selected-theme-name").textContent=t.name;
  const moods=$("#theme-moods");moods.replaceChildren();
  t.mood_tags.forEach(x=>{const s=document.createElement("span");s.className="mood-tag";s.textContent=x;moods.append(s)});
  $("#verse-idea").textContent=t.verse_idea;
  $("#chorus-idea").textContent=t.chorus_idea;
  $("#bridge-idea").textContent=t.bridge_idea;
  $("#sample-lyric").textContent=t.sample_lyric||"";
  const box=$("#recommended-words");box.replaceChildren();
  t.recommended_words.forEach(w=>{
    const b=document.createElement("button");b.type="button";b.className="word-chip";b.textContent=w;
    b.addEventListener("click",()=>wordDetail(w));box.append(b);
  });
  $("#word-detail").hidden=true;
  renderPrompt();
}
function wordDetail(w){
  const x=state.data.pinyin_entries.find(e=>e.hakka_word===w),d=$("#word-detail");
  if(!x)return;
  d.replaceChildren();
  const h=document.createElement("h4");h.textContent=x.hakka_word+"｜"+x.mandarin;d.append(h);
  ["四縣腔："+x.sixian_pinyin,"海陸腔："+x.hailu_pinyin,"English: "+x.english_approx,"日本語："+x.japanese_approx].forEach(t=>{
    const p=document.createElement("p");p.textContent=t;d.append(p);
  });
  d.hidden=false;
}
function renderPrompt(){
  if(!state.data)return;
  const t=theme(),g=genre();if(!t||!g)return;
  $("#prompt-textarea").value=g.prompt_template+" Theme: "+t.name+". Emotional direction: "+t.mood_tags.join(", ")+". Vocal setup: "+$("#voice-select").value+". Include natural Taiwanese Hakka lyrics and weave in these words where appropriate: "+t.recommended_words.join(", ")+". Create a memorable chorus, clear verse-chorus structure, and an emotionally evolving bridge. Respect Hakka pronunciation and cultural context.";
}
function randomize(){
  if(!state.data)return;
  $("#theme-select").selectedIndex=Math.floor(Math.random()*state.data.song_themes.length);
  $("#genre-select").selectedIndex=Math.floor(Math.random()*state.data.music_genres.length);
  $("#voice-select").selectedIndex=Math.floor(Math.random()*$("#voice-select").options.length);
  renderInspiration();
  toast("新的創作組合已準備好！");
}
function fullInspiration(){
  const t=theme(),g=genre(),words=t.recommended_words.map(w=>{
    const x=state.data.pinyin_entries.find(e=>e.hakka_word===w);
    return x?x.hakka_word+"（四縣："+x.sixian_pinyin+"；海陸："+x.hailu_pinyin+"；華語："+x.mandarin+"；English: "+x.english_approx+"；日本語："+x.japanese_approx+"）":w;
  });
  return [
    "主題："+t.name,
    "情緒："+t.mood_tags.join("、"),
    "曲風："+g.name+"（"+g.bpm+"）",
    "人聲："+$("#voice-select").selectedOptions[0].textContent,
    "",
    "Verse（主歌）："+t.verse_idea,
    "Chorus（副歌）："+t.chorus_idea,
    "Bridge（橋段）："+t.bridge_idea,
    "示範副歌："+(t.sample_lyric||""),
    "",
    "推薦客語詞彙：\n- "+words.join("\n- "),
    "",
    "AI Prompt：\n"+$("#prompt-textarea").value
  ].join("\n");
}
async function copyText(text){
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);
    else if(!fallback(text))throw Error("copy unavailable");
    toast("已複製到剪貼簿！");
  }catch(e){
    console.warn("複製失敗",e);
    toast("複製失敗，請手動選取文字。");
  }
}
function fallback(text){
  const t=document.createElement("textarea");t.value=text;t.setAttribute("readonly","");
  t.style.position="fixed";t.style.opacity="0";document.body.append(t);t.select();
  let ok=false;try{ok=document.execCommand("copy")}catch(e){console.warn(e)}
  t.remove();return ok;
}
function toast(msg){
  const el=$("#toast");el.textContent=msg;el.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer=setTimeout(()=>el.classList.remove("is-visible"),2500);
}
