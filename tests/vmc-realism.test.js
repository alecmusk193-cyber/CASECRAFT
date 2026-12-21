// v3.3 — VMC realism pack: new drills (d7, d8, d9, w3), drill option order, Stage 2 pre-calc check,
// Stage 3 self-review, career paths card. Run: node vmc-realism.test.js
const { chromium } = require('playwright');
process.chdir(__dirname); require('fs').mkdirSync('output', { recursive: true });
const assert = (c, m) => { console.log((c?'ok: ':'FAIL: ')+m); if(!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  const errors = [];
  const mk = async (opts) => { const ctx = await browser.newContext(opts||{ viewport:{width:1280,height:900} }); const p = await ctx.newPage(); p.on('pageerror', e=>errors.push(e.message)); return p; };
  const shot = async (p, name) => { await p.waitForTimeout(300); await p.screenshot({path:'output/'+name+'.png', fullPage:true}); };
  const real = p => p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')||'null'));
  const SEED = {lang:'en',view:'world',onboarded:true,player:{name:'Alex',level:1,xp:120,xpToNext:300},unlockedLevel:1,
    stage1:{order:["sales","ops","hr","cfo","mktg"],reasoning:"x",submitted:true,score:100,xpAwarded:true,updates:["u1","u2"]},
    stage2:{phase:'summary',view:'summary',completed:true,xpAwarded:true,xpGained:70,score:{num:9,interp:4,reason:2,exec:1.6,total:16.6},calcSubmitted:true,interpSubmitted:true,insightSubmitted:true},
    currentStage:3,stageView:2,completed:{}};
  const NEW = ['d7','d8','d9','w3'];

  // ---------- 1. data + strings
  let p = await mk();
  await p.goto(url); await p.evaluate(S=>{ localStorage.clear(); sessionStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, SEED); await p.reload();
  const info = await p.evaluate(NEW=>{
    const missing = [];
    NEW.forEach(id=>{ const d = drillById(id); const keys = [d.titleKey,'drill_'+id+'_from','drill_'+id+'_role','drill_'+id+'_msg'];
      d.qs.forEach((q,i)=>{ const k='drill_'+id+'_q'+(i+1); keys.push(k, k+'_exp', ...q.opts.map(o=>k+'_'+o)); if(q.event) keys.push(q.event.from, q.event.text); });
      ['en','vi'].forEach(L=>keys.forEach(k=>{ if(!I18N[L][k]) missing.push(L+':'+k); })); });
    return { missing, daily:DAILY_IDS.slice(), weekly:WEEKLY_IDS.slice(),
      n:NEW.map(id=>drillById(id).qs.length), w3comps:drillById('w3').qs.map(q=>q.comp),
      binary:['d8','d9'].every(id=>drillById(id).qs.every(q=>Object.keys(q.credit).length===1 && q.credit.a===1)),
      bld:Object.values(BUILDINGS).flatMap(b=>b.items.filter(x=>x.t==='drill').map(x=>x.id)) };
  }, NEW);
  assert(info.missing.length===0, 'every new drill string exists in EN and VI: '+info.missing.slice(0,5).join(','));
  assert(['d7','d8','d9'].every(x=>info.daily.includes(x)) && info.weekly.includes('w3'), 'new drills join the daily/weekly rotation');
  assert(JSON.stringify(info.n)==='[4,3,3,4]', 'question counts d7=4, d8=3, d9=3, w3=4');
  assert(JSON.stringify(info.w3comps)==='["comp_strategy","comp_strategy","comp_strategy","comp_comm"]', 'w3: Q1-3 strategy, Q4 communication (no double counting)');
  assert(info.binary, 'True/False/Cannot Say and data-sufficiency drills use binary credit');
  assert(['d7','d8','d9'].every(x=>info.bld.includes(x)), 'new daily drills are reachable from a building');
  const leak = await p.evaluate(()=>['d7','d8','d9','w3'].some(id=>/46[.,]7|7[.,]14|112\b|94%/.test(I18N.en['drill_'+id+'_msg']+I18N.en['drill_w3_e2'])));
  assert(!leak, 'practice drills use their own dataset, not the Stage 2 assessment figures');

  // ---------- 2. option order
  const order = await p.evaluate(()=>{
    let first = 0, total = 0, stable = true, perm = true;
    DRILLS.forEach(d=>d.qs.forEach((q,i)=>{ const o = drillOrder(d.id, i, q.opts); total++; if(o[0]==='a') first++;
      if(JSON.stringify(o)!==JSON.stringify(drillOrder(d.id, i, q.opts))) stable = false;
      if(o.slice().sort().join()!==q.opts.slice().sort().join()) perm = false; }));
    return { first, total, stable, perm };
  });
  assert(order.perm && order.stable, 'shuffled order keeps all options and is stable across renders');
  assert(order.first < order.total/2, 'best answer is no longer always shown first ('+order.first+'/'+order.total+' first)');

  // ---------- 3. play every new drill with the best answers (EN), check the w3 event timing
  for(const id of NEW){
    await p.evaluate(id=>openDrill(id), id);
    const n = await p.evaluate(id=>drillById(id).qs.length, id);
    if(id==='w3') assert(!(await p.textContent('main')).includes('revenue actually rose'), 'w3 event hidden before Question 1 is committed');
    for(let i=0;i<n;i++){
      await p.click(`[data-dq="${i}"][data-val="a"]`); await p.click(`[data-dq-lock="${i}"]`);
      if(id==='w3' && i===0) assert(!(await p.textContent('main')).includes('revenue actually rose'), 'w3 event still hidden while Question 1 feedback shows');
      await p.click('#dqNext');
      if(id==='w3' && i===0) assert((await p.textContent('main')).includes('revenue actually rose'), 'w3 event appears once Question 1 is locked and the player moves on');
    }
    if(await p.isVisible('#ccOverlayClose')) await p.click('#ccOverlayClose');
    const att = await p.evaluate(id=>career().attempts[id].slice(-1)[0], id);
    assert(att && att.score===100 && att.pts===n, id+': best answers score 100% ('+(att&&att.pts)+'/'+n+')');
  }
  await shot(p,'vmc_drill_w3_en');
  // a wrong answer earns nothing on a binary question
  await p.evaluate(()=>openDrill('d8')); await p.click('[data-dq="0"][data-val="c"]'); await p.click('[data-dq-lock="0"]');
  assert((await p.evaluate(()=>career().run.answers[0]))==='c' && (await p.textContent('.s2-q-fb')).includes('0 /'), 'd8: "Cannot say" on a stated fact earns 0');
  const evid = await p.evaluate(()=>career().evidence.filter(e=>['d7','d8','d9','w3'].includes((e.k||'').split(':')[0])||/d7|d8|d9|w3/.test(e.k||'')).length);
  assert(evid>0, 'new drills record competency evidence');
  const s1 = await real(p);
  assert(s1.player.xp>=120 && s1.stage2.completed===true, 'existing progress kept after drills');

  // ---------- 4. Stage 2 pre-calc check (unscored, saved)
  await p.evaluate(()=>{ localStorage.setItem('casecraft_state_v1', JSON.stringify({lang:'en',onboarded:true,view:'mission',stageView:2,currentStage:2,player:{name:'A',level:1,xp:0,xpToNext:300},
    stage1:{order:["sales","ops","hr","cfo","mktg"],reasoning:"x",submitted:true,score:100,xpAwarded:true,updates:["u1","u2"]}, stage2:{phase:'calc',view:'calc'}})); });
  await p.reload();
  assert(await p.isVisible('#s2Sanity') && (await p.textContent('#s2Sanity')).includes('Comparison group'), 'Stage 2 shows the "Before you calculate" check');
  await p.check('[data-s2-san="unit"]'); await p.check('[data-s2-san="base"]');
  assert((await p.textContent('#s2SanN'))==='2/4', 'checklist counter updates live');
  await p.reload();
  assert(await p.isChecked('[data-s2-san="base"]') && (await real(p)).stage2.sanity.unit===true, 'Stage 2 checks survive a reload');
  const sc2 = await p.evaluate(()=>{ const a = s2CalcResults().total; state.stage2.sanity = {}; const b = s2CalcResults().total; return a===b; });
  assert(sc2, 'Stage 2 check has no effect on the score');
  await shot(p,'vmc_stage2_check');

  // ---------- 5. Stage 3 self-review (unscored, saved)
  await p.evaluate(S=>{ S.view='mission'; S.stageView=3; S.stage3={view:'recommend',phase:'recommend',alloc:{sup:true,del:true},strategy:'A',initial:{alloc:{sup:true,del:true},strategy:'A'},
    event:{delivered:true,confirmed:true,mode:'keep',reason:'keep the plan as is'}, rec:{impact:'Margin back toward 15%',risks:'Supplier pushback',actions:'Call suppliers',kpis:'Margin'}};
    localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, SEED);
  await p.reload();
  assert(await p.isVisible('#s3Coach') && (await p.textContent('#s3Coach')).includes('one-sentence conclusion'), 'Stage 3 shows the self-review checklist');
  const before = await p.evaluate(()=>s3Score().total);
  await p.check('[data-s3-self="ans"]'); await p.check('[data-s3-self="next"]');
  assert((await p.textContent('#s3SelfN'))==='2/4', 'self-review counter updates');
  assert((await p.evaluate(()=>s3Score().total))===before, 'self-review does not change the Stage 3 score');
  await p.reload(); assert(await p.isChecked('[data-s3-self="next"]'), 'self-review ticks survive a reload');
  await shot(p,'vmc_stage3_selfreview');

  // ---------- 6. legacy save migration
  const mig = await p.evaluate(()=>{ const a = normalizeStage2({answers:{rev_growth:"12"}, completed:false}); const b = normalizeStage3({strategy:'B'});
    return JSON.stringify(a.sanity)==='{}' && a.answers.rev_growth==="12" && JSON.stringify(b.selfcheck)==='{}' && b.strategy==='B'; });
  assert(mig, 'older saves without the new fields migrate cleanly');

  // ---------- 7. career paths card, VI + mobile
  const m = await mk({ viewport:{width:375,height:780}, isMobile:true, hasTouch:true });
  await m.goto(url); await m.evaluate(S=>{ S.lang='vi'; localStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, SEED); await m.reload();
  await m.evaluate(()=>nav('dashboard'));
  const ptxt = await m.textContent('.cc-paths');
  assert(ptxt.includes('Tư vấn quản trị') && ptxt.includes('Luân chuyển phòng ban') && ptxt.includes('mô phỏng'), 'VI career paths card with disclaimer');
  let ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile profile with paths card fits ('+ow+')');
  await shot(m,'vmc_paths_vi_375');
  for(const id of NEW){
    await m.evaluate(id=>openDrill(id), id);
    const txt = await m.textContent('main'); ow = await m.evaluate(()=>document.documentElement.scrollWidth);
    assert(ow<=375 && !/drill_(d7|d8|d9|w3)_/.test(txt), 'mobile VI '+id+' fits and shows no raw keys ('+ow+')');
  }
  await m.evaluate(()=>openDrill('d7')); await shot(m,'vmc_drill_d7_vi_375');
  await m.evaluate(()=>{ state.view='mission'; state.stageView=3; state.stage3.view='recommend'; render(); });
  ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile VI Stage 3 with self-review fits ('+ow+')');

  assert(errors.length===0, 'no page errors: '+errors.join(' | '));
  await browser.close();
})();
