const { chromium } = require('playwright');
process.chdir(__dirname); require('fs').mkdirSync('output', { recursive: true });
const fs = require('fs');
const results = [];
const assert = (c, m) => { results.push([!!c, m]); console.log((c?'ok: ':'FAIL: ')+m); if(!c) process.exitCode = 1; };
const STRONG = {
  A:{ alloc:{sup:true,del:true,ret:true}, strategy:'A',
    why:{ fit:'Operating margin fell from 15% to 7.14% while on-time delivery dropped from 94% to 82% and complaints rose from 420 to 610, so we stabilise cost and service before chasing growth.',
      tradeoff:'We accept slower revenue growth over the next two quarters because there is no marketing spend.',
      notprio:'Marketing campaign and process automation are not funded this half.',
      assume:'This works if COGS rose mainly from supplier prices and most delays are within our control.' },
    event:{ mode:'keep', reason:'Delivery optimisation is already funded, so Sales will call the client this week with a dated recovery plan and we will confirm how much volume is at risk.' },
    rec:{ impact:'We expect margin to stabilise within two quarters, but this is a forecast, not a fact.',
      risks:'Suppliers may push back on price; carrier capacity could limit delivery gains. We will validate with a COGS breakdown.',
      actions:'COGS breakdown by supplier\nDelivery root-cause review\nRecovery calls with top 10 accounts',
      kpis:'Operating margin, COGS % of revenue, on-time delivery, complaints' } },
  B:{ alloc:{ret:true,del:true,sup:true}, strategy:'B',
    why:{ fit:'Complaints rose from 420 to 610 and on-time delivery fell from 94% to 82%, so existing revenue is exposed even though revenue grew 12%.',
      tradeoff:'We accept a slower operational transformation and delay automation, so OPEX stays high for longer.',
      notprio:'Process automation and the marketing campaign are left unfunded for now.',
      assume:'It depends on complaints actually signalling churn risk among key accounts, which we will check.' },
    event:{ mode:'keep', reason:'We already fund delivery and retention, so the account team will meet the client on Friday with a recovery plan and weekly delivery reporting.' },
    rec:{ impact:'Retention should protect key-account revenue within a quarter; margin recovery may take longer and is not certain.',
      risks:'Retention credits could squeeze margin; supplier pushback could slow cost savings. We will monitor monthly.',
      actions:'Contact the top 20 affected accounts\nStart delivery routing review\nOpen supplier price talks',
      kpis:'Key-account retention, on-time delivery, complaints, operating margin' } },
  C:{ alloc:{del:true,mkt:true}, strategy:'C',
    why:{ fit:'Revenue still grew 12% but operating margin fell from 15% to 7.14% and on-time delivery fell from 94% to 82%, so we fix delivery while testing selective growth.',
      tradeoff:'We accept more execution complexity and leave cost savings for later, which delays margin recovery in the short term.',
      notprio:'Supplier renegotiation and automation are not funded in this round.',
      assume:'This only works if the extra sales earn a positive margin and the delivery fix holds up under higher volume.' },
    event:{ mode:'keep', reason:'Delivery optimisation is in the plan, so Sales will share our recovery milestones with the client and we will prioritise their routes first.' },
    rec:{ impact:'Delivery should recover over three to four months; the campaign may add revenue, but its margin is unproven.',
      risks:'Promotions could dilute margin and strain capacity; we will pilot the campaign in one channel first.',
      actions:'Start a COGS and supplier cost review\nPilot the campaign in one channel\nLaunch delivery routing redesign',
      kpis:'Operating margin, on-time delivery, campaign conversion and margin, complaints' } },
  VI:{ alloc:{sup:true,del:true,ret:true}, strategy:'A',
    why:{ fit:'Biên lợi nhuận hoạt động giảm từ 15% xuống 7,14% trong khi tỷ lệ giao hàng đúng hạn giảm từ 94% xuống 82% và khiếu nại tăng từ 420 lên 610, nên cần ổn định chi phí và dịch vụ trước.',
      tradeoff:'Chúng tôi chấp nhận tăng trưởng doanh thu chậm hơn trong hai quý tới vì không chi cho tiếp thị.',
      notprio:'Không cấp vốn cho chiến dịch tiếp thị và tự động hóa quy trình trong nửa năm này.',
      assume:'Kế hoạch hiệu quả nếu giá vốn tăng chủ yếu do giá nhà cung cấp và phần lớn chậm trễ nằm trong tầm kiểm soát.' },
    event:{ mode:'keep', reason:'Tối ưu giao hàng đã được cấp vốn, nên bộ phận Kinh doanh sẽ gọi cho khách hàng trong tuần này với kế hoạch khắc phục có mốc thời gian.' },
    rec:{ impact:'Chúng tôi kỳ vọng biên lợi nhuận ổn định trong hai quý, nhưng đây là dự báo, chưa phải sự thật.',
      risks:'Nhà cung cấp có thể phản đối việc giảm giá; năng lực vận chuyển có thể hạn chế cải thiện giao hàng. Sẽ kiểm chứng bằng phân tích giá vốn.',
      actions:'Phân tích giá vốn theo nhà cung cấp\nRà soát nguyên nhân chậm giao hàng\nGọi khắc phục với 10 khách hàng lớn nhất',
      kpis:'Biên lợi nhuận hoạt động, giá vốn trên doanh thu, giao hàng đúng hạn, khiếu nại' } },
};
const clone = o => JSON.parse(JSON.stringify(o));
(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  const errors = [];
  const mk = async (opts) => { const ctx = await browser.newContext(opts||{ viewport:{width:1280,height:900} }); const p = await ctx.newPage(); p.on('pageerror', e=>errors.push(e.message)); return p; };
  const shot = async (p, name) => { await p.waitForTimeout(400); await p.screenshot({path:'output/'+name+'.png', fullPage:true}); };
  const real = p => p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')||'null'));
  const SEED = {lang:'en',view:'world',onboarded:true,player:{name:'Alex',level:1,xp:120,xpToNext:300},unlockedLevel:1,
    stage1:{order:["sales","ops","hr","cfo","mktg"],reasoning:"x",submitted:true,score:100,xpAwarded:true,updates:["u1","u2"]},
    stage2:{phase:'summary',view:'summary',completed:true,xpAwarded:true,xpGained:70,score:{num:9,interp:4,reason:2,exec:1.6,total:16.6},calcSubmitted:true,interpSubmitted:true,insightSubmitted:true},
    currentStage:3,stageView:2,completed:{}};
  // scoring helper: run s3Score() on a constructed Stage 3 state without touching storage
  const scoreOf = (p, sc) => p.evaluate(sc=>{
    const keep = state.stage3;
    const st = normalizeStage3({ alloc:sc.alloc, strategy:sc.strategy, why:sc.why, rec:sc.rec, initial:{ alloc:sc.alloc, strategy:sc.strategy },
      event:Object.assign({ delivered:true, confirmed:true }, sc.event) });
    state.stage3 = st; const r = s3Score(); state.stage3 = keep;
    return { total:r.total, parts:Object.fromEntries(Object.entries(r.parts).map(([k,v])=>[k,v.pts])) };
  }, sc);

  // ---------- 1. locking
  let p = await mk();
  await p.goto(url);
  await p.evaluate(()=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify({lang:'en',onboarded:true,view:'mission',stageView:3,player:{name:'A',level:1,xp:0,xpToNext:300},stage1:{order:["cfo","sales","hr","ops","mktg"],submitted:false},currentStage:1})); });
  await p.reload();
  assert(await p.evaluate(()=>state.stageView)!==3 && !(await p.$('.s3-workspace')), 'Stage 3 cannot be opened before Stage 2 is complete');
  await p.evaluate(()=>{ state.view='world'; render(); });
  assert(!(await p.textContent('.cc-next')).includes('Stage 3'), 'next step does not point to Stage 3 early');

  // ---------- 2. unlock + briefing
  await p.evaluate(S=>{ localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, SEED); await p.reload();
  assert((await p.textContent('.cc-next')).includes('Stage 3'), 'after Stage 2, next step is Stage 3');
  const xp0 = (await real(p)).player.xp;
  await p.click('.cc-next [data-bld-stage="3"]');
  assert(await p.isVisible('.s3-workspace') && (await p.textContent('.s2-workspace')).includes('Meridian Group'), 'Stage 3 opens with the CEO briefing (Meridian Group)');
  const brief = await p.textContent('.s2-workspace');
  assert(['+12%','46.7%','7.14%','420 → 610','94% → 82%','2 bn'].every(x=>brief.includes(x)), 'briefing figures match Stage 2 and the VND 2bn budget');
  assert(brief.includes('Facts') && brief.includes('Assumptions') && brief.includes('Forecast'), 'facts, assumptions and forecasts are separated');
  await shot(p,'s3_brief');

  // ---------- 3. allocation
  await p.click('[data-s3-go="allocate"]');
  for(const id of ['sup','del','ret','mkt','aut']){ await p.click(`[data-s3-fund="${id}"]`); assert((await p.evaluate(()=>state.stage3.alloc))[id]===true, 'initiative toggles on: '+id); await p.click(`[data-s3-fund="${id}"]`); }
  assert(Object.keys(await p.evaluate(()=>state.stage3.alloc)).length===0, 'all initiatives toggle off again');
  for(const id of ['sup','del','ret']) await p.click(`[data-s3-fund="${id}"]`);
  assert((await p.textContent('#s3Meter')).includes('1.9') && (await p.textContent('#s3Meter')).includes('0.1'), 'meter shows 1.9 allocated and 0.1 remaining');
  await p.click('[data-s3-fund="mkt"]');
  assert(await p.isVisible('.s3-meter.over') && (await p.textContent('#s3Meter')).includes('Over budget by 0.9'), 'over budget is shown immediately (2.9bn)');
  assert(await p.isDisabled('[data-s3-go="strategy"]'), 'cannot continue while over budget');
  assert(await p.evaluate(()=>{ state.stage3.strategy='A'; Object.assign(state.stage3.why,{fit:'a b c',tradeoff:'a b c',notprio:'a b c',assume:'a b c'}); s3SubmitDecision(); return state.stage3.initial; })===null, 'an over-budget decision cannot be submitted, even programmatically');
  await p.evaluate(()=>{ state.stage3.strategy=null; Object.assign(state.stage3.why,{fit:'',tradeoff:'',notprio:'',assume:''}); render(); });
  await p.click('[data-s3-fund="mkt"]');
  assert(!(await p.isVisible('.s3-meter.over')), 'removing an item clears the warning');
  await p.click('.s3-det summary'); assert(await p.isVisible('.s3-det dl'), 'initiative details expand (benefits, risks, assumption)');
  await shot(p,'s3_allocate');
  await p.reload();
  assert(JSON.stringify(await p.evaluate(()=>s3Picked(state.stage3.alloc)))==='["sup","del","ret"]' && await p.isVisible('.s3-inits'), 'refresh keeps allocation and view');
  await p.evaluate(()=>nav('world')); await p.click('.cc-next [data-bld-stage="3"]');
  assert(await p.isVisible('.s3-inits'), 'navigating away and back resumes where you were');

  // ---------- 4. strategy + event
  await p.click('[data-s3-go="strategy"]');
  await p.click('[data-s3-strat="A"]');
  const S = STRONG.A;
  await p.fill('#s3fit', S.why.fit); await p.fill('#s3tradeoff', S.why.tradeoff); await p.fill('#s3notprio', S.why.notprio); await p.fill('#s3assume', S.why.assume);
  await shot(p,'s3_strategy');
  await p.click('#s3SubmitDecision');
  assert(await p.isVisible('.cc-ping') && (await p.textContent('.s2-workspace')).includes('reduce order volume'), 'stakeholder event appears after the decision');
  let st = await real(p); assert(st.stage3.event.delivered && st.stage3.initial.strategy==='A', 'event delivery and initial decision are stored');
  await p.reload(); await p.evaluate(()=>nav('world')); await p.click('.cc-next [data-bld-stage="3"]');
  assert((await p.$$('.cc-ping')).length===1 && (await real(p)).stage3.event.at===st.stage3.event.at, 'refresh/navigation: event shown once, not re-generated');
  await p.click('[data-s3-view="allocate"]'); assert(await p.isDisabled('[data-s3-fund="sup"]'), 'submitted allocation is locked (only changeable via the event)');
  await p.click('[data-s3-view="event"]');
  await p.click('[data-s3-mode="adjust"]'); await p.click('[data-s3-efund="mkt"]');
  assert(await p.isVisible('.s3-adjust .s3-meter.over'), 'adjusting also enforces the budget');
  await p.click('[data-s3-efund="mkt"]');
  await p.click('[data-s3-mode="keep"]'); await p.fill('#s3reason', S.event.reason);
  await shot(p,'s3_event');
  await p.click('#s3ConfirmEvent');
  assert(await p.isVisible('.s3-cons') && (await p.textContent('.s3-cons')).includes('already funds delivery'), 'consequence of the response is explained');
  await p.reload(); assert(await p.isVisible('.s3-cons') && await p.isDisabled('[data-s3-mode="adjust"]'), 'confirmed response persists and is locked');

  // ---------- 5. recommendation + completion
  await p.click('[data-s3-go="recommend"]');
  assert((await p.textContent('.s3-memo')).includes('Stabilise operations first') && (await p.textContent('.s3-memo')).includes('1.9'), 'direction and allocation pre-filled');
  for(const k of ['impact','risks','actions','kpis']) await p.fill('#s3'+k, S.rec[k]);
  await shot(p,'s3_recommend');
  await p.click('#s3Submit');
  assert(await p.isVisible('.cc-overlay'), 'completion overlay');
  st = await real(p);
  const log = st.career.xpLog.filter(x=>x.src==='m1s3');
  assert(log.length===1 && st.player.xp===xp0+log[0].credited && st.stage3.xpInfo.credited===log[0].credited, 'XP credited once through the ledger (+'+log[0].credited+')');
  const ev = st.career.evidence.filter(e=>e.k==='m1s3');
  assert(ev.length===6 && ['comp_strategy','comp_decision','comp_acumen','comp_quant','comp_lead','comp_structure'].every(c=>ev.some(e=>e.c===c)), 'six competency evidence entries recorded');
  assert(st.stage3.score.total>=13, 'strong strategy A scores '+st.stage3.score.total+'/15');
  await p.click('#ccOverlayClose');
  assert(await p.isVisible('.s3-rubric') && (await p.$$('.s3-rubric .s2-criteria li')).length===17 && (await p.textContent('.s2-summary')).includes('not the only answer'), 'results: rubric with reasons, model recommendation framed as one option');
  await shot(p,'s3_summary');
  const xp1 = st.player.xp;
  await p.reload(); await p.click('[data-s3-view="recommend"]'); assert(await p.isDisabled('#s3impact'), 'completed Stage 3 is review-only');
  await p.evaluate(()=>{ s3Complete(); recordEvidence("m1s3"); awardXP("m1s3",40,40); saveState(); });
  await p.evaluate(()=>nav('world')); await p.click('[data-loc="arena"]'); await p.click('[data-bld-stage="3"]');
  st = await real(p);
  assert(st.player.xp===xp1 && st.career.evidence.filter(e=>e.k==='m1s3').length===6 && st.career.xpLog.filter(x=>x.src==='m1s3').length===1, 'reopening/resubmitting adds no XP or evidence');
  await p.evaluate(()=>nav('dashboard'));
  const prof = await p.textContent('main');
  assert(prof.includes('Stage 3 (') && prof.includes('Adaptive Leader'), 'profile shows Stage 3 activity and achievement');
  assert(await p.evaluate(()=>state.career.achievements.adaptive_leader)!=null, 'Adaptive Leader earned by performance');

  // ---------- 6. scoring battery
  const bat = {};
  for(const k of ['A','B','C','VI']){ bat[k] = await scoreOf(p, STRONG[k]); assert(bat[k].total>=13, `strong ${k} scores ${bat[k].total}/15 `+JSON.stringify(bat[k].parts)); }
  const cKeepNoDel = clone(STRONG.C); cKeepNoDel.alloc = {sup:true,mkt:true};
  cKeepNoDel.why.notprio = 'Delivery optimisation and automation are not funded in this round.';
  cKeepNoDel.event = { mode:'keep', reason:'We keep the plan but accept the risk: Sales will call the client today, size the volume at risk and send weekly delivery updates.' };
  bat.keepNoDel = await scoreOf(p, cKeepNoDel); assert(bat.keepNoDel.parts.adapt===2 && bat.keepNoDel.total>=12, 'keeping the original plan with sound reasoning scores fully on adaptability ('+bat.keepNoDel.total+')');
  const cAdjust = clone(cKeepNoDel); cAdjust.event = { mode:'adjust', alloc:{sup:true,del:true,ret:true}, strategy:'A', reason:'We drop the campaign and fund delivery: the client volume is at risk, so Sales will share a dated recovery plan and we accept slower growth.' };
  bat.adjust = await scoreOf(p, cAdjust); assert(bat.adjust.parts.adapt===2, 'adjusting with sound reasoning also scores fully ('+bat.adjust.total+')');
  const cChangeOnly = clone(cKeepNoDel); cChangeOnly.event = { mode:'adjust', alloc:{sup:true,del:true}, reason:'ok we change it now fine' };
  bat.changeOnly = await scoreOf(p, cChangeOnly); assert(bat.changeOnly.parts.adapt<=0.5, 'changing the plan without reasoning is not rewarded ('+bat.changeOnly.parts.adapt+')');
  const vague = { alloc:{aut:true}, strategy:'B', why:{fit:'It seems like the best option overall.',tradeoff:'Some things.',notprio:'Nothing really.',assume:'Things go well.'},
    event:{mode:'keep',reason:'We will keep it as it is.'}, rec:{impact:'Good results.',risks:'Some risks.',actions:'Do it',kpis:'Success'} };
  bat.vague = await scoreOf(p, vague); assert(bat.vague.total<=3, 'vague answer scores low ('+bat.vague.total+')');
  const causal = clone(STRONG.A); causal.why.fit = 'Late deliveries caused the profit decline: on-time delivery fell from 94% to 82% and margin fell from 15% to 7.14%.';
  bat.causal = await scoreOf(p, causal); assert(bat.causal.parts.align<=3.25 && bat.causal.total<bat.A.total, 'unsupported causal claim is penalised ('+bat.causal.total+')');
  const wrongFig = clone(STRONG.A); wrongFig.why.fit = 'Operating margin fell from 15% to 5% and on-time delivery dropped from 94% to 70%.';
  bat.wrongFig = await scoreOf(p, wrongFig); assert(bat.wrongFig.total<bat.A.total, 'misstated figures are penalised ('+bat.wrongFig.total+')');
  const over = clone(STRONG.A); over.alloc = {sup:true,del:true,ret:true,mkt:true};
  bat.over = await scoreOf(p, over); assert(bat.over.parts.alloc===0, 'a budget violation scores 0 for financial discipline');
  const longA = clone(STRONG.A); longA.rec.impact = (STRONG.A.rec.impact+' ').repeat(6);
  bat.long = await scoreOf(p, longA); assert(bat.long.parts.clarity<1 && bat.long.total<=bat.A.total, 'a longer answer is not rewarded over a concise one ('+bat.long.total+')');
  const mktNoCheck = clone(STRONG.C); mktNoCheck.why.assume = 'This works if the delivery fix holds up under higher volume.'; mktNoCheck.rec.risks = 'Execution could slip; we will monitor the routing project closely.';
  bat.mkt = await scoreOf(p, mktNoCheck); assert(bat.mkt.parts.alloc<bat.C.parts.alloc, 'growth spend without a margin check loses discipline points');
  fs.writeFileSync('output/battery_s3.json', JSON.stringify(bat, null, 1));

  // ---------- 7. Vietnamese
  await p.evaluate(()=>{ state.lang='vi'; state.stageView=3; state.stage3.view='brief'; nav('mission'); });
  let txt = '';
  for(const v of ['brief','allocate','strategy','event','recommend','summary']){ await p.click(`[data-s3-view="${v}"]`); txt += await p.textContent('.s2-workspace'); }
  assert(!/s3_[a-z]/.test(txt) && txt.includes('Phân bổ ngân sách') && txt.includes('Diễn biến mới'), 'VI: every Stage 3 view renders without missing strings');
  await shot(p,'s3_summary_vi');
  const pv = await mk();
  await pv.goto(url); await pv.evaluate(S=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify(Object.assign({},S,{lang:'vi'}))); }, SEED); await pv.reload();
  await pv.click('.cc-next [data-bld-stage="3"]'); await pv.click('[data-s3-go="allocate"]'); await pv.click('[data-s3-fund="aut"]'); await pv.click('[data-s3-fund="mkt"]');
  assert((await pv.textContent('#s3Meter')).includes('Vượt ngân sách'), 'VI over-budget warning');
  await shot(pv,'s3_allocate_vi');

  // ---------- 8. mobile 375
  const m = await mk({ viewport:{width:375,height:780}, isMobile:true, hasTouch:true });
  await m.goto(url); await m.evaluate(S=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', JSON.stringify(S)); }, SEED); await m.reload();
  const ow = async lbl => { const w = await m.evaluate(()=>document.documentElement.scrollWidth); assert(w<=375, 'mobile 375 no overflow: '+lbl+' ('+w+')'); };
  await m.tap('.cc-next [data-bld-stage="3"]'); await ow('briefing'); await shot(m,'m_s3_brief');
  await m.tap('[data-s3-go="allocate"]'); for(const id of ['sup','del','ret']) await m.tap(`[data-s3-fund="${id}"]`); await ow('allocation'); await shot(m,'m_s3_allocate');
  await m.tap('[data-s3-go="strategy"]'); await m.tap('[data-s3-strat="B"]');
  for(const [k,v] of Object.entries(STRONG.B.why)) await m.fill('#s3'+k, v);
  await ow('strategy'); await m.tap('#s3SubmitDecision'); await ow('event');
  await m.tap('[data-s3-mode="adjust"]'); await ow('event adjust'); await shot(m,'m_s3_event');
  await m.tap('[data-s3-mode="keep"]'); await m.fill('#s3reason', STRONG.B.event.reason); await m.tap('#s3ConfirmEvent');
  await m.tap('[data-s3-go="recommend"]'); for(const k of ['impact','risks','actions','kpis']) await m.fill('#s3'+k, STRONG.B.rec[k]);
  await ow('recommendation'); await m.tap('#s3Submit'); await m.tap('#ccOverlayClose'); await ow('results'); await shot(m,'m_s3_summary');
  assert((await m.evaluate(()=>state.stage3.score.total))>=13, 'mobile run of strategy B also scores strongly');

  assert(errors.length===0, 'no page errors: '+errors.join(' | '));
  fs.writeFileSync('output/qa_results_s3.json', JSON.stringify(results));
  await browser.close();
})();
