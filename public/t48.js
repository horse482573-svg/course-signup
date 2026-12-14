/* 2027 培訓時數 48h 達標自評
   同事：右下角「📚 48h 自評」→ 勾選 → 送出（同一人再送會覆蓋）／摘要卡／複製文字到 LINE
   後台（總管理員、訓育委員）：「📚 48h 自評統計」＋項目與時數設定；「🎯 單位預測達成人數」試算 */
(function(){
  /* ---------- 預設項目（後台可修改，存到網站後以網站上的為準） ---------- */
  const it = (id, n, h, x) => Object.assign({ id, n, h }, x || {});
  const DEF = {
    year: 2027, target: 48, half: 24, mpCap: 60,
    secs: [
      { id:"map", t:"學習認證地圖 2.0（2027～2030 年）", short:"學習地圖", type:"check",
        note:"僅限當年度實際上課時數認列（不跨年累計）；五大證照取得後須登載於公勝方可認列 KPI 時數與 MP 加碼（已有證照請勿重複勾選）。",
        groups: [
          { id:"A", t:"A. 守護天使｜奠定基礎保險專業與銷售能力", mp:0.5, items:[it("A1","O'CAMP 迎星營",13), it("A2","ESS 銷售實戰班",24), it("A3","ACE TEAM_S線",16)] },
          { id:"B", t:"B. 退休專家｜培養 MDRT", mp:0.5, items:[it("B1","保單年檢（呂宣慧）",7), it("B2","MDRT 退休專家班（林如喬）",24), it("B3","MDRT 退休專家班進階班",12), it("B4","退休金規劃實戰班（葉俊佑）",24), it("B5","RFA 退休理財規劃顧問",24,{ cert:true })] },
          { id:"C", t:"C. 頂尖財顧｜培養 COT", mp:1, items:[it("C1","RFC 認證財務顧問師",36,{ cert:true }), it("C2","AFP 理財規劃顧問",36,{ cert:true }),
              it("C3","CFP 國際認證高級理財規劃顧問",48,{ cert:true, alt:12, altIf:"C2", altBox:"我已持有 AFP 理財規劃顧問證照（已領取過時數）", altNote:"依規定已領 AFP 時數者，CFP 僅認列 12 小時" }),
              it("C4","RFP 美國註冊財務策劃師",15,{ cert:true }), it("C5","千萬超業班",21), it("C6","MDRT 顧問培訓認證",24)] },
          { id:"D", t:"D. 傳承高手｜培養 TOT", mp:1, items:[it("D1","稅務高手 8 堂課（黃芳）",36), it("D2","財富傳承 24 張保單（黃芳）",25), it("D3","財傳大師班（黃芳）",24), it("D4","家族傳承班（陳聖儀）",60), it("D5","家傳白金班（陳聖儀）",60), it("D6","鉑金班（呂宣慧）",36), it("D7","高資產客戶經營全攻略（賴雅津）",27)] },
          { id:"E", t:"E. 標竿領袖｜培養團隊長・儲備單位主管", mp:1, items:[it("E1","EAM 組織實戰班",12), it("E2","ACE TEAM_R線",16), it("E3","GMTC MDRT 團隊長培訓專案",24)] },
        ] },
      { id:"big", t:"公司及區部大型活動", short:"大型活動", type:"check", all:true, note:"",
        groups: [{ id:"G", t:"", mp:0, items:[it("G1","春季研習營",7), it("G2","夏季戰鬥營",7), it("G3","秋季研習營",7), it("G4","年底策略會議",7), it("G5","公勝年度表揚大會",6)] }] },
      { id:"mdrt", t:"MDRT DAY 盛會", short:"MDRT DAY", type:"check", note:"",
        groups: [{ id:"M", t:"", mp:0, items:[it("M1","參加 2027 MDRT DAY（2 天）",12)] }] },
      { id:"forum", t:"百場財富遠見講堂／客說會", short:"財富遠見講堂", type:"count", unit:"場", per:2, max:4, ui:"seg",
        note:"每場 2 小時，共四場；須實際成功邀約客戶出席方可認列時數。" },
      { id:"ess", t:"高雄 ESS / AT 成長研習營", short:"ESS/AT 研習營", type:"check", note:"每季舉辦一次，每季 10 堂課 × 1.5 小時 ＝ 每季 15 小時（須於前月 20 日前完成系統開課並刷臉簽到退）。",
        groups: [{ id:"Q", t:"", mp:0, items:[it("Q1","Q1 成長研習營（1～3月）",15), it("Q2","Q2 成長研習營（4～6月）",15), it("Q3","Q3 成長研習營（7～9月）",15), it("Q4","Q4 成長研習營（10～12月）",15)] }] },
      { id:"case", t:"高雄早會：ESS 銷售個案研討", short:"高雄早會 ESS 個案研討", type:"count", unit:"堂", per:1, max:12, ui:"slider",
        note:"每月第 1 個週五舉辦，每堂 1 小時，全年共 12 堂（須配合系統報備與刷臉簽到退）。" },
    ],
  };
  const cfg = () => (S.t48cfg && Array.isArray(S.t48cfg.secs) && S.t48cfg.secs.length) ? S.t48cfg : DEF;
  const RANKS = ["一般業務夥伴","準 MDRT","MDRT 以上","單位主管"];
  const f1 = n => String(Math.round((+n||0)*10)/10);
  const mpTxt = n => (Math.round((+n||0)*10)/10).toFixed(1);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- 計算 ---------- */
  const itemsOf = cf => { const L = []; for(const s of cf.secs) if(s.type!=="count") for(const g of s.groups||[]) for(const x of g.items||[]) L.push({ s, g, x }); return L; };
  const altOn = (x, A) => x.alt!=null && x.alt!=="" && (!!A.hasAlt || !!(x.altIf && A.checks && A.checks[x.altIf]));
  const hoursOf = (x, A) => altOn(x, A) ? +x.alt : +x.h;
  function calc(cf, A){
    A = A || {}; const checks = A.checks || {}, counts = A.counts || {};
    let total = 0, mp = 0; const secs = [];
    for(const s of cf.secs){
      let h = 0; const lines = [];
      if(s.type==="count"){
        const n = Math.max(0, Math.min(s.max, Math.round(+counts[s.id]||0))), hh = n * (+s.per||0);
        if(n){ h = hh; lines.push({ id:s.id, label:`${n} ${s.unit}`, h:hh, n }); }
      } else for(const g of s.groups||[]) for(const x of g.items||[]){
        if(!checks[x.id]) continue;
        const hh = hoursOf(x, A); h += hh; mp += hh * (+g.mp||0);
        lines.push({ id:x.id, label:`${x.id} ${x.n}`, name:x.n, h:hh, cert:!!x.cert });
      }
      total += h; secs.push({ s, h, lines });
    }
    const cap = +cf.mpCap||0;
    return { total, mpRaw: mp, mp: cap ? Math.min(mp, cap) : mp, capped: !!cap && mp >= cap, secs };
  }
  function status(cf, total){
    if(total >= cf.target) return { k:"ok", tag:"🎉 已達標", short:"達標" };
    if(total >= cf.half) return { k:"half", tag:`👍 已過 ${cf.half}h`, short:`${cf.half}～${cf.target-1}h` };
    return { k:"low", tag:`⚠️ 未達 ${cf.half}h`, short:`未達 ${cf.half}h` };
  }
  function msgOf(cf, total){
    const st = status(cf, total);
    if(st.k==="ok") return `🎉 恭喜達成全年 ${cf.target} 小時目標！個人累計時數可往後通算至年底！`;
    if(st.k==="half") return `👍 已達上半年（1～6月）${cf.half}h 達標線！再補 ${f1(cf.target-total)} 小時即可全年無憂！`;
    return `⚠️ 尚未達上半年（${cf.half}h）基準！建議勾選 1 季 ESS/AT 研習營（15h）或大型活動。`;
  }

  /* ---------- 樣式 ---------- */
  const st = document.createElement("style");
  st.textContent = `
#t48Btn{position:fixed;right:16px;bottom:68px;z-index:150;border-radius:999px;padding:10px 16px;font:inherit;font-size:14px;font-weight:700;background:#1E3A8A;color:#fff;border:2px solid #D97706;box-shadow:0 4px 14px rgba(30,58,138,.35);cursor:pointer}
#t48Btn:hover{filter:brightness(1.15)}
#t48Btn:focus-visible{outline:3px solid #D97706;outline-offset:2px}
body.tab-admin #t48Btn{display:none}
body:not(.tab-admin){padding-bottom:116px}
@media print{#t48Btn{display:none}}
#t48{position:fixed;inset:0;z-index:230;background:var(--bg);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
#t48[hidden]{display:none}
#t48 .t-in{max-width:760px;margin:0 auto;padding:0 14px calc(40px + env(safe-area-inset-bottom,0px))}
#t48 .t-top{position:sticky;top:0;z-index:5;background:var(--bg);display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 0 8px;margin:0 -14px;padding-left:14px;padding-right:14px;border-bottom:1px solid var(--line)}
#t48 .t-close{background:#DC2626;border:1px solid #DC2626;color:#fff;font-weight:700;border-radius:8px;padding:7px 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;flex:none}
#t48 .t-close:hover{background:#B91C1C}
#t48 .t-close:focus-visible{outline:3px solid #FCA5A5;outline-offset:2px}
#t48 .t-id{margin-top:10px}
#t48 .t-top h2{font-size:17px;line-height:1.35;color:var(--ink);margin-right:auto}
#t48 .t-id{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px}
#t48 .t-id label{font-size:12.5px}
#t48 .t-id input,#t48 .t-id select{font-size:16px;padding:7px 9px}
@media (max-width:560px){#t48 .t-id{grid-template-columns:1fr 1fr}#t48 .t-id .t-rank{grid-column:1/-1}}
#t48 .t-dash{position:sticky;top:var(--t48top,52px);z-index:3;background:#1E3A8A;color:#fff;border-radius:0 0 12px 12px;padding:10px 14px 12px;margin:0 -14px 14px;box-shadow:0 6px 16px -8px rgba(0,0,0,.45)}
#t48 .t-num{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;font-size:14px}
#t48 .t-num b{font-family:var(--font-num);font-size:30px;line-height:1.1;color:#FCD34D}
#t48 .t-num .t-goal{opacity:.85}
#t48 .t-over{margin-left:auto;background:#059669;color:#fff;border-radius:999px;padding:1px 10px;font-size:12.5px;font-weight:700}
#t48 .t-bar{position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.22);margin:8px 0 18px}
#t48 .t-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#F59E0B;transition:width .25s}
#t48 .t-bar.ok i{background:#10B981}
#t48 .t-bar .t-mid{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff}
#t48 .t-bar .t-mid span{position:absolute;top:16px;left:50%;transform:translateX(-50%);font-size:11px;white-space:nowrap;opacity:.9}
#t48 .t-msg{border-radius:8px;padding:6px 10px;font-size:13.5px;font-weight:500;line-height:1.5}
#t48 .t-msg.low{background:#FEE2E2;color:#991B1B}
#t48 .t-msg.half{background:#FEF3C7;color:#92400E}
#t48 .t-msg.ok{background:#D1FAE5;color:#065F46}
#t48 .t-mp{margin-top:6px;font-size:13px;opacity:.95}
#t48 .t-mp b{color:#FCD34D;font-size:15px}
#t48 details.t-sec{background:var(--surface);border:1px solid var(--line);border-radius:10px;margin-bottom:10px;overflow:hidden}
#t48 details.t-sec>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:12px 14px;font-weight:700;color:var(--ink)}
#t48 details.t-sec>summary::-webkit-details-marker{display:none}
#t48 details.t-sec>summary::before{content:"▸";color:var(--muted);transition:transform .15s}
#t48 details.t-sec[open]>summary::before{transform:rotate(90deg)}
#t48 .t-sec .t-no{color:#D97706;font-family:var(--font-num)}
#t48 .t-sec .t-sub{margin-left:auto;font-family:var(--font-num);font-size:14px;color:var(--muted);white-space:nowrap}
#t48 .t-sec .t-sub.on{color:#059669;font-weight:700}
#t48 .t-body{padding:0 14px 14px;display:flex;flex-direction:column;gap:10px}
#t48 .t-note{font-size:12.5px;color:var(--muted);line-height:1.6;margin:0}
#t48 .t-grp h4{margin:4px 0 6px;font-size:13.5px;color:var(--ink);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
#t48 .t-grp h4 small{font-size:11.5px;font-weight:500;color:#B45309;background:#FEF3C7;border-radius:999px;padding:1px 8px}
#t48 .t-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}
#t48 label.t-it{flex-direction:row;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;color:var(--ink);font-size:14px;cursor:pointer;background:var(--bg)}
#t48 label.t-it input{width:18px;height:18px;flex:none;margin:0;accent-color:#1E3A8A}
#t48 label.t-it.on{border-color:#1E3A8A;background:var(--accent-soft)}
#t48 label.t-it .c{font-family:var(--font-num);font-size:12px;color:#D97706;font-weight:600}
#t48 .t-cert{display:inline-block;font-size:11.5px;font-weight:700;line-height:1;color:#B45309;border:1.5px solid #D97706;background:#FEF3C7;border-radius:4px;padding:2px 3px;margin-right:4px;vertical-align:1px}
#t48 .t-sync{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;background:var(--accent-soft);border:1px solid var(--accent);border-radius:8px;padding:8px 12px;margin:-2px 0 10px;font-size:13.5px;color:var(--ink)}
#t48 .t-sync[hidden]{display:none}
#t48 label.t-it .h{margin-left:auto;font-family:var(--font-num);font-size:13px;color:var(--muted);white-space:nowrap}
#t48 label.t-it .h s{opacity:.6;margin-right:4px}
#t48 label.t-alt{flex-direction:row;align-items:center;gap:8px;font-size:13.5px;color:var(--ink);padding:6px 10px;border:1px dashed #D97706;border-radius:8px}
#t48 label.t-alt input{width:18px;height:18px;margin:0;flex:none}
#t48 .t-altnote{font-size:12.5px;color:#B45309;margin:2px 0 0}
#t48 .t-seg{display:flex;flex-wrap:wrap;gap:6px}
#t48 .t-seg label{flex-direction:row;align-items:center;gap:0;cursor:pointer}
#t48 .t-seg input{position:absolute;opacity:0;width:1px;height:1px}
#t48 .t-seg span{display:block;padding:7px 12px;border:1px solid var(--line);border-radius:8px;font-size:14px;color:var(--ink);background:var(--bg)}
#t48 .t-seg input:checked+span{background:#1E3A8A;border-color:#1E3A8A;color:#fff}
#t48 .t-seg input:focus-visible+span{outline:2px solid #D97706;outline-offset:2px}
#t48 .t-cnt{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#t48 .t-cnt input[type=range]{flex:1;min-width:160px;padding:0;accent-color:#1E3A8A;background:none;border:0}
#t48 .t-cnt .btn{width:40px;padding:6px 0;font-size:18px;line-height:1}
#t48 .t-cnt output{font-size:14px;color:var(--ink);min-width:150px}
#t48 .t-cnt output b{font-family:var(--font-num);color:#1E3A8A;font-size:16px}
#t48 .t-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:16px}
#t48 .t-foot .btn.primary{background:#1E3A8A;border-color:#1E3A8A;color:#fff}
#t48 .t-foot .t-sent{flex-basis:100%;font-size:12.5px;color:var(--muted)}
#t48 .t-err{flex-basis:100%;color:var(--danger);font-size:13px}
#t48 .t-all{font-size:12.5px;padding:3px 10px}
#t48c{position:fixed;inset:0;z-index:235;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}
#t48c[hidden]{display:none}
#t48c .t-cwrap{display:flex;flex-direction:column;gap:10px;align-items:center;width:min(420px,100%)}
.t48-card{width:100%;background:#fff;color:#1f2937;border-radius:14px;overflow:hidden;font-family:var(--font-body);box-shadow:0 10px 30px rgba(0,0,0,.35)}
.t48-card .hd{background:#1E3A8A;color:#fff;padding:14px 16px}
.t48-card .hd small{display:block;color:#FCD34D;font-size:12px;letter-spacing:.06em;font-weight:700}
.t48-card .hd b{font-size:17px}
.t48-card .who{padding:10px 16px 0;font-size:14px;color:#374151}
.t48-card .big{display:flex;align-items:baseline;gap:8px;padding:6px 16px 0}
.t48-card .big b{font-family:var(--font-num);font-size:44px;color:#1E3A8A;line-height:1.1}
.t48-card .t48-tag{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;margin-left:auto}
.t48-card .t48-tag.ok{background:#D1FAE5;color:#065F46}.t48-card .t48-tag.half{background:#FEF3C7;color:#92400E}.t48-card .t48-tag.low{background:#FEE2E2;color:#991B1B}
.t48-card .mp{padding:2px 16px 8px;font-size:13.5px;color:#92400E}
.t48-card ul{list-style:none;margin:0;padding:8px 16px 14px;border-top:1px solid #e5e7eb;display:flex;flex-direction:column;gap:6px}
.t48-card li{display:flex;gap:8px;font-size:13.5px;line-height:1.5}
.t48-card li .k{flex:none;color:#6b7280;width:7em}
.t48-card li .v{flex:1;display:flex;flex-direction:column;gap:2px}
.t48-card .cert{font-style:normal;display:inline-block;font-size:11px;font-weight:700;line-height:1;color:#B45309;border:1.5px solid #D97706;background:#FEF3C7;border-radius:4px;padding:2px 3px;margin-right:4px;vertical-align:1px}
.t48-card li .h{flex:none;font-family:var(--font-num);font-weight:600;color:#1E3A8A}
.t48-card .ft{background:#f3f4f6;color:#6b7280;font-size:11.5px;padding:6px 16px;text-align:right}
#t48c .t-cbtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
/* 後台 */
#t48adm .t-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:6px 0 12px}
#t48adm .t-tile{border:1px solid var(--line);border-radius:8px;padding:8px 12px}
#t48adm .t-tile small{display:block;font-size:12px;color:var(--muted)}
#t48adm .t-tile b{font-family:var(--font-num);font-size:20px}
#t48adm .t-tile.ok b{color:#059669}#t48adm .t-tile.half b{color:#B45309}#t48adm .t-tile.low b{color:var(--danger)}
#t48adm .t-filt{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-bottom:10px}
#t48adm .t-filt select,#t48adm .t-filt input{width:auto;font-size:14px;padding:5px 8px}
#t48adm .t-filt .sp{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
#t48adm td.n,#t48fc td.n,#t48adm th.n,#t48fc th.n{text-align:right;font-variant-numeric:tabular-nums}
#t48adm .st{display:inline-block;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:700}
.st.ok{background:#D1FAE5;color:#065F46}.st.half{background:#FEF3C7;color:#92400E}.st.low{background:#FEE2E2;color:#991B1B}
#t48adm tr.t-det td{background:var(--bg);white-space:normal;font-size:13px;line-height:1.7}
#t48adm tr.t-det b{color:var(--ink)}
#t48adm details.t-box{margin-top:14px;border-top:1px dashed var(--line);padding-top:10px}
#t48adm details.t-box>summary{cursor:pointer;font-weight:700;font-size:15px}
#t48adm .t-cfg fieldset{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:10px 0;min-width:0}
#t48adm .t-cfg legend{font-weight:700;font-size:14px;padding:0 4px;color:var(--ink)}
#t48adm .t-cfg .row{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-bottom:8px}
#t48adm .t-cfg .row label{font-size:12.5px}
#t48adm .t-cfg input,#t48adm .t-cfg textarea{font-size:14px;padding:5px 8px}
#t48adm .t-cfg input.w-s{width:5.5em}#t48adm .t-cfg input.w-m{width:12em}#t48adm .t-cfg input.w-l{width:22em;max-width:70vw}
#t48adm .t-cfg textarea{min-height:52px}
#t48adm .t-cfg .grp{border-left:3px solid #D97706;padding-left:10px;margin:10px 0}
#t48adm .t-cfg table td{padding:4px 4px}
#t48adm .t-cfg table input{width:100%}
#t48adm .t-cfg td.cid{width:5.5em}#t48adm .t-cfg td.ch{width:5.5em}#t48adm .t-cfg td.cx{width:2.5em}
#t48adm .t-cfg .bar{position:sticky;bottom:0;background:var(--surface);border-top:1px solid var(--line);padding:10px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#t48fc input.fc-n{width:6em;text-align:right;font-size:14px;padding:5px 8px}
#t48fc .fc-top{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-bottom:12px}
#t48fc .fc-top label{font-size:12.5px}
#t48fc .fc-top select,#t48fc .fc-top input{width:auto;font-size:14px;padding:5px 8px}
#t48fc tr.sec td{background:var(--accent-soft);font-weight:700;color:var(--ink)}
#t48fc tr.sub td{font-weight:700;border-bottom:2px solid var(--line)}
#t48fc .fc-res{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:14px 0}
#t48fc .fc-res>div{border:1px solid var(--line);border-radius:10px;padding:10px 14px}
#t48fc .fc-res small{display:block;font-size:12.5px;color:var(--muted)}
#t48fc .fc-res b{font-family:var(--font-num);font-size:26px;color:var(--ink)}
#t48fc .fc-res .hl{border-color:#1E3A8A;background:var(--accent-soft)}
#t48fc .fc-res .good b{color:#059669}#t48fc .fc-res .bad b{color:var(--danger)}
/* 報表（列印→PDF） */
#t48p{position:fixed;inset:0;z-index:240;background:#e7e9ec;overflow:auto}
#t48p[hidden]{display:none}
#t48p .tp-bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 16px;background:var(--surface,#fff);border-bottom:1px solid var(--line,#d6dae0);color:var(--ink,#111)}
#t48p .tp-bar b{margin-right:auto;font-size:15px}
#t48p .tp-hint{flex-basis:100%;font-size:12.5px;color:var(--muted,#666)}
.tp-doc{margin:18px auto 40px;background:#fff;color:#222;box-shadow:0 2px 10px rgba(0,0,0,.18);padding:8mm 7mm;box-sizing:border-box;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;font-size:9.5pt;line-height:1.45}
.tp-doc.por{width:190mm}.tp-doc.land{width:277mm}
.tp-doc h1{font-size:15pt;margin:0;text-align:center;color:#000}
.tp-doc .tp-sub{text-align:center;color:#555;font-size:9pt;margin-top:1mm}
.tp-doc .tp-meta{display:flex;justify-content:space-between;font-size:8.5pt;color:#555;margin:3mm 0 3mm;border-bottom:.5mm solid #1E3A8A;padding-bottom:2mm}
.tp-doc h2{font-size:11pt;margin:4mm 0 2mm;padding-left:2mm;border-left:1.2mm solid #D97706;color:#000}
.tp-doc table{width:100%;border-collapse:collapse;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tp-doc th,.tp-doc td{white-space:normal;border:.25mm solid #555;padding:1.1mm 1.6mm;text-align:center;font-variant-numeric:tabular-nums}
.tp-doc th{background:#1E3A8A;color:#fff;font-weight:400;font-size:8.5pt}
.tp-doc tbody tr:nth-child(even) td{background:#f6f7fb}
.tp-doc table.pp td:nth-child(-n+4),.tp-doc table.pp td:nth-child(6){white-space:nowrap}
.tp-doc td.l{text-align:left}.tp-doc td.r{text-align:right}
.tp-doc tr.sec td{background:#FDF3E1!important;font-weight:700;text-align:left}
.tp-doc tr.tot td{font-weight:700;background:#dbe4f7!important}
.tp-doc .tiles{display:flex;gap:3mm;margin:2mm 0}
.tp-doc .tiles div{flex:1;border:.3mm solid #1E3A8A;border-radius:2mm;padding:1.5mm 3mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tp-doc .tiles small{display:block;font-size:8pt;color:#555}
.tp-doc .tiles b{font-size:14pt}
.tp-doc .ok{color:#047857;font-weight:700}.tp-doc .half{color:#B45309;font-weight:700}.tp-doc .low{color:#B91C1C;font-weight:700}
.tp-doc .note{font-size:8.5pt;color:#555;margin:1.5mm 0 0}
.tp-doc thead{display:table-header-group}.tp-doc tr{break-inside:avoid}
@media print{
  body.tp-printing>*:not(#t48p){display:none!important}
  body.tp-printing #t48p{position:static;overflow:visible;background:none}
  #t48p .tp-bar{display:none!important}
  .tp-doc{margin:0;box-shadow:none;width:auto!important;padding:0;zoom:1!important}
}`;
  document.head.appendChild(st);

  /* ================= 同事端 ================= */
  const LSK = "cs-t48";
  let F = null;
  function loadF(){
    let d = null; try{ d = JSON.parse(localStorage.getItem(LSK)||"null"); }catch(_){}
    F = Object.assign({ division:"", name:"", rank:"", unit:"", checks:{}, counts:{}, hasAlt:false, sentAt:"", open:{map:true} }, d || {});
    const me = S.me || {};
    if(!F.division && me.division) F.division = me.division;
    if(!F.name && me.name) F.name = me.name;
    if(me.unit) F.unit = me.unit;
  }
  const saveF = () => { try{ localStorage.setItem(LSK, JSON.stringify(F)); }catch(_){} };

  const btn = document.createElement("button");
  btn.id = "t48Btn"; btn.type = "button"; btn.textContent = "📚 48h 自評"; btn.setAttribute("aria-haspopup","dialog");
  document.body.appendChild(btn);
  const box = document.createElement("div"); box.id = "t48"; box.hidden = true; box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-label","培訓時數 48h 達標自評");
  document.body.appendChild(box);
  const cbox = document.createElement("div"); cbox.id = "t48c"; cbox.hidden = true; cbox.setAttribute("role","dialog"); cbox.setAttribute("aria-label","達標規劃摘要卡");
  document.body.appendChild(cbox);

  function dashHTML(cf, r){
    const t = r.total, pct = Math.min(100, t / cf.target * 100), s = status(cf, t), half = Math.min(100, cf.half / cf.target * 100);
    return `<div class="t-num"><span>目前累計</span><b>${f1(t)}</b><span>小時</span><span class="t-goal">／ 年度目標 ${cf.target} 小時</span>${t>cf.target?`<span class="t-over">已超標 ${f1(t-cf.target)} 小時</span>`:""}</div>
      <div class="t-bar ${s.k}" role="progressbar" aria-valuemin="0" aria-valuemax="${cf.target}" aria-valuenow="${f1(Math.min(t,cf.target))}" aria-label="培訓時數進度"><i style="width:${pct}%"></i>${cf.half?`<span class="t-mid" style="left:${half}%"><span>半年達標線 ${cf.half}h</span></span>`:""}</div>
      <div class="t-msg ${s.k}">${esc(msgOf(cf, t))}</div>
      <div class="t-mp">預估學習地圖 MP 加碼：<b>+${mpTxt(r.mp)} 萬</b>${r.capped?`（已達上限 ${cf.mpCap} 萬）`:cf.mpCap?`<span style="opacity:.75">（上限 ${cf.mpCap} 萬）</span>`:""}</div>`;
  }
  function itemHTML(x, g){
    const on = !!F.checks[x.id], alt = altOn(x, F);
    return `<label class="t-it${on?" on":""}" data-it="${esc(x.id)}"><input type="checkbox" data-t48c="${esc(x.id)}"${on?" checked":""}><span><span class="c">${esc(x.id)}</span> ${x.cert?`<span class="t-cert" title="取得證照">證</span>`:""}${esc(x.n)}</span><span class="h">${alt?`<s>${f1(x.h)}h</s>${f1(x.alt)}h`:`${f1(x.h)}h`}</span></label>`;
  }
  function secHTML(cf, s, i, r){
    const sub = r.secs[i].h, open = F.open[s.id] ? " open" : "";
    let body = s.note ? `<p class="t-note">註：${esc(s.note)}</p>` : "";
    if(s.type==="count"){
      const n = Math.max(0, Math.min(s.max, +F.counts[s.id]||0));
      if(s.ui==="seg") body += `<div class="t-seg" role="radiogroup" aria-label="${esc(s.t)}">${Array.from({length:s.max+1},(_,k)=>`<label><input type="radio" name="t48-${esc(s.id)}" value="${k}" data-t48n="${esc(s.id)}"${k===n?" checked":""}><span>${k} ${esc(s.unit)}（${f1(k*s.per)}h）</span></label>`).join("")}</div>`;
      else body += `<div class="t-cnt"><button type="button" class="btn" data-t48d="${esc(s.id)}" data-d="-1" aria-label="減少 1 ${esc(s.unit)}">－</button><input type="range" min="0" max="${s.max}" step="1" value="${n}" data-t48n="${esc(s.id)}" aria-label="${esc(s.t)}（${esc(s.unit)}數）"><button type="button" class="btn" data-t48d="${esc(s.id)}" data-d="1" aria-label="增加 1 ${esc(s.unit)}">＋</button><output data-t48o="${esc(s.id)}">預計參與 <b>${n}</b> ${esc(s.unit)} ＝ <b>${f1(n*s.per)}</b> 小時</output></div>`;
    } else {
      if(s.all) body += `<div><button type="button" class="btn sm t-all" data-t48all="${esc(s.id)}">${(s.groups||[]).every(g=>g.items.every(x=>F.checks[x.id]))?"全部取消":"一鍵全選"}</button></div>`;
      for(const g of s.groups||[]){
        const altItem = g.items.find(x=>x.alt!=null && x.alt!=="");
        body += `<div class="t-grp">${g.t||g.mp?`<h4>${esc(g.t)}${+g.mp?`<small>MP 加碼 每小時 +${f1(g.mp)} 萬</small>`:""}</h4>`:""}
          ${altItem && altItem.altBox?`<label class="t-alt"><input type="checkbox" data-t48alt="1"${F.hasAlt?" checked":""}> ${esc(altItem.altBox)}</label>`:""}
          <div class="t-items">${g.items.map(x=>itemHTML(x, g)).join("")}</div>
          ${altItem?`<p class="t-altnote" data-t48an="${esc(altItem.id)}"${altOn(altItem,F)?"":" hidden"}>※ ${esc(altItem.altNote||"已符合條件，改以較低時數認列")}</p>`:""}</div>`;
      }
    }
    return `<details class="t-sec" data-sec="${esc(s.id)}"${open}><summary><span class="t-no">${i+1}</span><span>${esc(s.t)}</span><span class="t-sub${sub?" on":""}" data-t48sub="${i}">${f1(sub)}h</span></summary><div class="t-body">${body}</div></details>`;
  }
  function draw(){
    const cf = cfg(), r = calc(cf, F);
    box.innerHTML = `<div class="t-in">
      <div class="t-top"><h2>📚 ${cf.year} 培訓時數 ${cf.target}h 達標自評</h2><button type="button" class="t-close" data-t48x="close">✕ 關閉</button></div>
      <div class="t-id">
        <label>事業部／單位<input type="text" maxlength="30" data-t48f="division" value="${esc(F.division)}" placeholder="例如：羿升"></label>
        <label>姓名<input type="text" maxlength="30" data-t48f="name" value="${esc(F.name)}"></label>
        <label class="t-rank">職級身分<select data-t48f="rank"><option value="">請選擇</option>${RANKS.map(x=>`<option${F.rank===x?" selected":""}>${x}</option>`).join("")}</select></label>
      </div>
      <div class="t-sync" id="t48sync" role="status" hidden></div>
      <div class="t-dash" id="t48dash">${dashHTML(cf, r)}</div>
      ${cf.secs.map((s,i)=>secHTML(cf, s, i, r)).join("")}
      <div class="t-foot">
        <button type="button" class="btn primary" data-t48x="send">📤 送出我的自評</button>
        <button type="button" class="btn" data-t48x="card">🖼 生成摘要卡</button>
        <button type="button" class="btn" data-t48x="copy">📋 複製文字（LINE）</button>
        <button type="button" class="btn link" data-t48x="reset">全部重設</button>
        <span class="t-err" id="t48err" role="alert"></span>
        <span class="t-sent" id="t48sent">${F.sentAt?`✅ 已送出（${esc(fmtTime(F.sentAt))}）。之後再修改，按「送出」就會更新。`:"填好後按「送出」，訓育組就收得到；之後想改，回來改完再送一次即可。"}</span>
      </div></div>`;
  }
  function update(){
    const cf = cfg(), r = calc(cf, F);
    const d = document.getElementById("t48dash"); if(d) d.innerHTML = dashHTML(cf, r);
    r.secs.forEach((x,i)=>{ const el = box.querySelector(`[data-t48sub="${i}"]`); if(el){ el.textContent = f1(x.h)+"h"; el.classList.toggle("on", x.h>0); } });
    for(const { x, g } of itemsOf(cf)){
      const el = box.querySelector(`[data-it="${CSS.escape(x.id)}"]`); if(!el) continue;
      el.classList.toggle("on", !!F.checks[x.id]);
      if(x.alt!=null && x.alt!==""){ el.querySelector(".h").innerHTML = altOn(x,F)?`<s>${f1(x.h)}h</s>${f1(x.alt)}h`:`${f1(x.h)}h`; const n = box.querySelector(`[data-t48an="${CSS.escape(x.id)}"]`); if(n) n.hidden = !altOn(x,F); }
    }
    for(const s of cf.secs){
      if(s.type==="count"){ const o = box.querySelector(`[data-t48o="${CSS.escape(s.id)}"]`), n = +F.counts[s.id]||0; if(o) o.innerHTML = `預計參與 <b>${n}</b> ${esc(s.unit)} ＝ <b>${f1(n*s.per)}</b> 小時`; const rg = box.querySelector(`input[type=range][data-t48n="${CSS.escape(s.id)}"]`); if(rg && +rg.value!==n) rg.value = n; }
      else if(s.all){ const b = box.querySelector(`[data-t48all="${CSS.escape(s.id)}"]`); if(b) b.textContent = s.groups.every(g=>g.items.every(x=>F.checks[x.id]))?"全部取消":"一鍵全選"; }
    }
    F.editedAt = new Date().toISOString(); saveF();
  }
  const setTop = () => { const h = box.querySelector(".t-top"); if(h) box.style.setProperty("--t48top", h.offsetHeight+"px"); };
  window.addEventListener("resize", ()=>{ if(!box.hidden) setTop(); });
  function open(){ loadF(); draw(); box.hidden = false; setTop(); syncCheck(); document.documentElement.style.overflow = "hidden"; box.scrollTop = 0; setTimeout(()=>box.querySelector("[data-t48x=close]")?.focus(), 0); }
  function close(){ box.hidden = true; box.innerHTML = ""; document.documentElement.style.overflow = ""; btn.focus(); }
  btn.addEventListener("click", open);
  window.openT48 = open;
  // 換裝置同步：用「事業部＋姓名」找已送出的紀錄
  let syncSeq = 0, syncSrv = null;
  function applySrv(srv, key){
    const d = srv.data || {};
    F.checks = d.checks || {}; F.counts = d.counts || {}; F.hasAlt = !!d.hasAlt;
    if(srv.rank) F.rank = srv.rank;
    F.sentAt = srv.at; F.sentKey = key; F.editedAt = srv.at; saveF();
    draw(); setTop();
    const sy = document.getElementById("t48sync"); if(sy){ sy.innerHTML = `✅ 已載入您 ${esc(fmtTime(srv.at))} 送出的紀錄`; sy.hidden = false; }
  }
  async function syncCheck(){
    if(!F.division || !F.name) return;
    const key = F.division+"|"+F.name, seq = ++syncSeq;
    let j; try{ j = await api("t48/mine", { division:F.division, name:F.name }); }catch(_){ return; }
    if(seq!==syncSeq || box.hidden || !j.found || key!==F.division+"|"+F.name) return;
    const srv = j.item;
    if(F.sentKey===key && F.sentAt && srv.at <= F.sentAt) return;
    const empty = !Object.keys(F.checks||{}).length && !Object.values(F.counts||{}).some(Boolean);
    const unsent = !!F.editedAt && (!F.sentAt || F.editedAt > F.sentAt);
    if(empty || !unsent){ applySrv(srv, key); return; }
    syncSrv = { srv, key };
    const sy = document.getElementById("t48sync");
    if(sy){ sy.innerHTML = `找到您 ${esc(fmtTime(srv.at))} 送出的紀錄（這台裝置上有還沒送出的修改）<button type="button" class="btn sm primary" data-t48x="load">載入已送出的紀錄</button><button type="button" class="btn sm link" data-t48x="keep">保留目前內容</button>`; sy.hidden = false; }
  }

  box.addEventListener("change", e=>{
    const t = e.target, d = t.dataset;
    if(d.t48f){ F[d.t48f] = t.value.trim(); saveF(); if(d.t48f!=="rank") syncCheck(); return; }
    if(d.t48c){ if(t.checked) F.checks[d.t48c] = true; else delete F.checks[d.t48c]; }
    else if(d.t48alt){ F.hasAlt = t.checked; }
    else if(d.t48n){ F.counts[d.t48n] = +t.value; }
    else return;
    update();
  });
  box.addEventListener("input", e=>{ const d = e.target.dataset; if(d.t48n && e.target.type==="range"){ F.counts[d.t48n] = +e.target.value; update(); } else if(d.t48f && e.target.tagName==="INPUT"){ F[d.t48f] = e.target.value.trim(); saveF(); } });
  box.addEventListener("toggle", e=>{ const s = e.target.dataset && e.target.dataset.sec; if(s){ F.open[s] = e.target.open; saveF(); } }, true);
  box.addEventListener("click", async e=>{
    const t = e.target.closest("button"); if(!t) return;
    const d = t.dataset, cf = cfg();
    if(d.t48d){ const s = cf.secs.find(x=>x.id===d.t48d); if(!s) return; F.counts[s.id] = Math.max(0, Math.min(s.max, (+F.counts[s.id]||0) + (+d.d))); update(); }
    else if(d.t48all){ const s = cf.secs.find(x=>x.id===d.t48all); const all = s.groups.every(g=>g.items.every(x=>F.checks[x.id])); for(const g of s.groups) for(const x of g.items){ if(all) delete F.checks[x.id]; else F.checks[x.id] = true; const cb = box.querySelector(`[data-t48c="${CSS.escape(x.id)}"]`); if(cb) cb.checked = !all; } update(); }
    else if(d.t48x==="close") close();
    else if(d.t48x==="load"){ if(syncSrv) applySrv(syncSrv.srv, syncSrv.key); }
    else if(d.t48x==="keep"){ const sy = document.getElementById("t48sync"); if(sy) sy.hidden = true; setTop(); }
    else if(d.t48x==="reset"){ if(!confirm("確定要清空所有勾選與數值嗎？（姓名和事業部會保留）")) return; Object.assign(F, { checks:{}, counts:{}, hasAlt:false }); saveF(); draw(); setTop(); }
    else if(d.t48x==="copy") copyText(lineText(cf));
    else if(d.t48x==="card") showCard(cf);
    else if(d.t48x==="send") send(t);
  });
  document.addEventListener("keydown", e=>{ if(e.key!=="Escape") return; if(!cbox.hidden){ cbox.hidden = true; cbox.innerHTML = ""; } else if(!box.hidden) close(); });

  async function send(b){
    const er = document.getElementById("t48err"), cf = cfg(), r = calc(cf, F);
    if(!F.division || !F.name){ er.textContent = "請先填寫事業部和姓名"; box.querySelector(F.division?"[data-t48f=name]":"[data-t48f=division]")?.focus(); return; }
    if(!F.rank){ er.textContent = "請選擇職級身分"; box.querySelector("[data-t48f=rank]")?.focus(); return; }
    b.disabled = true; er.textContent = "";
    try{
      const j = await api("t48/submit", { division:F.division, name:F.name, rank:F.rank, unit:F.unit, total:r.total, mp:r.mp, data:{ checks:F.checks, counts:F.counts, hasAlt:F.hasAlt } });
      F.sentAt = j.at || new Date().toISOString(); F.sentKey = F.division+"|"+F.name; F.editedAt = F.sentAt; saveF(); const sy = document.getElementById("t48sync"); if(sy) sy.hidden = true;
      const s = document.getElementById("t48sent"); if(s) s.textContent = `✅ 已送出（${fmtTime(F.sentAt)}）。之後再修改，按「送出」就會更新。`;
      toast(`已送出：${f1(r.total)} 小時`);
    }catch(ex){ er.textContent = ex && ex.error==="too_fast" ? "送出太頻繁，請 1 分鐘後再試" : errMsg(ex); }
    b.disabled = false;
  }
  function lineText(cf){
    const r = calc(cf, F), s = status(cf, r.total);
    const L = [`【${cf.year} 培訓時數 ${cf.target}h 達標自評回報】`, `單位：${F.division||"＿＿"}`, `姓名：${F.name||"＿＿"}${F.rank?`（${F.rank}）`:""}`,
      `預計年度總時數：${f1(r.total)} 小時（${s.k==="ok"?`已達成 ${cf.target}h 目標！`:s.k==="half"?`已過半年線，還差 ${f1(cf.target-r.total)}h`:`未達 ${cf.half}h，還差 ${f1(cf.target-r.total)}h`}）`,
      `預估學習地圖 MP 加碼：+${mpTxt(r.mp)} 萬${r.capped?"（已達上限）":""}`, "--- 預計參與項目 ---"];
    for(const x of r.secs){ if(!x.lines.length) continue;
      L.push(`• ${x.s.short||x.s.t}（${f1(x.h)}h）`);
      if(x.s.type==="count") L.push(`　${x.lines[0].label}`); else for(const l of x.lines) L.push(`　${x.s.id==="map"?l.id+" ":""}${l.cert?"【證】":""}${l.name} ${f1(l.h)}h`);
    }
    if(!r.secs.some(x=>x.lines.length)) L.push("（尚未勾選）");
    return L.join("\n");
  }
  async function copyText(t){
    let ok = false;
    try{ await navigator.clipboard.writeText(t); ok = true; }catch(_){
      const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try{ ok = document.execCommand("copy"); }catch(__){} ta.remove();
    }
    toast(ok ? "已複製！可直接貼上 LINE 回報" : "無法自動複製，請改用摘要卡截圖");
  }
  function cardHTML(cf){
    const r = calc(cf, F), s = status(cf, r.total);
    return `<div class="t48-card" id="t48card">
      <div class="hd"><small>${cf.year} 培訓時數 ${cf.target}h 達標規劃</small><b>個人培訓規劃摘要</b></div>
      <div class="who">${esc(F.division||"—")}・<b>${esc(F.name||"—")}</b>${F.rank?`・${esc(F.rank)}`:""}</div>
      <div class="big"><b>${f1(r.total)}</b><span>小時</span><span class="t48-tag ${s.k}">${s.k==="ok"?"🎉 已達成 "+cf.target+"h":s.k==="half"?"👍 已過半年線":"⚠️ 未達 "+cf.half+"h"}</span></div>
      <div class="mp">預估學習地圖 MP 加碼：<b>+${mpTxt(r.mp)} 萬</b>${r.capped?"（已達上限）":""}</div>
      <ul>${r.secs.filter(x=>x.lines.length).map(x=>`<li><span class="k">${esc(x.s.short||x.s.t)}</span><span class="v">${x.s.type==="count"?esc(x.lines[0].label):x.lines.map(l=>`<span>${x.s.id==="map"?esc(l.id)+" ":""}${l.cert?`<i class="cert">證</i>`:""}${esc(l.name)}</span>`).join("")}</span><span class="h">${f1(x.h)}h</span></li>`).join("") || `<li><span class="v">尚未勾選任何項目</span></li>`}</ul>
      <div class="ft">${esc(fmtTime(new Date().toISOString()))} 產生</div></div>`;
  }
  function showCard(cf){
    cbox.innerHTML = `<div class="t-cwrap">${cardHTML(cf)}<div class="t-cbtns"><button type="button" class="btn primary" data-t48k="png">💾 存成圖片</button><button type="button" class="btn" data-t48k="close">關閉</button></div><p class="hint" style="color:#fff;text-align:center;margin:0">也可以直接截圖，傳給單位主管或訓育組。</p></div>`;
    cbox.hidden = false; cbox.querySelector("[data-t48k=png]").focus();
  }
  let h2cP = null;
  const loadH2C = () => window.html2canvas ? Promise.resolve(window.html2canvas) : (h2cP || (h2cP = new Promise((ok, no)=>{
    const sc = document.createElement("script"); sc.src = "/vendor/html2canvas.min.js";
    sc.onload = () => ok(window.html2canvas); sc.onerror = () => { h2cP = null; no(new Error("load")); };
    document.head.appendChild(sc);
  })));
  cbox.addEventListener("click", async e=>{
    if(e.target===cbox){ cbox.hidden = true; cbox.innerHTML = ""; return; }
    const t = e.target.closest("[data-t48k]"); if(!t) return;
    if(t.dataset.t48k==="close"){ cbox.hidden = true; cbox.innerHTML = ""; return; }
    t.disabled = true; t.textContent = "產生中…";
    try{
      const h2c = await loadH2C(); try{ await document.fonts.ready; }catch(_){}
      const cv = await h2c(document.getElementById("t48card"), { scale: 2, backgroundColor: "#ffffff", logging: false });
      const blob = await new Promise(ok=>cv.toBlob(ok, "image/png"));
      const name = `${cfg().year}培訓自評_${(F.name||"摘要").replace(/[\\/:*?"<>|]/g,"")}.png`;
      const file = new File([blob], name, { type:"image/png" });
      if(navigator.canShare && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && navigator.canShare({ files:[file] })){ try{ await navigator.share({ files:[file] }); }catch(_){} }
      else saveBlob(blob, name);
    }catch(ex){ toast("無法產生圖片，請直接截圖"); }
    t.disabled = false; t.textContent = "💾 存成圖片";
  });

  /* ================= 共用：下載、Excel、PDF ================= */
  function saveBlob(blob, name){ const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
  // 極簡 .xlsx 產生器（不壓縮的 zip）
  const CRC = (()=>{ const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for(let i=0;i<b.length;i++) c = CRC[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
  function zip(files){
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for(const f of files){
      const nm = enc.encode(f.name), d = enc.encode(f.text), crc = crc32(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(12,0x21,true); h.setUint32(14,crc,true); h.setUint32(18,d.length,true); h.setUint32(22,d.length,true); h.setUint16(26,nm.length,true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(14,0x21,true); c.setUint32(16,crc,true); c.setUint32(20,d.length,true); c.setUint32(24,d.length,true); c.setUint16(28,nm.length,true); c.setUint32(42,off,true);
      cen.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + d.length;
    }
    const cs = cen.reduce((a,b)=>a+b.length,0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const xe = v => String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const colN = i => { let s = ""; i++; while(i){ const m = (i-1)%26; s = String.fromCharCode(65+m) + s; i = Math.floor((i-1)/26); } return s; };
  // sheets: [{ name, rows:[[cell]], widths:[], head:行數 }]；cell 可為 數字／字串／{v, s:1 表頭 2 粗體}
  function xlsx(sheets){
    const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', RNS = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const files = [];
    sheets.forEach((sh, si)=>{
      const rows = sh.rows.map((row, ri)=>`<row r="${ri+1}">${row.map((c0, ci)=>{
        const c = c0 && typeof c0==="object" ? c0 : { v:c0 }, s = c.s || (ri < (sh.head||0) ? 1 : 0), ref = colN(ci)+(ri+1);
        if(c.v==null || c.v==="") return s ? `<c r="${ref}" s="${s}"/>` : "";
        return typeof c.v==="number" && isFinite(c.v) ? `<c r="${ref}"${s?` s="${s}"`:""}><v>${c.v}</v></c>` : `<c r="${ref}" t="inlineStr"${s?` s="${s}"`:""}><is><t xml:space="preserve">${xe(c.v)}</t></is></c>`;
      }).join("")}</row>`).join("");
      const cols = (sh.widths||[]).length ? `<cols>${sh.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
      const pane = sh.head ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sh.head}" topLeftCell="A${sh.head+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
      files.push({ name:`xl/worksheets/sheet${si+1}.xml`, text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet ${NS}>${pane}${cols}<sheetData>${rows}</sheetData></worksheet>` });
    });
    const sn = n => String(n).replace(/[\[\]:*?\/\\]/g," ").slice(0,31) || "Sheet";
    files.unshift(
      { name:"[Content_Types].xml", text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
      { name:"_rels/.rels", text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { name:"xl/workbook.xml", text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook ${NS} ${RNS}><sheets>${sheets.map((s,i)=>`<sheet name="${xe(sn(s.name))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>` },
      { name:"xl/_rels/workbook.xml.rels", text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name:"xl/styles.xml", text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet ${NS}><fonts count="3"><font><sz val="11"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="11"/><name val="Microsoft JhengHei"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDF3E1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` },
    );
    return zip(files);
  }
  window.t48xlsx = xlsx;
  // PDF：預覽 → 列印「另存為 PDF」
  const pbox = document.createElement("div"); pbox.id = "t48p"; pbox.hidden = true; pbox.setAttribute("role","dialog"); pbox.setAttribute("aria-label","報表預覽");
  document.body.appendChild(pbox);
  const pageSt = document.createElement("style"); document.head.appendChild(pageSt);
  let pdfName = "";
  function openReport(title, docHTML, land, fname){
    pdfName = fname;
    pbox.innerHTML = `<div class="tp-bar"><b>${esc(title)}</b><button type="button" class="btn primary" data-tp="print">下載 PDF</button><button type="button" class="btn link" data-tp="close">關閉</button>
      <span class="tp-hint">在列印視窗選「另存為 PDF」${land?"、版面選「橫向」":""}；建議關掉「頁首和頁尾」、勾選「背景圖形」。</span></div><div class="tp-doc ${land?"land":"por"}">${docHTML}</div>`;
    pageSt.textContent = `@media print{@page{size:A4 ${land?"landscape":"portrait"};margin:10mm}}`;
    pbox.hidden = false; document.body.classList.add("tp-printing"); document.documentElement.style.overflow = "hidden"; pbox.scrollTop = 0;
    const doc = pbox.querySelector(".tp-doc"), s = Math.min(1, (window.innerWidth-24)/((land?277:190)*96/25.4)); if(s<1) doc.style.zoom = String(s);
  }
  function closeReport(){ pbox.hidden = true; pbox.innerHTML = ""; pageSt.textContent = ""; document.body.classList.remove("tp-printing"); document.documentElement.style.overflow = ""; }
  pbox.addEventListener("click", e=>{
    const t = e.target.closest("[data-tp]"); if(!t) return;
    if(t.dataset.tp==="close") closeReport();
    else { const old = document.title; document.title = pdfName; const done = ()=>{ document.title = old; window.removeEventListener("afterprint", done); }; window.addEventListener("afterprint", done); setTimeout(()=>window.print(), 50); }
  });
  document.addEventListener("keydown", e=>{ if(e.key==="Escape" && !pbox.hidden) closeReport(); });
  const docHead = (title, sub) => `<h1>${esc(title)}</h1><div class="tp-sub">${esc(sub)}</div><div class="tp-meta"><span>製表日期：${today()}</span><span>製表人：${esc((typeof makerName==="function"&&makerName())||"＿＿＿＿")}</span></div>`;

  /* ================= 後台：自評統計 ================= */
  const T = { items:null, fc:null, loading:false, filter:"all", div:"", q:"", open:{}, del:null, cfg:null, cfgErr:"", cfgBusy:false, fcCur:null, fcDirty:false, fcBusy:false };
  async function load(){
    if(T.loading) return; T.loading = true;
    try{ const j = await api("admin/t48/list", {}); T.items = j.items || []; T.fc = j.forecast && Array.isArray(j.forecast.list) ? j.forecast : { list:[] }; }
    catch(e){ T.items = T.items || []; T.fc = T.fc || { list:[] }; toast(errMsg(e)); }
    T.loading = false; redraw(); redrawFc();
  }
  const rowsAll = () => { const cf = cfg(); return (T.items||[]).map(x=>{ const r = calc(cf, x.data||{}); return { ...x, r, st: status(cf, r.total) }; }); };
  const divsOf = rows => [...new Set(rows.map(x=>x.division).filter(Boolean))].sort(new Intl.Collator("zh-Hant-TW").compare);
  function shown(rows){
    const q = T.q.trim().toLowerCase();
    return rows.filter(x=>(T.filter==="all"||x.st.k===T.filter) && (!T.div||x.division===T.div) && (!q || (x.name+x.division).toLowerCase().includes(q)))
      .sort((a,b)=>b.r.total-a.r.total || String(a.division).localeCompare(b.division,"zh-Hant-TW"));
  }
  function itemStats(rows){
    const cf = cfg(), out = [];
    for(const s of cf.secs){
      if(s.type==="count"){ const on = rows.filter(x=>+(x.data.counts||{})[s.id]>0), sum = on.reduce((a,x)=>a+Math.min(s.max,+(x.data.counts||{})[s.id]||0),0);
        out.push({ s, id:s.id, name:s.t, per:`每${s.unit} ${f1(s.per)}h`, n:on.length, avg: on.length ? sum/on.length : 0, hours: sum*s.per, count:true }); }
      else for(const g of s.groups) for(const x of g.items){ const on = rows.filter(r=>(r.data.checks||{})[x.id]); out.push({ s, id:x.id, name:x.n, per:`${f1(x.h)}h`, n:on.length, hours:on.reduce((a,r)=>a+hoursOf(x, r.data),0) }); }
    }
    return out;
  }
  function summary(rows){
    const n = rows.length, tot = rows.reduce((a,x)=>a+x.r.total,0), mp = rows.reduce((a,x)=>a+x.r.mp,0);
    return { n, tot, mp, avg: n ? tot/n : 0, ok: rows.filter(x=>x.st.k==="ok").length, half: rows.filter(x=>x.st.k==="half").length, low: rows.filter(x=>x.st.k==="low").length };
  }
  window.t48Extra = () => T.items ? `<span class="who">已填 ${T.items.length} 人</span>` : "";
  function listHTML(){
    const cf = cfg(), all = rowsAll(), rows = shown(all);
    if(!all.length) return `<p class="who">還沒有人送出自評。同事從網站右下角「📚 48h 自評」填寫後，會出現在這裡。</p>`;
    if(!rows.length) return `<p class="who">沒有符合條件的資料。</p>`;
    const secs = cf.secs;
    return `<div class="tbl"><table><thead><tr><th>#</th><th>事業部</th><th>姓名</th><th>職級</th><th class="n">總時數</th><th>狀態</th><th class="n">MP 加碼</th>${secs.map(s=>`<th class="n">${esc(s.short||s.t)}</th>`).join("")}<th>更新</th><th></th></tr></thead><tbody>${rows.map((x,i)=>{
      const op = T.open[x.pkey];
      return `<tr><td class="t">${i+1}</td><td>${esc(x.division)}</td><td><button type="button" class="linkish" data-t48a="open" data-k="${esc(x.pkey)}" aria-expanded="${!!op}">${esc(x.name)}</button></td><td>${esc(x.rank||"—")}</td><td class="n"><b>${f1(x.r.total)}</b></td><td><span class="st ${x.st.k}">${x.st.short}</span></td><td class="n">+${mpTxt(x.r.mp)}</td>${x.r.secs.map(s=>`<td class="n">${s.h?f1(s.h):"—"}</td>`).join("")}<td class="t">${esc(fmtTime(x.at))}</td>
        <td>${T.del===x.pkey?`<button type="button" class="btn sm danger" data-t48a="del-yes" data-k="${esc(x.pkey)}">確定刪除</button><button type="button" class="btn sm link" data-t48a="del-no">取消</button>`:`<button type="button" class="btn sm link" data-t48a="del" data-k="${esc(x.pkey)}" aria-label="刪除 ${esc(x.name)} 的自評">🗑</button>`}</td></tr>
        ${op?`<tr class="t-det"><td></td><td colspan="${secs.length+8}">${x.r.secs.filter(s=>s.lines.length).map(s=>`<div><b>${esc(s.s.short||s.s.t)}</b>（${f1(s.h)}h）：${s.s.type==="count"?esc(s.lines[0].label):s.lines.map(l=>`${esc(l.label)} ${f1(l.h)}h`).join("、")}</div>`).join("") || "沒有勾選任何項目"}${x.data.hasAlt?`<div class="who">已勾選「已持有 AFP」</div>`:""}</td></tr>`:""}`;
    }).join("")}</tbody></table></div>`;
  }
  window.t48Admin = function(){
    if(T.items==null) setTimeout(load, 0);
    const cf = cfg(), all = rowsAll(), sm = summary(T.div ? all.filter(x=>x.division===T.div) : all), divs = divsOf(all);
    const stats = itemStats(T.div ? all.filter(x=>x.division===T.div) : all);
    return `<section class="panel" id="t48adm"><h2>📚 ${cf.year} 培訓時數 48h 自評統計</h2>
      <p class="who">同事從網站右下角「📚 48h 自評」送出的內容（同一人再送會覆蓋）。總管理員和訓育委員看得到。</p>
      ${T.items==null ? `<p class="who">載入中…</p>` : `
      <div class="t-tiles">
        <div class="t-tile"><small>已填寫${T.div?`（${esc(T.div)}）`:""}</small><b>${sm.n}</b> 人</div>
        <div class="t-tile ok"><small>達標（≥${cf.target}h）</small><b>${sm.ok}</b> 人</div>
        <div class="t-tile half"><small>半年線（${cf.half}～${cf.target-1}h）</small><b>${sm.half}</b> 人</div>
        <div class="t-tile low"><small>未達 ${cf.half}h</small><b>${sm.low}</b> 人</div>
        <div class="t-tile"><small>平均每人</small><b>${f1(sm.avg)}</b> h</div>
        <div class="t-tile"><small>總時數</small><b>${f1(sm.tot).replace(/\B(?=(\d{3})+(?!\d))/g,",")}</b> h</div>
        <div class="t-tile"><small>MP 加碼合計</small><b>+${mpTxt(sm.mp)}</b> 萬</div>
      </div>
      <div class="t-filt">
        <div class="seg-tabs">${[["all","全部"],["ok","達標"],["half",`${cf.half}～${cf.target-1}h`],["low",`未達 ${cf.half}h`]].map(([k,l])=>`<button type="button" class="btn sm ${T.filter===k?"primary":""}" data-t48a="f" data-k="${k}">${l}</button>`).join("")}</div>
        <select data-t48a="div" aria-label="事業部"><option value="">全部事業部</option>${divs.map(d=>`<option${T.div===d?" selected":""}>${esc(d)}</option>`).join("")}</select>
        <input type="search" placeholder="搜尋姓名" value="${esc(T.q)}" data-t48a="q" aria-label="搜尋姓名">
        <span class="sp"><button type="button" class="btn sm" data-t48a="xlsx">⬇ 匯出 Excel</button><button type="button" class="btn sm" data-t48a="pdf">📄 PDF 報表</button><button type="button" class="btn sm link" data-t48a="reload">重新整理</button></span>
      </div>
      <div id="t48list">${listHTML()}</div>
      <details class="t-box"${T.statOpen?" open":""} data-t48box="stat"><summary>📊 各項目參加人數${T.div?`（${esc(T.div)}）`:""}</summary>
        <div class="tbl"><table><thead><tr><th>代號</th><th>項目</th><th class="n">時數</th><th class="n">人數</th><th class="n">總時數</th></tr></thead><tbody>${stats.map(x=>`<tr><td class="t">${esc(x.count?"":x.id)}</td><td>${esc(x.name)}${x.count&&x.n?`<span class="who">（平均 ${f1(x.avg)} ${esc(x.s.unit)}）</span>`:""}</td><td class="n">${esc(x.per)}</td><td class="n">${x.n||"—"}</td><td class="n">${x.hours?f1(x.hours):"—"}</td></tr>`).join("")}</tbody></table></div></details>`}
      <details class="t-box"${T.cfg?" open":""} data-t48box="cfg"><summary>⚙️ 項目與時數設定</summary>${cfgHTML()}</details>
    </section>`;
  };
  const redraw = () => { const el = document.getElementById("t48adm"); if(el){ const f = el.closest("[data-fold]") || el; f.outerHTML = fold("t48", t48Admin(), t48Extra()); } };
  const drawList = () => { const el = document.getElementById("t48list"); if(el) el.innerHTML = listHTML(); };

  function exportXlsx(){
    const cf = cfg(), all = rowsAll(), rows = shown(all), items = itemsOf(cf), counts = cf.secs.filter(s=>s.type==="count");
    const head = ["#","事業部","姓名","職級","總時數","狀態","MP加碼(萬)", ...cf.secs.map(s=>s.short||s.t), ...items.map(({x})=>`${x.id} ${x.n}`), ...counts.map(s=>`${s.short||s.t}（${s.unit}）`), "已持有AFP","更新時間"];
    const body = rows.map((x,i)=>[i+1, x.division, x.name, x.rank, +f1(x.r.total), x.st.short, +mpTxt(x.r.mp), ...x.r.secs.map(s=>+f1(s.h)), ...items.map(({x:it})=>(x.data.checks||{})[it.id] ? +f1(hoursOf(it, x.data)) : ""), ...counts.map(s=>+(x.data.counts||{})[s.id]||""), x.data.hasAlt?"是":"", fmtTime(x.at)]);
    const st = itemStats(T.div ? all.filter(x=>x.division===T.div) : all), sm = summary(rows);
    const blob = xlsx([
      { name:"個人明細", head:1, rows:[head, ...body], widths:[5,12,10,13,8,10,10, ...cf.secs.map(()=>10), ...items.map(()=>9), ...counts.map(()=>10), 9, 12] },
      { name:"項目統計", head:1, rows:[["代號","項目","時數","人數","總時數"], ...st.map(x=>[x.count?"":x.id, x.name+(x.count&&x.n?`（平均 ${f1(x.avg)} ${x.s.unit}）`:""), x.per, x.n, +f1(x.hours)])], widths:[7,36,12,8,10] },
      { name:"摘要", rows:[[{v:`${cf.year} 培訓時數 ${cf.target}h 自評統計`,s:2}],["範圍", T.div||"全部事業部"],["篩選", {all:"全部",ok:"達標",half:"半年線",low:"未達半年線"}[T.filter]],["已填人數", sm.n],["達標人數", sm.ok],["半年線人數", sm.half],["未達半年線人數", sm.low],["平均時數", +f1(sm.avg)],["總時數", +f1(sm.tot)],["MP 加碼合計(萬)", +mpTxt(sm.mp)],["製表日期", today()]], widths:[18,20] },
    ]);
    saveBlob(blob, `${cf.year}培訓48h自評統計_${today()}.xlsx`);
  }
  function exportPdf(){
    const cf = cfg(), all = rowsAll(), rows = shown(all), sm = summary(rows), st = itemStats(T.div ? all.filter(x=>x.division===T.div) : all);
    const sub = `${T.div||"全部事業部"}・${{all:"全部",ok:"達標",half:"半年線",low:"未達半年線"}[T.filter]}${T.q?`・搜尋「${T.q}」`:""}`;
    const html = docHead(`${cf.year} 培訓時數 ${cf.target}h 自評統計表`, sub)
      + `<div class="tiles"><div><small>已填寫</small><b>${sm.n}</b> 人</div><div><small>達標 ≥${cf.target}h</small><b class="ok">${sm.ok}</b> 人</div><div><small>${cf.half}～${cf.target-1}h</small><b class="half">${sm.half}</b> 人</div><div><small>未達 ${cf.half}h</small><b class="low">${sm.low}</b> 人</div><div><small>平均每人</small><b>${f1(sm.avg)}</b> h</div><div><small>總時數</small><b>${f1(sm.tot)}</b> h</div><div><small>MP 加碼合計</small><b>+${mpTxt(sm.mp)}</b> 萬</div></div>`
      + `<h2>個人明細</h2><table class="pp"><thead><tr><th>#</th><th>事業部</th><th>姓名</th><th>職級</th><th>總時數</th><th>狀態</th><th>MP 加碼</th>${cf.secs.map(s=>`<th>${esc(s.short||s.t)}</th>`).join("")}<th>勾選項目</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.division)}</td><td>${esc(x.name)}</td><td>${esc(x.rank)}</td><td><b>${f1(x.r.total)}</b></td><td class="${x.st.k}">${x.st.short}</td><td>+${mpTxt(x.r.mp)}</td>${x.r.secs.map(s=>`<td>${s.h?f1(s.h):""}</td>`).join("")}<td class="l" style="font-size:7.5pt">${x.r.secs.flatMap(s=>s.s.type==="count"?(s.lines.length?[`${s.s.short||s.s.t} ${s.lines[0].label}`]:[]):s.lines.map(l=>l.id)).map(esc).join("、")}</td></tr>`).join("")}</tbody></table>`
      + `<h2>各項目參加人數${T.div?`（${esc(T.div)}）`:""}</h2><table><thead><tr><th>代號</th><th>項目</th><th>時數</th><th>人數</th><th>總時數</th></tr></thead><tbody>${st.map(x=>`<tr><td>${esc(x.count?"":x.id)}</td><td class="l">${esc(x.name)}${x.count&&x.n?`（平均 ${f1(x.avg)} ${esc(x.s.unit)}）`:""}</td><td>${esc(x.per)}</td><td>${x.n||""}</td><td>${x.hours?f1(x.hours):""}</td></tr>`).join("")}</tbody></table>`;
    openReport("自評統計報表預覽", html, true, `${cf.year}培訓48h自評統計_${today()}`);
  }

  /* ---------- 項目與時數設定 ---------- */
  function cfgHTML(){
    if(!T.cfg) return `<div class="t-cfg"><p class="who">修改後，同事的自評表會立刻換成新的項目與時數；後台統計也會用新時數重新計算。</p><button type="button" class="btn sm primary" data-t48a="cfg-edit">✏️ 開始修改</button></div>`;
    const c = T.cfg, inp = (path, v, cls, num, ph) => `<input type="${num?"number":"text"}"${num?' step="0.5" min="0" inputmode="decimal"':""} class="${cls||""}" data-cf="${path}"${num?' data-num="1"':""} value="${esc(v??"")}"${ph?` placeholder="${esc(ph)}"`:""}>`;
    return `<div class="t-cfg">
      <div class="row"><label>年度${inp("year",c.year,"w-s",1)}</label><label>年度目標（小時）${inp("target",c.target,"w-s",1)}</label><label>半年達標線（小時）${inp("half",c.half,"w-s",1)}</label><label>MP 加碼上限（萬）${inp("mpCap",c.mpCap,"w-s",1)}</label></div>
      ${c.secs.map((s,si)=>`<fieldset><legend>${si+1}. ${esc(s.t||"（未命名）")}</legend>
        <div class="row"><label>標題${inp(`secs.${si}.t`,s.t,"w-l")}</label><label>簡稱（報表、LINE 用）${inp(`secs.${si}.short`,s.short,"w-m")}</label>
          ${s.type==="count"?`<label>每${esc(s.unit)}時數${inp(`secs.${si}.per`,s.per,"w-s",1)}</label><label>最多幾${esc(s.unit)}${inp(`secs.${si}.max`,s.max,"w-s",1)}</label><label>單位${inp(`secs.${si}.unit`,s.unit,"w-s")}</label>`:""}</div>
        <label>說明（同事會看到）<textarea data-cf="secs.${si}.note" maxlength="300">${esc(s.note||"")}</textarea></label>
        ${s.type==="count"?"":(s.groups||[]).map((g,gi)=>`<div class="grp">
          ${(s.groups.length>1||g.t||+g.mp)?`<div class="row"><label>分類名稱${inp(`secs.${si}.groups.${gi}.t`,g.t,"w-l")}</label><label>MP 加碼（萬／小時）${inp(`secs.${si}.groups.${gi}.mp`,g.mp,"w-s",1)}</label>${s.groups.length>1?`<button type="button" class="btn sm link" data-t48a="cfg-delg" data-s="${si}" data-g="${gi}">刪除這個分類</button>`:""}</div>`:""}
          <table><thead><tr><th>代號</th><th>項目名稱</th><th>時數</th><th>證照</th><th></th></tr></thead><tbody>${g.items.map((x,xi)=>`<tr><td class="cid">${inp(`secs.${si}.groups.${gi}.items.${xi}.id`,x.id)}</td><td>${inp(`secs.${si}.groups.${gi}.items.${xi}.n`,x.n)}${x.alt!=null&&x.alt!==""?`<div class="who" style="font-size:12px">特殊規則：${esc(x.altNote||"")}（改認列 ${inp(`secs.${si}.groups.${gi}.items.${xi}.alt`,x.alt,"w-s",1)} 小時）</div>`:""}</td><td class="ch">${inp(`secs.${si}.groups.${gi}.items.${xi}.h`,x.h,"",1)}</td><td class="cx" style="text-align:center"><input type="checkbox" style="width:18px;height:18px" data-cfc="secs.${si}.groups.${gi}.items.${xi}.cert"${x.cert?" checked":""} aria-label="${esc(x.n)} 是證照"></td><td class="cx"><button type="button" class="btn sm link" data-t48a="cfg-deli" data-s="${si}" data-g="${gi}" data-i="${xi}" aria-label="刪除 ${esc(x.n)}">🗑</button></td></tr>`).join("")}</tbody></table>
          <button type="button" class="btn sm" data-t48a="cfg-addi" data-s="${si}" data-g="${gi}">＋ 新增項目</button></div>`).join("")}
        ${s.type==="count"?"":`<div class="row" style="margin-top:8px">${s.id==="map"||s.groups.length>1?`<button type="button" class="btn sm" data-t48a="cfg-addg" data-s="${si}">＋ 新增分類</button>`:""}<button type="button" class="btn sm link" data-t48a="cfg-dels" data-s="${si}">刪除整個區塊</button></div>`}
      </fieldset>`).join("")}
      <button type="button" class="btn sm" data-t48a="cfg-adds">＋ 新增勾選區塊</button>
      <div class="bar"><button type="button" class="btn primary" data-t48a="cfg-save"${T.cfgBusy?" disabled":""}>💾 儲存設定</button><button type="button" class="btn" data-t48a="cfg-cancel">取消</button><button type="button" class="btn link" data-t48a="cfg-def">還原成規格書預設值</button><span class="err">${esc(T.cfgErr)}</span></div>
    </div>`;
  }
  function setPath(o, path, v){ const k = path.split("."); let x = o; for(let i=0;i<k.length-1;i++) x = x[k[i]]; x[k[k.length-1]] = v; }
  function cfgCheck(c){
    const ids = new Set();
    for(const s of c.secs){
      if(!s.t) return "有區塊沒有標題";
      if(s.type==="count"){ if(!(s.max>=1)) return `「${s.t}」最多次數要 ≥ 1`; continue; }
      for(const g of s.groups) for(const x of g.items){
        if(!/^[A-Za-z0-9_-]{1,12}$/.test(x.id||"")) return `「${x.n||"（未命名）"}」的代號要用英文或數字（例如 A4）`;
        if(ids.has(x.id)) return `代號「${x.id}」重複了`;
        if(!x.n) return `代號 ${x.id} 沒有項目名稱`;
        ids.add(x.id);
      }
    }
    return "";
  }
  const newId = (c, pre) => { const used = new Set(itemsOf(c).map(({x})=>x.id)); for(let n=1;n<100;n++){ const id = pre+n; if(!used.has(id)) return id; } return pre+Date.now()%1000; };

  document.addEventListener("input", e=>{
    const t = e.target;
    if(t.closest("#t48adm")){
      if(t.dataset.cfc && T.cfg){ setPath(T.cfg, t.dataset.cfc, t.checked); }
      else if(t.dataset.cf && T.cfg){ setPath(T.cfg, t.dataset.cf, t.dataset.num ? (t.value===""?"":+t.value) : t.value); }
      else if(t.dataset.t48a==="q"){ T.q = t.value; drawList(); }
    }
  });
  document.addEventListener("change", e=>{
    const t = e.target;
    if(t.closest("#t48adm") && t.dataset.t48a==="div"){ T.div = t.value; redraw(); }
  });
  document.addEventListener("toggle", e=>{ const b = e.target.dataset && e.target.dataset.t48box; if(b==="stat") T.statOpen = e.target.open; }, true);
  document.addEventListener("click", async e=>{
    const b = e.target.closest("#t48adm [data-t48a]"); if(!b || b.tagName==="SELECT" || b.tagName==="INPUT") return;
    const a = b.dataset.t48a, k = b.dataset.k;
    if(a==="f"){ T.filter = k; redraw(); }
    else if(a==="open"){ T.open[k] = !T.open[k]; drawList(); }
    else if(a==="reload"){ T.items = null; redraw(); }
    else if(a==="del"){ T.del = k; drawList(); }
    else if(a==="del-no"){ T.del = null; drawList(); }
    else if(a==="del-yes"){ try{ await api("admin/t48/delete", { pkey:k }); toast("已刪除"); T.del = null; await load(); }catch(ex){ toast(errMsg(ex)); } }
    else if(a==="xlsx") exportXlsx();
    else if(a==="pdf") exportPdf();
    else if(a==="cfg-edit"){ T.cfg = clone(cfg()); T.cfgErr = ""; redraw(); }
    else if(a==="cfg-cancel"){ T.cfg = null; redraw(); }
    else if(a==="cfg-def"){ if(confirm("要把畫面上的設定換回規格書的預設項目嗎？（按「儲存設定」後才會生效）")){ T.cfg = clone(DEF); redraw(); } }
    else if(a==="cfg-addi"){ const s = T.cfg.secs[+b.dataset.s], g = s.groups[+b.dataset.g]; g.items.push({ id:newId(T.cfg, g.id && g.id.length<=2 ? g.id : s.id.slice(0,2).toUpperCase()), n:"", h:0 }); redraw(); setTimeout(()=>{ const ins = document.querySelectorAll(`#t48adm [data-cf^="secs.${b.dataset.s}.groups.${b.dataset.g}.items."][data-cf$=".n"]`); ins[ins.length-1]?.focus(); },0); }
    else if(a==="cfg-deli"){ const g = T.cfg.secs[+b.dataset.s].groups[+b.dataset.g], x = g.items[+b.dataset.i]; if(!x.n || confirm(`刪除「${x.n}」？已勾選這項的同事，時數會不再計入。`)){ g.items.splice(+b.dataset.i,1); redraw(); } }
    else if(a==="cfg-addg"){ const s = T.cfg.secs[+b.dataset.s], used = new Set(s.groups.map(g=>g.id)); let id = "F"; for(const ch of "FGHIJKLMNOPRSTUVWXYZ") if(!used.has(ch)){ id = ch; break; } s.groups.push({ id, t:`${id}. 新分類`, mp:0, items:[] }); redraw(); }
    else if(a==="cfg-delg"){ const s = T.cfg.secs[+b.dataset.s], g = s.groups[+b.dataset.g]; if(confirm(`刪除分類「${g.t}」和裡面 ${g.items.length} 個項目？`)){ s.groups.splice(+b.dataset.g,1); redraw(); } }
    else if(a==="cfg-adds"){ const used = new Set(T.cfg.secs.map(s=>s.id)); let n = 1; while(used.has("s"+n)) n++; T.cfg.secs.push({ id:"s"+n, t:"新項目區塊", short:"", type:"check", note:"", groups:[{ id:"S"+n, t:"", mp:0, items:[] }] }); redraw(); }
    else if(a==="cfg-dels"){ const s = T.cfg.secs[+b.dataset.s]; if(confirm(`刪除整個「${s.t}」區塊？`)){ T.cfg.secs.splice(+b.dataset.s,1); redraw(); } }
    else if(a==="cfg-save"){
      const c = T.cfg; c.year = +c.year||2027; c.target = +c.target||48; c.half = +c.half||0; c.mpCap = +c.mpCap||0;
      for(const s of c.secs){ if(s.type==="count"){ s.per = +s.per||0; s.max = Math.round(+s.max||0); } else for(const g of s.groups){ g.mp = +g.mp||0; for(const x of g.items){ x.id = String(x.id||"").trim(); x.n = String(x.n||"").trim(); x.h = +x.h||0; } } }
      const er = cfgCheck(c); if(er){ T.cfgErr = er; redraw(); return; }
      T.cfgBusy = true; T.cfgErr = ""; redraw();
      try{ const j = await api("admin/t48/cfg", { cfg:c, what:`${c.secs.length} 區塊、${itemsOf(c).length} 個項目` }); S.t48cfg = j.cfg; T.cfg = null; toast("設定已儲存，同事的自評表已更新"); }
      catch(ex){ T.cfgErr = errMsg(ex); }
      T.cfgBusy = false; redraw(); redrawFc();
    }
  });

  /* ================= 後台：單位預測達成人數 ================= */
  const fcList = () => (T.fc && T.fc.list) || [];
  const fcCur = () => { const L = fcList(); return L.find(x=>x.id===T.fcCur) || L[0] || null; };
  function fcEnsure(){ if(!T.fc) return null; if(!fcList().length){ T.fc.list.push({ id:rid(), name:"2027 單位預測", division:"", head:0, people:{}, counts:{} }); } const c = fcCur(); T.fcCur = c.id; return c; }
  const rid = () => Math.random().toString(36).slice(2, 10);
  function fcCalc(cf, f){
    const rows = []; let total = 0;
    for(const s of cf.secs){
      const sub = { s, rows:[], h:0 };
      if(s.type==="count"){ const c = f.counts[s.id] || {}, avg = +c.avg||0, ppl = +c.people||0, h = avg * s.per * ppl; sub.rows.push({ count:true, id:s.id, name:s.t, avg, ppl, h }); sub.h = h; }
      else for(const g of s.groups) for(const x of g.items){ const ppl = +f.people[x.id]||0, h = ppl * x.h; sub.rows.push({ id:x.id, name:x.n, per:x.h, ppl, h, grp:g }); sub.h += h; }
      total += sub.h; rows.push(sub);
    }
    return { rows, total, max: cf.target ? Math.floor(total / cf.target) : 0, avg: f.head ? total / f.head : 0 };
  }
  window.t48Forecast = function(){
    if(T.items==null && !T.loading) setTimeout(load, 0);
    const cf = cfg();
    if(!T.fc) return `<section class="panel" id="t48fc"><h2>🎯 單位預測達成人數</h2><p class="who">載入中…</p></section>`;
    const f = fcEnsure(), r = fcCalc(cf, f), all = rowsAll(), divs = divsOf(all), real = f.division ? all.filter(x=>x.division===f.division) : all, sm = summary(real);
    const n = (k, v, ex) => `<input type="number" min="0" step="1" inputmode="numeric" class="fc-n" data-fc="${k}" value="${v||""}" placeholder="0"${ex||""}>`;
    return `<section class="panel" id="t48fc"><h2>🎯 單位預測達成人數</h2>
      <p class="who">每個項目填「預估會有幾個人參加」，自動算出總時數，以及最多能支撐幾人達到 ${cf.target} 小時。只有總管理員和訓育委員看得到。</p>
      <div class="fc-top">
        <label>預測方案<select data-fc="cur">${fcList().map(x=>`<option value="${esc(x.id)}"${x.id===f.id?" selected":""}>${esc(x.name)}</option>`).join("")}</select></label>
        <label>方案名稱<input type="text" maxlength="40" data-fc="name" value="${esc(f.name)}"></label>
        <label>單位（比對自評用）<select data-fc="division"><option value="">全部事業部</option>${[...new Set([...divs, f.division].filter(Boolean))].map(d=>`<option${f.division===d?" selected":""}>${esc(d)}</option>`).join("")}</select></label>
        <label>單位總人數${n("head", f.head)}</label>
        <button type="button" class="btn sm" data-fca="fill">從自評表帶入人數</button>
        <button type="button" class="btn sm" data-fca="add">＋ 新方案</button>
        ${fcList().length>1?`<button type="button" class="btn sm link" data-fca="del">刪除這個方案</button>`:""}
      </div>
      <div class="tbl"><table><thead><tr><th>代號</th><th>項目</th><th class="n">每人時數</th><th class="n">預估人數</th><th class="n">總時數</th></tr></thead><tbody>
        ${r.rows.map((sub,si)=>`<tr class="sec"><td colspan="5">${si+1}. ${esc(sub.s.t)}</td></tr>${sub.rows.map(x=>x.count
          ? `<tr><td class="t"></td><td>${esc(x.name)}<div class="who" style="font-size:12px">每${esc(sub.s.unit)} ${f1(sub.s.per)} 小時</div></td><td class="n">平均 <input type="number" min="0" max="${sub.s.max}" step="0.5" inputmode="decimal" class="fc-n" style="width:4.5em" data-fc="cavg.${esc(x.id)}" value="${x.avg||""}" placeholder="0"> ${esc(sub.s.unit)}</td><td class="n">${n("cppl."+x.id, x.ppl)}</td><td class="n" data-fch="${esc(x.id)}">${x.h?f1(x.h):"—"}</td></tr>`
          : `<tr><td class="t">${esc(x.id)}</td><td>${esc(x.name)}</td><td class="n">${f1(x.per)}h</td><td class="n">${n("ppl."+x.id, x.ppl)}</td><td class="n" data-fch="${esc(x.id)}">${x.h?f1(x.h):"—"}</td></tr>`).join("")}
          <tr class="sub"><td></td><td>小計</td><td></td><td></td><td class="n" data-fcs="${si}">${f1(sub.h)}</td></tr>`).join("")}
      </tbody></table></div>
      <div id="t48fcres">${fcResHTML(cf, f, r, sm)}</div>
      <div class="actions"><button type="button" class="btn primary" data-fca="save"${T.fcDirty&&!T.fcBusy?"":" disabled"}>💾 儲存</button><button type="button" class="btn" data-fca="xlsx">⬇ 匯出 Excel</button><button type="button" class="btn" data-fca="pdf">📄 PDF 報表</button><span class="who">${T.fcDirty?"尚未儲存":"已儲存"}</span></div>
    </section>`;
  };
  function fcResHTML(cf, f, r, sm){
    const good = f.head ? r.avg >= cf.target : null;
    return `<div class="fc-res">
        <div class="hl"><small>預估總時數</small><b>${f1(r.total)}</b> 小時</div>
        <div class="hl"><small>÷ ${cf.target}h ＝ 理論上最多可支撐</small><b>${r.max}</b> 人達標</div>
        <div class="${good==null?"":good?"good":"bad"}"><small>單位總人數 ${f.head||"（未填）"} 人 → 平均每人</small><b>${f.head?f1(r.avg):"—"}</b> 小時</div>
        <div><small>自評表實際（${esc(f.division||"全部事業部")}）</small><b>${sm.ok}</b> 人達標<span class="who">／已填 ${sm.n} 人${f.head?`，填寫率 ${Math.round(sm.n/f.head*100)}%`:""}</span></div>
      </div>
      <p class="hint">「理論上最多可支撐」是假設時數平均分給每個人；實際上時數常集中在少數人身上，請搭配「自評表實際達標人數」一起看。${f.head && r.max < f.head ? `目前預估還差 ${f1(f.head*cf.target - r.total)} 小時，才夠全單位 ${f.head} 人都達標。` : ""}</p>`;
  }
  const redrawFc = () => { const el = document.getElementById("t48fc"); if(el) el.outerHTML = t48Forecast(); };
  function fcUpdateNums(){
    const cf = cfg(), f = fcCur(); if(!f) return; const r = fcCalc(cf, f), all = rowsAll(), real = f.division ? all.filter(x=>x.division===f.division) : all;
    r.rows.forEach((sub,si)=>{ for(const x of sub.rows){ const el = document.querySelector(`#t48fc [data-fch="${CSS.escape(x.id)}"]`); if(el) el.textContent = x.h?f1(x.h):"—"; } const s = document.querySelector(`#t48fc [data-fcs="${si}"]`); if(s) s.textContent = f1(sub.h); });
    const res = document.getElementById("t48fcres"); if(res) res.innerHTML = fcResHTML(cf, f, r, summary(real));
    const sv = document.querySelector('#t48fc [data-fca="save"]'); if(sv){ sv.disabled = !T.fcDirty || T.fcBusy; sv.parentElement.querySelector(".who").textContent = T.fcDirty?"尚未儲存":"已儲存"; }
  }
  document.addEventListener("input", e=>{
    const t = e.target, k = t.dataset && t.dataset.fc; if(!k || !t.closest("#t48fc")) return;
    const f = fcCur(); if(!f) return;
    if(k==="name"){ f.name = t.value; T.fcDirty = true; const o = document.querySelector(`#t48fc [data-fc=cur] option[value="${CSS.escape(f.id)}"]`); if(o) o.textContent = t.value || "（未命名）"; fcUpdateNums(); return; }
    if(k==="cur" || k==="division") return;
    const v = Math.max(0, +t.value||0);
    if(k==="head") f.head = Math.round(v);
    else if(k.startsWith("ppl.")) f.people[k.slice(4)] = Math.round(v);
    else if(k.startsWith("cppl.")){ const id = k.slice(5); f.counts[id] = { ...(f.counts[id]||{}), people:Math.round(v) }; }
    else if(k.startsWith("cavg.")){ const id = k.slice(5); f.counts[id] = { ...(f.counts[id]||{}), avg:v }; }
    T.fcDirty = true; fcUpdateNums();
  });
  document.addEventListener("change", e=>{
    const t = e.target, k = t.dataset && t.dataset.fc; if(!k || !t.closest("#t48fc")) return;
    if(k==="cur"){ T.fcCur = t.value; redrawFc(); }
    else if(k==="division"){ const f = fcCur(); f.division = t.value; T.fcDirty = true; redrawFc(); }
  });
  document.addEventListener("click", async e=>{
    const b = e.target.closest("[data-t48=fc-toggle]");
    if(b){ S.fcOpen = !S.fcOpen; if(S.fcOpen && T.items==null) load(); render(true); if(S.fcOpen) setTimeout(()=>document.getElementById("t48fc")?.scrollIntoView({behavior:"smooth",block:"start"}),0); return; }
    const t = e.target.closest("#t48fc [data-fca]"); if(!t) return;
    const a = t.dataset.fca, cf = cfg(), f = fcCur();
    if(a==="add"){ const x = { id:rid(), name:`預測方案 ${fcList().length+1}`, division:"", head:0, people:{}, counts:{} }; T.fc.list.push(x); T.fcCur = x.id; T.fcDirty = true; redrawFc(); }
    else if(a==="del"){ if(!confirm(`刪除方案「${f.name}」？`)) return; T.fc.list = fcList().filter(x=>x!==f); T.fcCur = null; T.fcDirty = true; redrawFc(); }
    else if(a==="fill"){
      const all = rowsAll(), rows = f.division ? all.filter(x=>x.division===f.division) : all;
      if(!rows.length){ toast(`${f.division||"目前"}還沒有人填自評`); return; }
      if((Object.values(f.people).some(Boolean) || Object.values(f.counts).some(c=>c&&c.people)) && !confirm(`用自評表（${f.division||"全部事業部"}，${rows.length} 人）的勾選人數，取代目前填的預估人數？`)) return;
      f.people = {}; f.counts = {};
      for(const x of itemStats(rows)){ if(x.count){ if(x.n) f.counts[x.id] = { avg:+f1(x.avg), people:x.n }; } else if(x.n) f.people[x.id] = x.n; }
      if(!f.head) f.head = rows.length;
      T.fcDirty = true; redrawFc(); toast(`已帶入 ${rows.length} 人的自評資料，可再手動調整`);
    }
    else if(a==="save"){
      T.fcBusy = true; fcUpdateNums();
      try{ await api("admin/t48/forecast", { list: fcList() }); T.fcDirty = false; toast("預測已儲存"); }catch(ex){ toast(errMsg(ex)); }
      T.fcBusy = false; fcUpdateNums();
    }
    else if(a==="xlsx"){
      const r = fcCalc(cf, f), rows = [["區塊","代號","項目","每人時數","平均次數","預估人數","總時數"]];
      r.rows.forEach((sub,si)=>{ for(const x of sub.rows) rows.push(x.count ? [`${si+1}. ${sub.s.short||sub.s.t}`, "", x.name, `每${sub.s.unit} ${f1(sub.s.per)}h`, x.avg||"", x.ppl||"", +f1(x.h)] : [`${si+1}. ${sub.s.short||sub.s.t}`, x.id, x.name, +f1(x.per), "", x.ppl||"", +f1(x.h)]); rows.push([{v:"",s:2},{v:"",s:2},{v:`小計`,s:2},{v:"",s:2},{v:"",s:2},{v:"",s:2},{v:+f1(sub.h),s:2}]); });
      const all = rowsAll(), sm = summary(f.division ? all.filter(x=>x.division===f.division) : all);
      const blob = xlsx([
        { name:"預測明細", head:1, rows, widths:[22,7,34,12,10,10,10] },
        { name:"結果", rows:[[{v:`${f.name}`,s:2}],["單位", f.division||"全部事業部"],["單位總人數", f.head||""],["預估總時數", +f1(r.total)],[`÷ ${cf.target}h 理論上最多可支撐（人）`, r.max],["平均每人時數", f.head?+f1(r.avg):""],["自評表已填人數", sm.n],["自評表實際達標人數", sm.ok],["製表日期", today()]], widths:[30,16] },
      ]);
      saveBlob(blob, `${f.name.replace(/[\\/:*?"<>|]/g," ")}_${today()}.xlsx`);
    }
    else if(a==="pdf"){
      const r = fcCalc(cf, f), all = rowsAll(), sm = summary(f.division ? all.filter(x=>x.division===f.division) : all);
      const html = docHead(f.name || "單位預測達成人數", `${f.division||"全部事業部"}・單位總人數 ${f.head||"未填"} 人・年度目標 ${cf.target} 小時`)
        + `<div class="tiles"><div><small>預估總時數</small><b>${f1(r.total)}</b> h</div><div><small>÷${cf.target}h 理論最多可支撐</small><b>${r.max}</b> 人</div><div><small>平均每人</small><b class="${f.head?(r.avg>=cf.target?"ok":"low"):""}">${f.head?f1(r.avg):"—"}</b> h</div><div><small>自評實際達標</small><b>${sm.ok}</b> 人／已填 ${sm.n}</div></div>`
        + `<table><thead><tr><th>代號</th><th>項目</th><th>每人時數</th><th>預估人數</th><th>總時數</th></tr></thead><tbody>${r.rows.map((sub,si)=>`<tr class="sec"><td colspan="5">${si+1}. ${esc(sub.s.t)}</td></tr>${sub.rows.filter(x=>x.ppl).map(x=>x.count?`<tr><td></td><td class="l">${esc(x.name)}</td><td>每${esc(sub.s.unit)} ${f1(sub.s.per)}h × 平均 ${f1(x.avg)} ${esc(sub.s.unit)}</td><td>${x.ppl}</td><td class="r">${f1(x.h)}</td></tr>`:`<tr><td>${esc(x.id)}</td><td class="l">${esc(x.name)}</td><td>${f1(x.per)}</td><td>${x.ppl}</td><td class="r">${f1(x.h)}</td></tr>`).join("") || `<tr><td></td><td class="l" colspan="4" style="color:#888">（未預估）</td></tr>`}<tr class="tot"><td></td><td class="l">小計</td><td></td><td></td><td class="r">${f1(sub.h)}</td></tr>`).join("")}<tr class="tot"><td></td><td class="l">合計</td><td></td><td></td><td class="r">${f1(r.total)}</td></tr></tbody></table>`
        + `<p class="note">※ 理論上最多可支撐人數＝總時數 ÷ ${cf.target} 小時，假設時數平均分配；實際達標人數以自評表與系統紀錄為準。只列出有填預估人數的項目。</p>`;
      openReport("單位預測報表預覽", html, false, `${f.name.replace(/[\\/:*?"<>|]/g," ")}_${today()}`);
    }
  });
})();
