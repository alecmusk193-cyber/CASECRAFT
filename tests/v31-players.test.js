const { chromium } = require('playwright');
process.chdir(__dirname); require('fs').mkdirSync('output', { recursive: true });
const results = [];
const assert = (c, m) => { results.push([!!c, m]); console.log((c?'ok: ':'FAIL: ')+m); if(!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  const errors = [];
  const mk = async (opts) => { const ctx = await browser.newContext(opts||{ viewport:{width:1280,height:900} }); const p = await ctx.newPage();
    p.on('pageerror', e=>errors.push(e.message)); return p; };
  const shot = async (p, name) => { await p.waitForTimeout(400); await p.screenshot({path:'output/'+name+'.png', fullPage:true}); };
  const real = p => p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')||'null'));

  // ---------- 1. brand-new player
  let p = await mk();
  await p.goto(url); await p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); }); await p.reload();
  assert(await p.isVisible('.welcome-screen'), 'new player lands on welcome');
  let s = await p.evaluate(()=>({ lvl:state.player.level, xp:state.player.xp, cap:state.player.xpToNext, name:state.player.name, ob:state.onboarded, ul:state.unlockedLevel }));
  assert(s.lvl===1 && s.xp===0 && s.cap===300 && s.name==='' && s.ob===false && s.ul===1, 'clean first-time state (Level 1, 0/300 XP, no name): '+JSON.stringify(s));
  await p.click('.welcome-actions .btn-primary');
  assert(await p.isVisible('.cc-onboard'), 'Start opens onboarding');
  await shot(p,'onboard_en');
  await p.fill('#obName','Linh'); await p.click('[data-ob-lang="vi"]');
  assert((await p.textContent('.cc-onboard')).includes('Chào mừng đến Meridian Group') && await p.inputValue('#obName')==='Linh', 'onboarding language switch keeps typed name');
  await shot(p,'onboard_vi');
  await p.click('[data-ob-lang="en"]');
  await p.click('#obWorld');
  s = await real(p); assert(s.onboarded===true && s.player.name==='Linh', 'onboarding saves name and onboarded flag');
  assert(await p.isVisible('.cc-next') && (await p.textContent('.cc-next')).includes('Start Mission 001'), 'world shows next-step card for new player');
  await p.click('[data-loc="lab"]'); assert((await p.textContent('#ccBld')).includes('opens fully at Graduate Trainee'), 'locked Data Lab opens an explanatory panel');
  await shot(p,'world_new');
  await p.click('text=Player Dashboard');
  const prof = await p.textContent('main');
  assert(!prof.includes('Demo baseline') && !prof.includes('Intro to Frameworks') && !prof.includes('Demo data'), 'new profile shows no demo values or demo activity');
  assert((await p.$$eval('.cc-comp-meta', els=>els.filter(e=>e.textContent.includes('Not assessed yet')).length))===7, 'all 7 competencies "Not assessed yet"');
  assert(prof.includes('Linh') && prof.includes('Business Intern'), 'profile shows name and Business Intern rank');
  await shot(p,'profile_new_player');
  await p.click('#ccNameEdit'); await p.fill('#ccNameInput','Linh N.'); await p.press('#ccNameInput','Enter');
  assert((await real(p)).player.name==='Linh N.', 'name can be edited from the profile');
  await p.evaluate(()=>nav('missions'));
  assert(!(await p.textContent('.mission-grid, main')).includes('Completed'), 'Explorer has no pre-completed demo mission for a new player');
  await p.evaluate(()=>{ state.view='welcome'; render(); });
  await p.click('.welcome-actions .btn-primary'); assert(await p.isVisible('.iso-stage'), 'onboarded player goes straight to the world');

  // ---------- 2. Stage 1 live updates (minute 3 and 6, once only)
  await p.click('[data-next-briefing]'); await p.click('text=Start Mission');
  assert((await p.textContent('#s1Feed')).includes('can change what matters most'), 'Stage 1 explains new information may change priorities');
  assert((await p.$$('.cc-feed-msg')).length===0, 'no update at the start');
  await p.evaluate(()=>{ state.stage1.startedAt = Date.now()-3600000; saveState(); }); await p.reload(); await p.waitForTimeout(1300);
  assert((await p.$$('.cc-feed-msg')).length===0, 'wall-clock time away does not trigger updates (active time only)');
  await p.evaluate(()=>{ state.stage1.activeMs = 178500; }); await p.waitForTimeout(2600);
  assert((await p.$$('.cc-feed-msg')).length===1 && await p.isVisible('.cc-toast'), 'first update arrives at ~3:00 working time with a notice');
  await shot(p,'s1_update');
  await p.reload(); await p.waitForTimeout(1300);
  assert((await p.$$('.cc-feed-msg')).length===1 && !(await p.isVisible('.cc-toast')) && !(await p.$('.cc-feed-msg.is-new')), 'refresh: update kept, not re-announced');
  const am = (await real(p)).stage1.activeMs; assert(am>=178000, 'working time persisted across refresh ('+am+')');
  await p.evaluate(()=>{ state.stage1.activeMs = 358500; }); await p.waitForTimeout(2600);
  assert((await p.$$('.cc-feed-msg')).length===2, 'second update arrives at ~6:00');
  await p.evaluate(()=>nav('world')); await p.evaluate(()=>{ state.stageView=1; nav('mission'); }); await p.waitForTimeout(1300);
  s = await real(p); assert((await p.$$('.cc-feed-msg')).length===2 && JSON.stringify(s.stage1.updates)==='["u1","u2"]', 'navigation away and back: no duplicates');
  // scoring unchanged: ideal order scores 100
  await p.evaluate(()=>{ state.stage1.order = ["sales","ops","hr","cfo","mktg"]; saveState(); render(); });
  await p.fill('#reasoningBox','Client and stores first, then people, then finance, then marketing.');
  await p.click('#submitDecision'); s = await real(p);
  assert(s.stage1.score===100 && s.player.xp===40, 'ideal ranking still scores 100; +40 XP');
  if(await p.isVisible('#ccOverlayClose')) await p.click('#ccOverlayClose');

  // ---------- 3. evidence quality
  let ev = s.career.evidence.filter(e=>e.k==='m1s1');
  assert(ev.length===2 && ev.every(e=>e.kind==='mission' && e.v===100), 'Stage 1 writes 2 real evidence entries');
  await p.click('#retryRanking'); await p.click('#submitDecision'); if(await p.isVisible('#ccOverlayClose')) await p.click('#ccOverlayClose');
  s = await real(p); assert(s.career.evidence.filter(e=>e.k==='m1s1').length===2 && s.player.xp===40, 'replay adds no evidence and no XP');
  assert(await p.evaluate(()=>typeof EVIDENCE_RULES==='object' && Object.keys(EVIDENCE_RULES).join()==='m1s1,m1s2,m1s3'), 'evidence rules are a data table (extensible)');
  const g = await p.evaluate(()=>gateStatus(1)); assert(g.dev.have===2, 'gates count only real evidence ('+g.dev.have+')');

  // ---------- 4. demo mode is separate
  await p.evaluate(()=>nav('dashboard'));
  const before = await p.evaluate(()=>{ const s = JSON.parse(localStorage.getItem('casecraft_state_v1')); delete s.view; return JSON.stringify(s); });
  await p.click('[data-demo-enter]');
  assert(await p.isVisible('.cc-demo-bar'), 'demo banner shown');
  s = await p.evaluate(()=>({n:state.player.name, l:state.player.level, xp:state.player.xp}));
  assert(s.n==='Alex' && s.l===2 && s.xp===340, 'demo profile = sample Level 2 player');
  await p.evaluate(()=>nav('dashboard'));
  assert((await p.textContent('main')).includes('Demo baseline'), 'demo baselines visible in demo mode');
  const dg = await p.evaluate(()=>{ const g = gateStatus(2); return [g.dev.have, g.prof.have]; });
  assert(dg[0]===0 && dg[1]===0, 'demo baselines never count toward promotion');
  await shot(p,'profile_demo');
  await p.evaluate(()=>{ openDrill('d1'); }); await p.click('[data-dq="0"][data-val="a"]'); await p.click('[data-dq-lock="0"]'); await p.click('#dqNext');
  await p.click('[data-dq="1"][data-val="a"]'); await p.click('[data-dq-lock="1"]'); await p.click('#dqNext');
  if(await p.isVisible('#ccOverlayClose')) await p.click('#ccOverlayClose');
  const demoStore = await p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_demo_v1')));
  assert(demoStore.career.attempts.d1 && await p.evaluate(()=>{ const s = JSON.parse(localStorage.getItem('casecraft_state_v1')); delete s.view; return JSON.stringify(s); })===before, 'activity in demo writes only to the demo store');
  await p.reload(); assert(await p.isVisible('.cc-demo-bar'), 'refresh keeps demo mode in this tab');
  const p2 = await p.context().newPage(); await p2.goto(url); assert(!(await p2.isVisible('.cc-demo-bar')) && await p2.evaluate(()=>state.player.name)==='Linh N.', 'a new session opens the real profile');
  await p.click('[data-demo-reset]'); assert(!(await p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_demo_v1')).career.attempts.d1)), 'reset demo clears demo activity');
  await p.click('[data-demo-exit]');
  s = await p.evaluate(()=>({n:state.player.name, xp:state.player.xp, demo:isDemo()}));
  assert(!s.demo && s.n==='Linh N.' && s.xp===40, 'exit demo restores the real player unchanged');

  // ---------- 5. returning players
  const seeds = {
    s1done: {lang:'en',view:'world',player:{name:'Khanh',level:2,xp:380,xpToNext:500},unlockedLevel:2,stage1:{order:["sales","ops","hr","cfo","mktg"],reasoning:"x",submitted:true,score:100,xpAwarded:true},currentStage:2,completed:{}},
    capped: {lang:'en',view:'world',player:{name:'Khanh',level:2,xp:500,xpToNext:500},unlockedLevel:2,stage1:{order:["cfo","sales","hr","ops","mktg"],reasoning:"",submitted:false,score:null},currentStage:1,completed:{}},
    corrupt: '{not json',
  };
  const r = await mk();
  await r.goto(url); await r.evaluate(S=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, seeds.s1done); await r.reload();
  assert(await r.isVisible('.iso-stage') && !(await r.isVisible('.cc-onboard')), 'returning player skips onboarding');
  assert((await r.textContent('.cc-next')).includes('Stage 2'), 'next step for Stage-1-complete player is Stage 2');
  assert((await r.evaluate(()=>state.stage1.updates)).length===2, 'submitted legacy Stage 1 keeps both updates in review');
  await r.evaluate(()=>{ state.view='welcome'; render(); }); assert((await r.textContent('.welcome-actions')).includes('Continue your journey'), 'welcome offers "Continue" to returning players');
  await r.evaluate(S=>{ localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, seeds.capped); await r.reload();
  await r.evaluate(()=>{ openDrill(todaysDaily()); });
  const dq = await r.evaluate(()=>drillById(todaysDaily()).qs.length);
  for(let i=0;i<dq;i++){ await r.click(`[data-dq="${i}"][data-val="a"]`); await r.click(`[data-dq-lock="${i}"]`); await r.click('#dqNext'); }
  const capTxt = await r.textContent('.cc-overlay'); s = await r.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')));
  assert(s.player.xp===500 && /\+0 XP/.test(capTxt) && /cap/i.test(capTxt), 'player at XP cap: +0 credited, cap explained');
  await r.click('#ccOverlayClose');
  await r.evaluate(()=>nav('dashboard')); assert((await r.textContent('.cc-promo')).includes('500/500'), 'capped player sees promotion requirements');
  await r.evaluate(()=>{ localStorage.setItem('casecraft_state_v1','{not json'); }); await r.reload();
  assert(await r.evaluate(()=>localStorage.getItem('casecraft_state_v1_unreadable_backup'))==='{not json', 'unreadable save is backed up, not lost');

  // ---------- 6. Vietnamese + mobile
  const m = await mk({ viewport:{width:375,height:780}, isMobile:true, hasTouch:true });
  await m.goto(url); await m.evaluate(()=>{ localStorage.clear(); }); await m.reload();
  await m.tap('#langToggle'); await m.tap('.welcome-actions .btn-primary');
  let ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375 && (await m.textContent('main')).includes('Nhiệm vụ đầu tiên'), 'mobile VI onboarding fits ('+ow+')');
  await shot(m,'m_onboard_vi');
  await m.tap('#obStart'); assert(await m.isVisible('.briefing-card'), 'Start first assignment opens the briefing');
  await m.evaluate(()=>nav('world')); ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile world with next-step card fits ('+ow+')');
  await shot(m,'m_world_new');
  await m.evaluate(()=>nav('dashboard')); assert((await m.textContent('main')).includes('Chưa được đánh giá'), 'VI profile: "Chưa được đánh giá"');
  await m.tap('[data-demo-enter]'); ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375 && await m.isVisible('.cc-demo-bar'), 'mobile demo bar fits ('+ow+')');
  await shot(m,'m_demo');
  await m.evaluate(()=>{ state.stageView=1; nav('mission'); }); ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile Stage 1 with live feed fits ('+ow+')');

  assert(errors.length===0, 'no page errors: '+errors.join(' | '));
  require('fs').writeFileSync('output/qa_results_v31.json', JSON.stringify(results));
  await browser.close();
})();
