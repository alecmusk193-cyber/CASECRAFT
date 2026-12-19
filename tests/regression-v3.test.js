const { chromium } = require('playwright');
process.chdir(__dirname); require('fs').mkdirSync('output', { recursive: true });
const results = [];
const assert = (c, m) => { results.push([!!c, m]); console.log((c?'ok: ':'FAIL: ')+m); if(!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport:{width:1280,height:900} });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if(m.type()==='error' && !/fonts|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  // returning player: an untouched save created by the previous release's default state
  const LEGACY = JSON.stringify({lang:'en',view:'welcome',player:{name:'Khanh',level:2,xp:340,xpToNext:500},unlockedLevel:2,missionFilter:{path:'all',difficulty:'all'},stage1:{order:['cfo','sales','hr','ops','mktg'],reasoning:'',submitted:false,score:null},currentStage:1,completed:{}});
  await page.goto(url); await page.evaluate(L=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', L); }, LEGACY); await page.reload();
  const st = () => page.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')||'{}'));
  const closeOv = async () => { if(await page.isVisible('#ccOverlayClose')) await page.click('#ccOverlayClose'); };
  const shot = async (p, name) => { await p.waitForTimeout(500); await p.screenshot({path:'output/'+name+'.png', fullPage:true}); };

  // ---- existing flows
  assert(await page.isVisible('.welcome-screen'), 'welcome screen');
  await page.click('#langToggle'); assert((await page.textContent('.welcome-tagline')).includes('Tư duy'), 'VI toggle'); await page.click('#langToggle');
  await page.click('text=Explore Career Paths'); assert(await page.isVisible('.path-grid'), 'career paths');
  await page.click('text=Enter the World'); assert((await page.$$('.iso-tile')).length===5, 'world has 5 buildings');
  await page.click('[data-loc="lab"]'); assert(await page.isVisible('#ccBld'), 'building panel opens');
  assert((await page.textContent('#ccBld')).includes('Margin Recovery Plan'), 'lab panel lists locked advanced mission');
  await shot(page,'world_panel');
  await page.click('[data-bld-missions="lab"]'); assert((await page.$$('.mission-card')).length>=1, 'panel → Mission Explorer filtered');
  await page.click('[data-filter-path="all"]'); assert((await page.$$('.mission-card')).length===8, 'explorer shows 5 + 3 advanced');
  assert(await page.isDisabled('[data-mission-open="adv_board"]'), 'advanced mission locked');
  await page.click('[data-filter-diff="intro"]'); assert((await page.$$('.mission-card')).length===2, 'difficulty filter');
  await page.click('[data-filter-diff="all"]');
  await shot(page,'explorer');
  await page.click('.brandmark'); await page.click('text=Player Dashboard'); assert(await page.isVisible('.cc-comps'), 'profile renders');
  assert((await page.textContent('.cc-player')).includes('Graduate Trainee'), 'rank shown (level 2 = Graduate Trainee)');
  await shot(page,'profile_new');
  await page.click('[data-goto-briefing]'); assert((await page.textContent('.briefing-card')).includes('Meridian Group'), 'briefing says Meridian Group');
  await page.click('text=Start Mission');
  // stage 1
  await page.click('[data-open-msg="cfo"]'); assert(await page.isVisible('.inbox-item[data-id="cfo"] p.open'), 'email opens');
  await page.click('.inbox-item:nth-child(2) [data-move="up"]');
  let s = await st(); assert(s.stage1.order[0]==='sales', 'mobile up control reorders');
  await page.dragAndDrop('.inbox-item[data-id="ops"]', '.inbox-item[data-id="cfo"]');
  await page.fill('#reasoningBox', 'Client retention and the live operational gap first.');
  // live updates (fast-forward clock)
  await page.evaluate(()=>{ state.stage1.activeMs = 361000; }); await page.waitForTimeout(1600);
  assert((await page.$$('.cc-feed-msg')).length===2, 'live updates delivered');
  const xp0 = s.player.xp;
  await page.click('#submitDecision');
  assert(await page.isVisible('.cc-overlay'), 'completion overlay after Stage 1');
  await shot(page,'s1_overlay');
  await closeOv();
  s = await st(); assert(s.stage1.submitted && s.player.xp===xp0+40, 'Stage 1 +40 XP credited once');
  await page.click('#retryRanking'); await page.click('#submitDecision'); await closeOv();
  s = await st(); assert(s.player.xp===xp0+40, 'Stage 1 resubmit: no extra XP');
  assert(s.career.evidence.some(e=>e.k==='m1s1'), 'Stage 1 evidence recorded');
  await page.fill('[data-refl="m1s1"] [data-refl-k="good"]', 'Led with client risk.');
  s = await st(); assert(s.career.reflections.m1s1.good==='Led with client risk.', 'reflection saved');
  await page.click('#continueNext');
  // stage 2
  assert(await page.isVisible('.cc-mail'), 'Stage 2 kickoff email');
  await page.click('[data-expand]'); assert(await page.isVisible('.s2-chart.expanded'), 'chart expands');
  await page.click('#s2Begin');
  await page.click('.s2-switch');
  // per-field worked solution on two-field card 3: open only current margin
  await page.click('[data-s2-solve="margin_cur"]'); assert(await page.isVisible('.s2-confirm'), 'per-field confirm');
  assert((await page.textContent('.s2-confirm')).includes('Current quarter'), 'confirm names the field');
  await page.click('[data-s2-solve-yes="margin_cur"]');
  s = await st(); assert(s.stage2.practiceF.margin_cur && !s.stage2.practiceF.margin_prev, 'only margin_cur is practice');
  await page.reload();
  s = await st(); assert(s.stage2.practiceF.margin_cur===true, 'practice flag persists after refresh');
  assert(await page.isVisible('.s2-field.is-practice'), 'practice field marked in UI after refresh');
  await page.click('.s2-switch');
  const ans = {rev_growth:'12', op_change:'-46.7', margin_prev:'15', margin_cur:'7.14', cogs_prev:'60', cogs_cur:'64.3', opex_prev:'25', opex_cur:'28,6', complaints:'45.2', otd:'-12'};
  for(const [k,v] of Object.entries(ans)) await page.fill(`#s2f_${k}`, v);
  await page.click('#s2SubmitCalc');
  const calc = await page.evaluate(()=>s2CalcResults());
  assert(calc.fields.margin_prev.pts===1 && calc.fields.margin_cur.pts===0 && calc.total===9, 'card 3: prev keeps point, revealed field 0 (total 9)');
  await shot(page,'s2_calc_perfield');
  await page.click('[data-s2-go="interp"]');
  await page.click('[data-s2-opt="b1"][data-val="b"]'); await page.click('[data-s2-opt="b2"][data-val="b"]'); await page.click('[data-s2-opt="b2w"][data-val="b"]');
  for(const v of ['a','b','c']) await page.click(`[data-s2-opt="b3"][data-val="${v}"]`);
  for(const v of ['a','f']) await page.click(`[data-s2-opt="b4"][data-val="${v}"]`);
  for(const v of ['a','b','c']) await page.click(`[data-s2-opt="b5"][data-val="${v}"]`);
  const r1 = {s1:'fact',s2:'fact',s3:'claim',s4:'hyp',s5:'fact',s6:'claim'};
  for(const [k,v] of Object.entries(r1)) await page.click(`[data-s2-r1="${k}"][data-val="${v}"]`);
  await page.selectOption('#s2R2Pick','a');
  await page.fill('#s2R2Text','COGS rose from 60% to about 64.3% of revenue, which may mean supplier costs rose faster than selling prices. I would compare unit cost by supplier and product against our price changes.');
  await page.click('#s2SubmitInterp');
  const ir = await page.evaluate(()=>s2InterpResults());
  assert(ir.r2===1 && ir.r1correct===6, 'strong hypothesis write-up 1/1, classification 6/6');
  await page.click('[data-s2-go="insight"]');
  assert(await page.isVisible('.cc-ping'), 'CFO Teams ping');
  await page.click('#s2StartInsight'); await page.waitForTimeout(1200);
  await page.fill('#s2Insight','Growth is not turning into profit. Revenue rose 12%, but COGS and OPEX grew faster than revenue, so operating margin fell from 15% to about 7%. Management should find where margin is lost before pushing for more growth.');
  await page.reload(); assert((await page.inputValue('#s2Insight')).startsWith('Growth'), 'insight draft + timer survive refresh');
  const xpBefore = (await st()).player.xp;
  await page.click('#s2SubmitInsight');
  assert(await page.isVisible('.cc-overlay'), 'Stage 2 completion overlay');
  await shot(page,'s2_overlay');
  s = await st();
  const xi = s.stage2.xpInfo;
  console.log('stage2 xpInfo', JSON.stringify(xi));
  assert(xi.credited === s.player.xp - xpBefore || (xi.promoted && s.player.xp===0), 'credited XP equals actual XP change');
  assert(s.stage2.score.exec===2, 'strong insight 2/2');
  assert(s.career.achievements.evidence_first && s.career.achievements.executive_ready, 'achievements earned by performance');
  assert(!s.career.achievements.data_detective, 'Data Detective withheld (a worked solution was opened)');
  await closeOv();
  await page.click('[data-s2-go="summary"]');
  assert(await page.isVisible('.cc-keyfb'), 'summary: key mistake / action / next');
  assert(await page.isVisible('.cc-xp'), 'summary: XP breakdown');
  await shot(page,'s2_summary_new');
  // revisit: no XP change
  await page.reload(); const xpR = (await st()).player.xp;
  await page.click('[data-stage-go="1"]'); await page.click('.s2-card.done [data-stage-go="2"]');
  assert(await page.isVisible('.s2-summary'), 'completed Stage 2 reopens as review');
  s = await st(); assert(s.player.xp===xpR, 'no XP on revisit');
  assert(await page.isVisible('.stage-previews [data-stage-go="3"]') && s.currentStage>=3, 'Stage 2 completion unlocks a playable Stage 3');
  // VI throughout Stage 2
  await page.click('#langToggle'); await page.click('[data-s2-view="calc"]');
  const vi = await page.textContent('.s2-workspace');
  assert(vi.includes('Phần A') && vi.includes('Lời giải chi tiết'), 'VI Stage 2 calc');
  await page.click('[data-s2-view="data"]'); assert((await page.textContent('.cc-mail')).includes('Trưởng phòng Chiến lược'), 'VI kickoff email');
  await page.click('[data-s2-view="summary"]'); await shot(page,'s2_summary_vi');
  await page.click('#langToggle');

  // ---- XP cap accounting: 480 XP + 80 nominal => 20 credited
  const cap = await page.evaluate(()=>{
    state.player.level = 2; state.player.xp = 480; state.player.xpToNext = 500;
    const savedEv = state.career.evidence; state.career.evidence = [];   // block promotion so the cap shows
    const r = awardXP("test:cap", 40, 40);
    state.career.evidence = savedEv; state.career.xpLog = state.career.xpLog.filter(x=>x.src!=="test:cap");
    return r;
  });
  assert(cap.nominal===80 && cap.credited===20 && cap.capped===60 && !cap.promoted, 'XP cap: 480 + 80 nominal → +20 credited, 60 capped');
  const html = await page.evaluate(r=>xpBreakdownHTML(r), cap);
  assert(html.includes('+20') && html.includes('60 XP not credited'), 'breakdown shows credited and capped amounts');
  // promotion when gate met
  const promo = await page.evaluate(()=>{ state.player.level=2; state.player.xp=480; state.player.xpToNext=500; const r = awardXP("test:promo", 40, 0); state.career.xpLog = state.career.xpLog.filter(x=>x.src!=="test:promo"); return {r, lvl:state.player.level, xp:state.player.xp}; });
  console.log('promo', JSON.stringify(promo));
  assert(promo.r.credited===20 && promo.r.promoted && promo.lvl===3, 'promotion to Management Trainee once XP full and 3 competencies Developing');
  await page.evaluate(()=>{ saveState(); render(); });

  // ---- daily drill
  await page.click('.brandmark'); await page.click('text=Player Dashboard');
  const todays = await page.evaluate(()=>todaysDaily());
  await page.click(`.cc-task [data-open-drill="${todays}"]`);
  assert(await page.isVisible('.cc-dq'), 'daily drill opens');
  const nQ = await page.evaluate(()=>drillById(career().run.id).qs.length);
  for(let i=0;i<nQ;i++){
    await page.click(`[data-dq="${i}"][data-val="a"]`); await page.click(`[data-dq-lock="${i}"]`);
    await page.click('#dqNext');
  }
  assert(await page.isVisible('.cc-overlay'), 'drill completion overlay');
  await shot(page,'drill_overlay'); await closeOv();
  s = await st();
  const today = await page.evaluate(()=>localDate());
  const dlog = s.career.xpLog.find(x=>x.src==='daily:'+today);
  assert(dlog && dlog.credited>0, 'daily XP credited once: +'+(dlog&&dlog.credited));
  await shot(page,'drill_result');
  // replay daily: no XP
  const xpD = s.player.xp;
  await page.click('[data-nav="dashboard"]'); await page.click(`.cc-task [data-open-drill="${todays}"]`);
  assert((await page.textContent('.s2-mode-note')).includes('Practice run'), 'replay labelled practice');
  for(let i=0;i<nQ;i++){ await page.click(`[data-dq="${i}"][data-val="a"]`); await page.click(`[data-dq-lock="${i}"]`); await page.click('#dqNext'); }
  await closeOv(); s = await st(); assert(s.player.xp===xpD, 'daily replay gives no XP');
  assert(s.career.evidence.filter(e=>e.k===todays).length===(new Set(await page.evaluate(id=>drillById(id).qs.map(q=>q.comp), todays))).size, 'replay adds no new evidence');
  // weekly case with event
  await page.click('[data-nav="dashboard"]');
  const wk = await page.evaluate(()=>thisWeeksCase());
  await page.click(`.cc-task [data-open-drill="${wk}"]`);
  for(let i=0;i<4;i++){ await page.click(`[data-dq="${i}"][data-val="a"]`); await page.click(`[data-dq-lock="${i}"]`); if(i===1) await shot(page,'weekly_mid'); await page.click('#dqNext'); }
  assert((await page.$$('.cc-event')).length===(wk==='w1'?2:1), 'weekly case shows changing-condition events');
  await closeOv(); s = await st();
  assert(s.career.achievements.strategic_thinker, 'Strategic Thinker earned (weekly ≥80%)');
  // goal + consistency
  await page.click('[data-nav="dashboard"]');
  await page.click('[data-goal="sessions3"]'); s = await st();
  assert(s.career.goal.type==='sessions3', 'weekly goal set');
  const gp = await page.evaluate(()=>goalProgress(currentGoal()));
  assert(gp.have===3, 'goal progress counts distinct sessions ('+gp.have+'/3)');
  assert(s.career.achievements.on_target, 'On Target earned when goal complete');
  const cr = await page.evaluate(()=>consistencyRun());
  assert(cr.daysThisWeek===1, 'consistency: 1 practice day this week');
  const run = await page.evaluate(()=>{ const c=career(); const saved=c.days.slice(); const w=weekKey(); const mk=(wk,n)=>{ for(let i=0;i<n;i++){ const d=parseLocal(wk); d.setDate(d.getDate()+i); c.days.push(localDate(d)); } };
    let p1=prevWeek(w), p2=prevWeek(p1), p3=prevWeek(p2); mk(p1,3); mk(p3,3); const r=consistencyRun(); c.days=saved; return r; });
  assert(run.run===2 && run.restUsed, 'run survives one rest week ('+JSON.stringify(run)+')');
  await shot(page,'profile_after');
  // VI profile
  await page.click('#langToggle'); const vip = await page.textContent('main');
  assert(vip.includes('Hồ sơ Năng lực') && vip.includes('Thành tích') && !vip.includes('Weekly consistency'), 'VI profile');
  await shot(page,'profile_vi'); await page.click('#langToggle');
  assert(errors.length===0, 'no page errors (desktop): '+errors.join(' | '));

  // ---- mobile
  const m = await browser.newPage({ viewport:{width:375,height:780}, isMobile:true, hasTouch:true });
  m.on('pageerror', e => errors.push('mobile: '+e.message));
  await m.goto(url); await m.evaluate(L=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', L); }, LEGACY); await m.reload();
  await m.tap('text=Start Journey'); await m.tap('[data-loc="arena"]');
  let ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile world panel no overflow ('+ow+')');
  await shot(m,'m_world');
  await m.tap('[data-bld-stage="1"]');
  ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile Stage 1 no overflow ('+ow+')');
  await m.tap('.inbox-item:nth-child(3) [data-move="up"]'); await m.tap('#submitDecision'); await shot(m,'m_overlay'); await m.tap('#ccOverlayClose');
  await m.tap('#continueNext'); await m.tap('#s2Begin');
  ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile Stage 2 calc no overflow ('+ow+')');
  await m.evaluate(()=>nav('dashboard'));
  ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile profile no overflow ('+ow+')');
  await shot(m,'m_profile');
  await m.evaluate(()=>openDrill('d6')); await m.tap('[data-dq="0"][data-val="a"]'); await m.tap('[data-dq-lock="0"]'); await m.tap('#dqNext');
  ow = await m.evaluate(()=>document.documentElement.scrollWidth); assert(ow<=375, 'mobile drill no overflow ('+ow+')');
  await shot(m,'m_drill');

  // ---- old saves
  const l = await browser.newPage(); l.on('pageerror', e=>errors.push('legacy: '+e.message));
  await l.goto(url);
  // (a) pre-Stage-2 save
  await l.evaluate(()=>localStorage.setItem('casecraft_state_v1', JSON.stringify({lang:'vi',view:'mission',player:{name:'Khanh',level:2,xp:380,xpToNext:500},stage1:{order:["sales","ops","hr","cfo","mktg"],reasoning:"x",submitted:true,score:100},currentStage:1,completed:{}})));
  await l.reload();
  let ls = await l.evaluate(()=>({xp:state.player.xp, paid:state.stage1.xpAwarded, ev:career().evidence.length, ach:career().achievements.calm_pressure}));
  assert(ls.xp===380 && ls.paid && ls.ev===2 && ls.ach, 'pre-Stage-2 save: XP kept, no double pay, evidence + achievement backfilled');
  // (b) v1 save with Stage 2 complete and card-level practice
  await l.evaluate(()=>localStorage.setItem('casecraft_state_v1', JSON.stringify({lang:'en',view:'mission',stageView:2,player:{name:'Khanh',level:2,xp:451,xpToNext:500},
    stage1:{order:["sales","ops","hr","cfo","mktg"],submitted:true,score:83,xpAwarded:true},currentStage:3,
    stage2:{phase:'summary',view:'summary',completed:true,xpAwarded:true,xpGained:71,calcSubmitted:true,interpSubmitted:true,insightSubmitted:true,
      practice:{"3":true},answers:{rev_growth:'12',op_change:'46.7',margin_prev:'15',margin_cur:'7,1',cogs_prev:'60',cogs_cur:'72',opex_prev:'25',opex_cur:'28.57',complaints:'45.2',otd:'-12.77'},
      b:{b1:'b',b2:'c',b2w:'b',b3:['a','b','e'],b4:['d','c'],b5:['a','b','c']},r1:{s1:'fact',s2:'fact',s3:'claim',s4:'hyp',s5:'fact',s6:'hyp'},r2pick:'a',r2text:'x',insightText:'y',
      score:{num:7,interp:3.58,reason:2.67,exec:2,total:15.25},duration:300}})));
  await l.reload();
  ls = await l.evaluate(()=>({xp:state.player.xp, pf:state.stage2.practiceF, score:state.stage2.score.total, v:state.stage2.scoringVersion, log:career().xpLog.map(x=>x.src)}));
  console.log('legacy v1', JSON.stringify(ls));
  assert(ls.xp===451 && ls.score===15.25 && ls.v===1, 'v1 completed save: XP and stored score unchanged, scored-as-v1');
  assert(ls.pf.margin_prev && ls.pf.margin_cur && Object.keys(ls.pf).length===2, 'v1 card-level practice migrated to its two fields');
  assert(ls.log.includes('m1s1') && ls.log.includes('m1s2'), 'legacy XP recorded in ledger so it cannot be paid again');
  assert(await l.isVisible('.s2-summary'), 'v1 summary renders');
  await shot(l,'legacy_summary');
  assert(errors.length===0, 'no page errors overall: '+errors.join(' | '));
  require('fs').writeFileSync('output/qa_results.json', JSON.stringify(results));
  await browser.close();
})();
