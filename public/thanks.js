/* 自製感謝狀：課程管理「🏅 自製感謝狀」（空白開始）／各課程「🏅 感謝狀」（帶入講師、專題、日期）
   版面照公勝感謝狀（540×780pt），背景 /thanks/bg.jpg、簽名 /thanks/sign.png；下載 PDF（列印→另存 PDF）或 PNG，不存檔 */
(function(){
  const DEF_THANKS = "感謝您無私的分享銷售經驗與專業技巧，\n讓同仁受益良多，開創更高績效。";
  const DEF_CLOSE = "謹致此狀 以表謝忱";
  const KAI = '"DFKai-SB","BiauKai","標楷體","LXGW WenKai TC","Kaiti TC",serif';
  const HEI = '"Microsoft JhengHei","微軟正黑體","Noto Sans TC","PingFang TC",sans-serif';
  const TY = { list:[], cur:0, src:"", busy:false, msg:"", course:null };

  /* ---------- 樣式 ---------- */
  const st = document.createElement("style");
  st.textContent = `
#ty{position:fixed;inset:0;z-index:225;background:#e7e9ec;overflow:auto;overscroll-behavior:contain}
#ty[hidden]{display:none}
#ty .ty-bar{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 16px;background:var(--surface);border-bottom:1px solid var(--line);color:var(--ink)}
#ty .ty-bar b{margin-right:auto;font-size:16px}
#ty .ty-main{display:grid;grid-template-columns:minmax(300px,420px) 1fr;gap:16px;padding:16px;align-items:start;max-width:1200px;margin:0 auto}
@media (max-width:820px){#ty .ty-main{grid-template-columns:1fr}}
#ty .ty-form{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;color:var(--ink)}
#ty .ty-form label{font-size:13px;color:var(--muted);display:flex;flex-direction:column;gap:3px}
#ty .ty-form input,#ty .ty-form textarea{font-size:16px;padding:7px 9px}
#ty .ty-form textarea{min-height:64px;resize:vertical}
#ty .ty-row{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}
#ty .ty-row>label{flex:1;min-width:0}
#ty .ty-row input.n{width:4.2em;text-align:center}
#ty .ty-row .t{font-size:15px;color:var(--ink);padding-bottom:9px}
#ty .ty-src{border:1px dashed var(--accent);border-radius:10px;padding:10px;background:var(--accent-soft);display:flex;flex-direction:column;gap:8px}
#ty .ty-src textarea{min-height:70px;font-size:14px}
#ty .ty-msg{font-size:13px;color:var(--ink)}
#ty .ty-msg.err{color:var(--danger)}
#ty .ty-tabs{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#ty .ty-tabs .btn{font-size:13px;padding:4px 10px}
#ty .ty-hint{font-size:12.5px;color:var(--muted);margin:0}
#ty .ty-sec{font-size:13.5px;font-weight:700;color:var(--ink);border-top:1px solid var(--line);padding-top:8px;margin-top:2px}
#ty .ty-prev{display:flex;flex-direction:column;align-items:center;gap:16px}
#ty .ty-wrap{box-shadow:0 2px 12px rgba(0,0,0,.2)}
.ty-page{position:relative;width:540pt;height:780pt;background:#fff url(/thanks/bg.jpg) center/100% 100% no-repeat;color:#111;overflow:hidden;font-family:${HEI};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ty-page>*{position:absolute;margin:0;white-space:nowrap}
.ty-page .ty-h{top:170pt;left:0;right:0;text-align:center;font-size:60pt;font-weight:900;letter-spacing:44pt;text-indent:44pt;line-height:1.3}
.ty-page .ty-div{left:168pt;top:262pt;font-family:${KAI};font-size:25pt;font-weight:700;line-height:1.2}
.ty-page .ty-zi{left:54pt;top:318pt;font-family:${KAI};font-size:24pt;font-weight:700;line-height:1.2}
.ty-page .ty-who{left:150pt;top:298pt;right:30pt;display:flex;align-items:baseline;gap:26pt;font-family:${KAI};font-weight:700;line-height:1.25}
.ty-page .ty-who .nm{font-size:54pt;letter-spacing:2pt}
.ty-page .ty-who .tt{font-size:28pt;letter-spacing:1pt}
.ty-page .ty-body{left:54pt;top:372pt;width:440pt;white-space:normal;font-size:18pt;line-height:30pt}
.ty-page .ty-body p{margin:0}
.ty-page .ty-body .tp{font-weight:700}
.ty-page .ty-body .cl{font-weight:700;font-size:20pt;margin-top:10pt}
.ty-page .ty-sig{left:205pt;top:592pt;font-size:17pt;line-height:26pt}
.ty-page .ty-img{left:325pt;top:576pt;width:165pt;height:89pt}
.ty-page .ty-d{top:690pt;width:60pt;text-align:center;font-size:17pt;line-height:1.2}
@media print{
  body.ty-printing>*:not(#ty){display:none!important}
  body.ty-printing #ty{position:static;overflow:visible;background:none;height:auto!important}
  body.ty-printing #ty .ty-bar,body.ty-printing #ty .ty-form{display:none!important}
  body.ty-printing #ty .ty-main{display:block;padding:0;max-width:none}
  body.ty-printing #ty .ty-prev{display:block}
  body.ty-printing #ty .ty-wrap{box-shadow:none;zoom:1!important;transform:none!important;width:auto!important;height:auto!important;break-after:page}
  body.ty-printing #ty .ty-wrap:last-child{break-after:auto}
  body.ty-printing #ty .ty-scale{transform:none!important}
}`;
  document.head.appendChild(st);
  const pageSt = document.createElement("style"); document.head.appendChild(pageSt);
  let fontLoaded = false;
  const loadKai = () => { if(fontLoaded) return; fontLoaded = true; const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&display=swap"; document.head.appendChild(l); };

  const box = document.createElement("div"); box.id = "ty"; box.hidden = true; box.setAttribute("role","dialog"); box.setAttribute("aria-label","自製感謝狀");
  document.body.appendChild(box);

  /* ---------- 資料 ---------- */
  const today = new Date();
  const blank = () => ({ division:"", name:"", title:"", place:"高雄業務中心", m:String(today.getMonth()+1), d:String(today.getDate()), event:"早會", topic:"", thanks:DEF_THANKS, close:DEF_CLOSE, y:String(today.getFullYear()), m2:"", d2:"", same:true });
  const pad = s => String(s||"").trim();
  // 從課程找講師：講師欄，或介紹裡「講師：○○」
  function thanksSpeakers(c){
    let s = pad(c && c.instructor);
    if(!s){ const t = [c && c.detail, c && c.summary].filter(Boolean).join("\n"); const m = t.match(/(?:講師|主講(?:人)?|分享人)\s*[:：]\s*([^\n，,。（(]{2,30})/); if(m) s = m[1]; }
    return s ? s.split(/[、,，\/／&＆]|\s+和\s+|\s+與\s+/).map(x=>x.replace(/\s+/g," ").trim()).filter(x=>x.length>=2 && x.length<=12) : [];
  }
  window.thanksSpeakers = thanksSpeakers;
  const TITLE_RE = /(經理|總監|協理|副理|襄理|主任|處長|顧問|專員|主管|業務|總經理|董事|執行長|講師|老師|教授|師)$/;
  // 名字＋事業部／職稱：從各課程官方名單找同名的人
  function lookup(name){
    const n = typeof normName==="function" ? normName(name) : name;
    const out = { division:"", title:"" };
    for(const c of (S.courses||[])){
      let list = []; try{ list = officialFor(c.id) || []; }catch(_){}
      for(const p of list){
        if((typeof normName==="function"?normName(p.name):p.name)!==n) continue;
        if(!out.division && p.division) out.division = p.division;
        if(!out.title && p.title && TITLE_RE.test(p.title)) out.title = p.title;
      }
      if(out.division && out.title) break;
    }
    return out;
  }
  const divLabel = d => { d = pad(d); return !d ? "" : /事業部$|事務所$|公司$|團隊$|處$|部$/.test(d) ? d : d + "事業部"; };
  // 「機械錶 陳宏達 鐘錶鑑定師」這類：名字後面接職稱
  function splitNameTitle(s){
    s = pad(s); const m = s.match(/^(\S{2,4})\s+(.+)$/); if(m) return { name:m[1], title:m[2] };
    return { name:s, title:"" };
  }
  function yearFor(m){ const now = new Date(), y = now.getFullYear(); return (+m < now.getMonth()+1-2) ? y+1 : y; }
  function setDate(e, y, m, d){ e.m = String(+m); e.d = String(+d); e.y = String(y || yearFor(m)); }
  const cleanTopic = t => pad(t).replace(/^(高雄)?(早會|月例會|課程|講座)\s*[｜|:：\-–]\s*/, "").replace(/^[「『"]|[」』"]$/g,"");

  // 貼上的文字 → 欄位（找不到的保留原值）
  function parseText(text, base){
    const t = String(text||"").replace(/\r/g,""), e = { ...base };
    let m = t.match(/(20\d\d)\s*[\/.\-年]\s*(\d{1,2})\s*[\/.\-月]\s*(\d{1,2})/) || null;
    if(m) setDate(e, m[1], m[2], m[3]);
    else if((m = t.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/)) || (m = t.match(/(?:^|[^\d:：])(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/))) setDate(e, 0, m[1], m[2]);
    const ev = t.match(/(早會|月例會|研習營|說明會|講座|課程|策略會議|分享會)/); if(ev) e.event = ev[1];
    const pl = t.match(/(高雄業務中心|台北業務中心|台中業務中心|臺北業務中心|臺中業務中心|台南業務中心)/); if(pl) e.place = pl[1];
    const q = t.match(/[「『]([^」』\n]{2,60})[」』]/);
    let topic = q ? q[1] : "";
    const lines = t.split(/\n+/).map(s=>s.trim()).filter(Boolean);
    const spIdx = lines.findIndex(l=>/講師|主講人|分享人/.test(l));
    if(!topic){
      const skip = l => /^\d|[:：]|地點|時間|報名|經歷|認證|日期|^\(|^（|業務中心|^(高雄)?(早會|月例會|課程)$/.test(l) || l.length>40;
      const cand = (spIdx>0 ? lines.slice(0, spIdx) : lines).filter(l=>!skip(l));
      topic = cand.slice(-3).join("");
    }
    if(topic) e.topic = cleanTopic(topic);
    const names = [];
    for(const l of lines){ const mm = l.match(/(?:講師|主講人|主講|分享人)\s*[:：]\s*(.+)$/); if(mm) mm[1].split(/[、,，\/／]/).forEach(x=>{ x = pad(x); if(x) names.push(x); }); }
    return { e, names };
  }
  function withPerson(e, raw){
    const { name, title } = splitNameTitle(raw);
    const lk = lookup(name);
    return { ...e, name, title: title || lk.title || "", division: divLabel(lk.division) };
  }
  function fromCourse(c){
    const e = blank();
    if(c.date){ const [y,m,d] = c.date.split("-"); setDate(e, y, m, d); }
    e.topic = cleanTopic(c.title || "");
    const ev = (c.title+" "+(c.summary||"")).match(/(早會|月例會|研習營|說明會|講座|策略會議|分享會)/); e.event = ev ? ev[1] : "早會";
    if(/高雄業務中心/.test([c.location, c.detail].join(" "))) e.place = "高雄業務中心";
    const sp = thanksSpeakers(c);
    return sp.length ? sp.map(n=>withPerson(e, n)) : [e];
  }

  /* ---------- 畫面 ---------- */
  const fit = el => { // 太長就縮字
    const maxW = el.dataset.maxw ? parseFloat(el.dataset.maxw) : 0;
    if(!maxW) return;
    let fs = parseFloat(getComputedStyle(el).fontSize), guard = 0;
    while(el.scrollWidth > maxW && fs > 10 && guard++ < 40){ fs -= 1; el.style.fontSize = fs + "px"; }
  };
  function pageHTML(e){
    const m2 = e.same ? e.m : e.m2, d2 = e.same ? e.d : e.d2;
    const thanks = String(e.thanks||"").split(/\n+/).filter(s=>s.trim()).map(s=>`<p>${esc(s)}</p>`).join("");
    return `<div class="ty-page">
      <div class="ty-h">感謝狀</div>
      ${e.division?`<div class="ty-div">${esc(e.division)}</div>`:""}
      <div class="ty-zi">茲感謝</div>
      <div class="ty-who"><span class="nm">${esc(e.name||"　　　")}</span>${e.title?`<span class="tt">${esc(e.title)}</span>`:""}</div>
      <div class="ty-body"><p>於${esc(e.place)} ${esc(e.m)} 月 ${esc(e.d)} 日${esc(e.event)}中，</p><p>主講專題</p><p class="tp">「${esc(e.topic||"　　　　")}」，</p>${thanks}<p class="cl">${esc(e.close)}</p></div>
      <div class="ty-sig">高雄業務中心<br>資深業務協理</div>
      <img class="ty-img" src="/thanks/sign.png" alt="簽名">
      <div class="ty-d" style="left:198pt">${esc(e.y)}</div><div class="ty-d" style="left:288pt">${esc(m2)}</div><div class="ty-d" style="left:378pt">${esc(d2)}</div>
    </div>`;
  }
  function fitPage(pg){
    const who = pg.querySelector(".ty-who"), maxW = who.clientWidth;
    let nm = 54, tt = 28, g = 0;
    while(who.scrollWidth > maxW + 1 && g++ < 60){ nm = Math.max(30, nm - 2); tt = Math.max(16, tt - 1); who.querySelector(".nm").style.fontSize = nm+"pt"; const t = who.querySelector(".tt"); if(t) t.style.fontSize = tt+"pt"; }
    const body = pg.querySelector(".ty-body"), maxH = 572 - 372; // pt
    const ptH = () => body.scrollHeight * 0.75;
    let fs = 18, lh = 30; g = 0;
    // 專題太長時允許換行
    body.querySelectorAll("p").forEach(p=>p.style.whiteSpace = "normal");
    while(ptH() > maxH && fs > 12 && g++ < 20){ fs -= 1; lh -= 1.5; body.style.fontSize = fs+"pt"; body.style.lineHeight = lh+"pt"; }
  }
  function previewHTML(){ return TY.list.map((e,i)=>`<div class="ty-wrap" data-i="${i}"><div class="ty-scale">${pageHTML(e)}</div></div>`).join(""); }
  function scalePrev(){
    const host = box.querySelector(".ty-prev"); if(!host) return;
    const W = 720, H = 1040, avail = Math.min(host.clientWidth || W, W), s = avail / W;
    host.querySelectorAll(".ty-wrap").forEach(w=>{ w.style.width = W*s+"px"; w.style.height = H*s+"px"; const sc = w.querySelector(".ty-scale"); sc.style.transform = `scale(${s})`; sc.style.transformOrigin = "0 0"; });
    host.querySelectorAll(".ty-page").forEach(fitPage);
  }
  function inp(k, v, attrs){ return `<input type="text" data-ty="${k}" value="${esc(v??"")}"${attrs||""}>`; }
  function formHTML(){
    const e = TY.list[TY.cur];
    return `<div class="ty-form">
      <div class="ty-src">
        <b style="font-size:14px">📋 貼上課程文字或海報文字</b>
        <textarea data-ty-src placeholder="例如：01/04（一）9:00～10:00 高雄早會 你所不知道的機械錶6個秘密 講師：陳宏達">${esc(TY.src)}</textarea>
        <div class="ty-row"><button type="button" class="btn sm primary" data-tya="parse">自動帶入</button><label class="btn sm" style="flex:none;flex-direction:row;cursor:pointer;color:var(--ink)">📷 上傳海報辨識<input type="file" accept="image/*" data-tya="img" hidden></label></div>
        ${TY.msg?`<div class="ty-msg${TY.msgErr?" err":""}" role="status">${TY.msg}</div>`:""}
      </div>
      ${TY.list.length>1?`<div class="ty-tabs">${TY.list.map((x,i)=>`<button type="button" class="btn${i===TY.cur?" primary":""}" data-tya="tab" data-i="${i}">${i+1}. ${esc(x.name||"（未填）")}</button>`).join("")}<button type="button" class="btn link" data-tya="del">刪除這張</button></div>`:""}
      <div class="ty-sec">受獎人</div>
      <label>事業部（外部講師可留空）${inp("division", e.division, ' placeholder="例如：聿榕事業部"')}</label>
      <div class="ty-row"><label>姓名${inp("name", e.name)}</label><label>職稱${inp("title", e.title, ' placeholder="例如：事業部經理"')}</label></div>
      <div class="ty-sec">內容</div>
      <div class="ty-row"><span class="t">於</span><label>${inp("place", e.place)}</label><label style="flex:none">${inp("m", e.m, ' class="n" inputmode="numeric"')}</label><span class="t">月</span><label style="flex:none">${inp("d", e.d, ' class="n" inputmode="numeric"')}</label><span class="t">日</span><label style="flex:none;width:6em">${inp("event", e.event)}</label><span class="t">中</span></div>
      <label>主講專題<textarea data-ty="topic" rows="2">${esc(e.topic)}</textarea></label>
      <label>感謝文字（可修改）<textarea data-ty="thanks" rows="3">${esc(e.thanks)}</textarea></label>
      <div class="ty-row"><label>結語${inp("close", e.close)}</label>${e.thanks!==DEF_THANKS||e.close!==DEF_CLOSE?`<button type="button" class="btn sm link" data-tya="def">恢復預設文字</button>`:""}</div>
      <div class="ty-sec">落款日期</div>
      <div class="ty-row"><label style="flex:none;width:5.5em">${inp("y", e.y, ' class="n" style="width:5em" inputmode="numeric"')}</label><span class="t">年</span>
        ${e.same?`<span class="t">${esc(e.m)} 月 ${esc(e.d)} 日</span>`:`<label style="flex:none">${inp("m2", e.m2, ' class="n" inputmode="numeric"')}</label><span class="t">月</span><label style="flex:none">${inp("d2", e.d2, ' class="n" inputmode="numeric"')}</label><span class="t">日</span>`}</div>
      <label style="flex-direction:row;align-items:center;gap:6px;color:var(--ink)"><input type="checkbox" data-ty="same"${e.same?" checked":""} style="width:18px;height:18px"> 和上方日期相同</label>
      <div class="ty-row" style="margin-top:6px"><button type="button" class="btn" data-tya="add">＋ 再加一位講師</button></div>
      <p class="ty-hint">簽名（鄭志弘）和「高雄業務中心／資深業務協理」固定不變。做完直接下載，不會存到網站。</p>
    </div>`;
  }
  function draw(){
    const y = box.scrollTop;
    box.innerHTML = `<div class="ty-bar"><b>🏅 自製感謝狀${TY.course?`・${esc(TY.course.title)}`:""}${TY.list.length>1?`（共 ${TY.list.length} 張）`:""}</b>
        <button type="button" class="btn primary" data-tya="pdf">📄 下載 PDF</button><button type="button" class="btn" data-tya="png"${TY.busy?" disabled":""}>${TY.busy?"產生中…":"🖼 下載圖片 PNG"}</button><button type="button" class="btn link" data-tya="close">關閉</button></div>
      <div class="ty-main">${formHTML()}<div class="ty-prev">${previewHTML()}</div></div>`;
    box.scrollTop = y; scalePrev();
  }
  function redrawPrev(){ const h = box.querySelector(".ty-prev"); if(h){ h.innerHTML = previewHTML(); scalePrev(); } const tabs = box.querySelectorAll('[data-tya="tab"]'); tabs.forEach((b,i)=>b.textContent = `${i+1}. ${TY.list[i].name||"（未填）"}`); }

  function open(id){
    loadKai();
    const c = id ? (S.courses||[]).find(x=>x.id===id) : null;
    TY.course = c || null; TY.cur = 0; TY.msg = ""; TY.src = "";
    TY.list = c ? fromCourse(c) : [blank()];
    if(c && TY.list.length) TY.msg = `已從課程帶入：${esc(TY.list.map(e=>e.name).filter(Boolean).join("、")||"（講師）")}・${esc(TY.list[0].y)}/${esc(TY.list[0].m)}/${esc(TY.list[0].d)}。事業部、職稱請再確認。`;
    box.hidden = false; document.documentElement.style.overflow = "hidden"; box.scrollTop = 0; draw();
    try{ document.fonts.ready.then(()=>scalePrev()); }catch(_){}
  }
  function close(){ box.hidden = true; box.innerHTML = ""; document.documentElement.style.overflow = ""; pageSt.textContent = ""; document.body.classList.remove("ty-printing"); }
  window.openThanks = open;
  document.addEventListener("click", e=>{ const b = e.target.closest("[data-ty-open]"); if(b){ open(b.dataset.tyOpen || null); } });
  window.addEventListener("resize", ()=>{ if(!box.hidden) scalePrev(); });
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && !box.hidden) close(); });

  let tm = null;
  box.addEventListener("input", e=>{
    const t = e.target, k = t.dataset.ty;
    if(t.hasAttribute("data-ty-src")){ TY.src = t.value; return; }
    if(!k || k==="same") return;
    TY.list[TY.cur][k] = t.value;
    clearTimeout(tm); tm = setTimeout(redrawPrev, 150);
  });
  box.addEventListener("change", e=>{
    const t = e.target;
    if(t.dataset.ty==="same"){ const x = TY.list[TY.cur]; x.same = t.checked; if(!x.same && !x.m2){ x.m2 = x.m; x.d2 = x.d; } draw(); return; }
    if(t.dataset.tya==="img" && t.files && t.files[0]) readPoster(t.files[0]);
  });
  box.addEventListener("click", async e=>{
    const b = e.target.closest("[data-tya]"); if(!b || b.tagName==="INPUT") return;
    const a = b.dataset.tya;
    if(a==="close") close();
    else if(a==="tab"){ TY.cur = +b.dataset.i; draw(); }
    else if(a==="add"){ const base = TY.list[TY.cur]; TY.list.push({ ...base, name:"", title:"", division:"" }); TY.cur = TY.list.length-1; draw(); setTimeout(()=>box.querySelector('[data-ty="name"]')?.focus(), 0); }
    else if(a==="del"){ TY.list.splice(TY.cur, 1); TY.cur = Math.max(0, TY.cur-1); draw(); }
    else if(a==="def"){ const x = TY.list[TY.cur]; x.thanks = DEF_THANKS; x.close = DEF_CLOSE; draw(); }
    else if(a==="parse") applyText(TY.src);
    else if(a==="pdf") printPdf();
    else if(a==="png") exportPng();
  });

  function applyText(text, extra){
    if(!pad(text) && !extra){ TY.msg = "請先貼上課程或海報的文字"; TY.msgErr = true; draw(); return; }
    const base = TY.list[TY.cur];
    const { e, names } = parseText(text, base);
    let ppl = (extra && extra.speakers && extra.speakers.length) ? extra.speakers : names.map(n=>({ name:n }));
    if(extra){
      if(extra.topic) e.topic = cleanTopic(extra.topic);
      if(extra.event) e.event = extra.event;
      if(extra.date){ const m = String(extra.date).match(/(?:(20\d\d)\D)?(\d{1,2})\D(\d{1,2})/); if(m) setDate(e, m[1], m[2], m[3]); }
    }
    if(ppl.length){
      const made = ppl.map(p=>{ const x = withPerson(e, [p.name, p.title].filter(Boolean).join(" ")); if(p.division) x.division = divLabel(p.division); if(p.title) x.title = p.title; return x; });
      TY.list.splice(TY.cur, 1, ...made);
    } else TY.list[TY.cur] = e;
    TY.msg = `已帶入：${esc([TY.list[TY.cur].name, TY.list[TY.cur].topic && "「"+TY.list[TY.cur].topic+"」", `${TY.list[TY.cur].y}/${TY.list[TY.cur].m}/${TY.list[TY.cur].d}`].filter(Boolean).join("・"))}${ppl.length>1?`（共 ${ppl.length} 位講師，各一張）`:""}。請再確認事業部和職稱。`;
    TY.msgErr = false; draw();
  }
  async function readPoster(file){
    TY.msg = "海報辨識中…（約 10～30 秒）"; TY.msgErr = false; draw();
    try{
      const url = await shrink(file, 1600);
      const j = await api("admin/thanks/read", { image:url });
      const d = j.data || {};
      const text = d.text || j.raw || "";
      TY.src = text; applyText(text, d);
    }catch(ex){
      TY.msgErr = true;
      TY.msg = ex && ex.error==="no_ai" ? "網站還沒開啟海報辨識（Cloudflare Workers AI）。請先把海報上的字貼到上面，按「自動帶入」。" : ex && ex.error==="ai_failed" ? "這張海報讀不出來，請改貼文字。" : esc(errMsg(ex));
      draw();
    }
  }
  function shrink(file, max){
    return new Promise((ok, no)=>{
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = Math.round(img.width*s); cv.height = Math.round(img.height*s); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", .85)); };
      img.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); };
      img.src = u;
    });
  }

  const fname = () => { const e = TY.list[0] || {}; return `感謝狀_${e.y||""}${String(e.m||"").padStart(2,"0")}${String(e.d||"").padStart(2,"0")}_${TY.list.map(x=>x.name).filter(Boolean).join("、")||"未命名"}`.replace(/[\\/:*?"<>|]/g,""); };
  async function printPdf(){
    try{ await document.fonts.ready; }catch(_){}
    pageSt.textContent = "@media print{@page{size:540pt 780pt;margin:0}}";
    document.body.classList.add("ty-printing");
    const old = document.title; document.title = fname();
    const done = () => { document.title = old; document.body.classList.remove("ty-printing"); pageSt.textContent = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(()=>window.print(), 60);
  }
  let h2cP = null;
  const loadH2C = () => window.html2canvas ? Promise.resolve(window.html2canvas) : (h2cP || (h2cP = new Promise((ok, no)=>{ const sc = document.createElement("script"); sc.src = "/vendor/html2canvas.min.js"; sc.onload = () => ok(window.html2canvas); sc.onerror = () => { h2cP = null; no(new Error("load")); }; document.head.appendChild(sc); })));
  async function exportPng(){
    TY.busy = true; draw();
    try{
      const h2c = await loadH2C(); try{ await document.fonts.ready; }catch(_){}
      const files = [];
      for(let i=0;i<TY.list.length;i++){
        const holder = document.createElement("div"); holder.style.cssText = "position:fixed;left:-10000px;top:0"; holder.innerHTML = pageHTML(TY.list[i]); document.body.appendChild(holder);
        const pg = holder.firstElementChild; fitPage(pg);
        await Promise.all([...pg.querySelectorAll("img")].map(im=>im.complete?0:new Promise(r=>{ im.onload = im.onerror = r; })));
        const cv = await h2c(pg, { scale: 3, backgroundColor:"#ffffff", logging:false, useCORS:true });
        holder.remove();
        const blob = await new Promise(r=>cv.toBlob(r, "image/png"));
        files.push(new File([blob], `${fname()}${TY.list.length>1?`_${i+1}`:""}.png`, { type:"image/png" }));
      }
      if(navigator.canShare && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && navigator.canShare({ files })){ try{ await navigator.share({ files }); }catch(_){} }
      else for(const f of files){ const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1500); await new Promise(r=>setTimeout(r, 300)); }
    }catch(ex){ toast("無法產生圖片，請改用 PDF"); }
    TY.busy = false; draw();
  }
})();
