// V4.0 — 3D Career World. Run: node tests/world3d.test.js
// The Three.js module is served from a local copy when one is installed (npm i three@0.160.0 in tests/ or set THREE_PATH),
// so the suite runs offline; otherwise the page loads it from the CDN as players do.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
process.chdir(__dirname); fs.mkdirSync('output', { recursive: true });
const results = [];
const assert = (c, m) => { results.push([!!c, m]); console.log((c?'ok: ':'FAIL: ')+m); if(!c) process.exitCode = 1; };

function localThree(){
  const cands = [process.env.THREE_PATH];
  try{ cands.push(require.resolve('three/build/three.module.min.js', { paths:[__dirname, process.cwd()] })); }catch(e){}
  return cands.find(p => p && fs.existsSync(p)) || null;
}
const THREE_FILE = localThree();
const THREE_RE = /three@0\.160\.0\/build\/three\.module\.min\.js/;

(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
  const errors = [];
  const mk = async (opts, cfg={}) => {
    const ctx = await browser.newContext(Object.assign({ viewport:{width:1280,height:900} }, opts||{}));
    const p = await ctx.newPage(); p.on('pageerror', e=>errors.push((cfg.tag||'')+e.message));
    if(cfg.blockCdn) await p.route(THREE_RE, r=>r.abort());
    else if(THREE_FILE) await p.route(THREE_RE, r=>r.fulfill({ status:200, contentType:'application/javascript', body:fs.readFileSync(THREE_FILE) }));
    if(cfg.noWebGL) await p.addInitScript(()=>{ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(k, ...a){ return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
    return p;
  };
  const shot = async (p, name, sel) => { await p.waitForTimeout(500); if(sel) await p.locator(sel).screenshot({path:'output/'+name+'.png'}); else await p.screenshot({path:'output/'+name+'.png'}); };
  const status = p => p.evaluate(()=>window.__cc3d.status);
  const settle = p => p.waitForFunction(()=>['ready','failed'].includes(window.__cc3d.status), null, { timeout:20000 });
  const newPlayerWorld = async (p, lang) => {
    await p.goto(url); await p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); }); await p.reload();
    await p.evaluate(l=>{ state.onboarded = true; state.lang = l||'en'; state.view = 'world'; saveState(); render(); }, lang);
    await settle(p);
  };
  const tapBuilding = async (p, id, touch) => {
    await p.evaluate(()=>window.__cc3d.api.freeze());
    await p.evaluate(()=>document.getElementById('w3dHost').scrollIntoView({block:'center'}));
    await p.waitForTimeout(150);
    const pos = await p.evaluate(i=>window.__cc3d.api.screenPos(i), id);
    if(touch) await p.touchscreen.tap(pos.x, pos.y); else await p.mouse.click(pos.x, pos.y);
  };

  // ---------- 1. desktop: the 3D campus loads and replaces the flat map
  let p = await mk();
  await newPlayerWorld(p);
  assert(await status(p)==='ready', '3D engine loads (status ready)'+(THREE_FILE?' [local three.js]':' [CDN]'));
  assert(await p.locator('#w3dHost canvas.w3d-canvas').count()===1, 'a WebGL canvas is mounted in the world view');
  const labels = await p.locator('.w3d-label').allTextContents();
  assert(labels.length===5 && ['Corporate HQ','Consulting Hub','Business Academy','Data Lab','Assessment Arena'].every(n=>labels.some(l=>l.includes(n))), 'all five buildings have 3D labels: '+labels.join(' | '));
  assert(await p.locator('.iso-stage.is-compact .iso-tile').count()===5, '2D tiles stay available as an accessible list below the 3D view');
  assert((await p.textContent('.w3d-label[data-w3d="lab"]')).includes('🔒'), 'locked Data Lab is marked locked in 3D for a new player');
  assert(await p.getAttribute('.w3d-seg[data-w3d-pref="3d"]','aria-pressed')==='true', '3D toggle is pressed by default');
  await p.waitForTimeout(600);
  const f0 = await p.evaluate(()=>window.__cc3d.api.frames);
  assert(f0 > 5, 'render loop is running ('+f0+' frames)');
  await shot(p, 'w3d_desktop', '#w3dHost');

  // ---------- 2. tap a building: avatar walks over, then the existing panel opens
  await tapBuilding(p, 'academy');
  assert(await p.evaluate(()=>window.__cc3d.api.walking), 'avatar starts walking to the tapped building');
  await p.waitForFunction(()=>state.worldPanel==='academy', null, { timeout:4000 });
  assert((await p.textContent('#ccBld')).includes('Business Academy'), 'tapping the 3D Academy opens its building panel');
  const saved = await p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')));
  assert(saved.worldPanel==='academy' && !Object.keys(saved).some(k=>/3d|camera|w3d/i.test(k)), 'only worldPanel is written to the save; no camera or 3D fields');
  assert(await p.locator('.w3d-label.is-active[data-w3d="academy"]').count()===1, 'selected building label is highlighted');
  const sameCanvas = await p.evaluate(()=>document.querySelector('#w3dHost canvas')===window.__cc3d.wrap.querySelector('canvas'));
  assert(sameCanvas, 'the same canvas is re-attached after the panel re-render (no WebGL context churn)');
  await shot(p, 'w3d_selected');

  // tap the same building again closes the panel (same toggle as the 2D tiles)
  await tapBuilding(p, 'academy');
  await p.waitForTimeout(200);
  assert(await p.evaluate(()=>state.worldPanel)===null && await p.locator('#ccBld').count()===0, 'tapping the open building again closes its panel');

  // labels are clickable too
  await p.evaluate(()=>document.getElementById('w3dHost').scrollIntoView({block:'center'}));
  await p.click('.w3d-label[data-w3d="hq"]');
  await p.waitForFunction(()=>state.worldPanel==='hq', null, { timeout:4000 });
  assert((await p.textContent('#ccBld')).includes('Corporate HQ'), 'clicking a 3D label opens that building');

  // second tap during the walk skips the animation
  await tapBuilding(p, 'arena'); await p.waitForTimeout(60); await tapBuilding(p, 'arena');
  await p.waitForTimeout(150);
  assert(await p.evaluate(()=>state.worldPanel)==='arena', 'tapping again during the walk skips straight to the panel');

  // locked building still opens the explanatory panel
  await p.click('.iso-tile[data-loc="lab"]');
  assert((await p.textContent('#ccBld')).includes('opens fully at Graduate Trainee'), 'list tile for locked Data Lab opens the explanatory panel in 3D mode');
  await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>!window.__cc3d.api.walking), 'avatar walks to a building opened from the list, then stops');

  // zoom buttons and mission entry still work
  await p.evaluate(()=>document.getElementById('w3dHost').scrollIntoView({block:'center'}));
  await p.click('.w3d-tool >> nth=0'); await p.click('.w3d-tool >> nth=2');
  assert(await p.getAttribute('.w3d-tool >> nth=0','aria-label')==='Zoom in', 'zoom tools have labels');
  await p.click('.iso-tile[data-loc="arena"]');
  assert(await p.locator('#ccBld [data-bld-stage], #ccBld [data-open-drill], #ccBld [data-bld-missions]').count() > 0, 'building panel actions are present in 3D mode');

  // ---------- 3. leaving the world pauses the loop (no work during stage timers)
  await p.evaluate(()=>nav('dashboard')); await p.waitForTimeout(300);
  const fa = await p.evaluate(()=>window.__cc3d.api.frames); await p.waitForTimeout(700);
  const fb = await p.evaluate(()=>window.__cc3d.api.frames);
  assert(fa===fb, 'render loop pauses outside the world view ('+fa+' → '+fb+')');
  await p.evaluate(()=>{ state.stageView=1; nav('mission'); }); await p.waitForTimeout(400);
  assert(await p.evaluate(()=>window.__cc3d.api.frames)===fb, 'no 3D frames are drawn during Stage 1');
  await p.evaluate(()=>nav('world')); await p.waitForTimeout(500);
  assert(await p.evaluate(()=>window.__cc3d.api.frames) > fb, 'loop resumes on returning to the world');

  // repeated World ↔ Dashboard navigation: one canvas, one loop, one set of labels
  for(let i=0;i<6;i++){ await p.evaluate(()=>nav('dashboard')); await p.evaluate(()=>nav('world')); }
  await p.waitForTimeout(400);
  const dup = await p.evaluate(()=>({ canvases:document.querySelectorAll('canvas').length, labels:document.querySelectorAll('.w3d-label').length, wraps:document.querySelectorAll('.w3d-wrap').length }));
  assert(dup.canvases===1 && dup.labels===5 && dup.wraps===1, 'repeated World → Dashboard → World keeps one canvas, one wrap, five labels: '+JSON.stringify(dup));
  const r1 = await p.evaluate(()=>window.__cc3d.api.frames); await p.waitForTimeout(1000); const r2 = await p.evaluate(()=>window.__cc3d.api.frames);
  assert(r2-r1 < 90, 'only one animation loop runs after repeated navigation ('+(r2-r1)+' frames/s)');
  await p.click('.iso-tile[data-loc="hq"]'); await p.waitForTimeout(100);
  const opens = await p.evaluate(()=>state.worldPanel);
  assert(opens==='hq', 'a single click still toggles once after repeated navigation (no duplicate listeners)');

  // ---------- v4.0.1: stale walks, rapid selection, listener duplication, keyboard
  await p.evaluate(()=>{ state.worldPanel = null; saveState(); render(); });
  await tapBuilding(p, 'arena');
  assert(await p.evaluate(()=>window.__cc3d.api.walkingTo)==='arena', 'walk to Assessment Arena in progress');
  await p.evaluate(()=>nav('dashboard')); await p.waitForTimeout(1600);
  await p.evaluate(()=>nav('world')); await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>state.worldPanel)===null && await p.evaluate(()=>window.__cc3d.api.walkingTo)===null, 'leaving the World mid-walk cancels it; returning does not open the Arena');
  await tapBuilding(p, 'consult');
  await p.click('[data-w3d-pref="2d"]'); await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>state.worldPanel)===null, 'switching to 2D mid-walk cancels the walk');
  await p.click('[data-w3d-pref="3d"]'); await settle(p); await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>state.worldPanel)===null, 'switching back to 3D does not resume the abandoned walk');
  await tapBuilding(p, 'hq'); await p.waitForTimeout(80); await tapBuilding(p, 'lab'); await p.waitForTimeout(80); await tapBuilding(p, 'academy');
  await p.waitForFunction(()=>state.worldPanel!==null, null, { timeout:4000 }); await p.waitForTimeout(1500);
  assert(await p.evaluate(()=>state.worldPanel)==='academy', 'rapid selection ends on the last building chosen only ('+await p.evaluate(()=>state.worldPanel)+')');
  await p.evaluate(()=>{ state.worldPanel = null; saveState(); render(); });
  // mixed 2D/3D: a list action during a 3D walk wins
  await p.click('.iso-tile[data-loc="hq"]'); await p.waitForTimeout(1600);
  await tapBuilding(p, 'consult');
  assert(await p.evaluate(()=>window.__cc3d.api.walkingTo)==='consult', 'walk to Consulting Hub in progress while HQ is open');
  await p.click('#ccBldClose'); await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>state.worldPanel)===null, 'closing the panel during a 3D walk cancels it (Consulting Hub does not open later)');
  await tapBuilding(p, 'lab'); await p.click('.iso-tile[data-loc="academy"]'); await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>state.worldPanel)==='academy', 'choosing from the list during a 3D walk wins over the walk');
  await p.evaluate(()=>{ state.worldPanel = null; saveState(); render(); });
  // first-load listener duplication: count renders caused by one click on the switch, on a page whose engine just loaded
  const q = await mk(null, { tag:'dup: ' });
  await newPlayerWorld(q);
  await q.evaluate(()=>{ window.__renders = 0; const r = render; render = function(){ window.__renders++; return r.apply(this, arguments); }; });
  await q.click('[data-w3d-pref="2d"]');
  assert(await q.evaluate(()=>window.__renders)===1, 'one click on the view switch after first load triggers exactly one render ('+await q.evaluate(()=>window.__renders)+')');
  await q.click('[data-w3d-pref="3d"]'); await settle(q);
  // keyboard through the accessible building list
  await q.focus('.iso-tile[data-loc="consult"]'); await q.keyboard.press('Enter');
  assert(await q.evaluate(()=>state.worldPanel)==='consult', 'keyboard: Enter on a building in the list opens it');
  await q.keyboard.press('Tab'); await q.keyboard.press('Enter');
  assert(await q.evaluate(()=>state.worldPanel)==='academy', 'keyboard: Tab moves to the next building and Enter opens it');
  // runtime WebGL context loss → 2D with retry, progress kept
  const before = await q.evaluate(()=>localStorage.getItem('casecraft_state_v1'));
  await q.evaluate(()=>{ document.querySelector('#w3dHost canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); });
  await q.waitForTimeout(300);
  assert(await status(q)==='failed' && await q.evaluate(()=>window.__cc3d.reason)==='lost', 'runtime context loss switches to the 2D map');
  assert(await q.locator('.w3d-fail .w3d-retry').count()===1 && await q.locator('canvas').count()===0, 'context-loss notice has a retry button and the canvas is gone');
  assert((await q.textContent('.w3d-fail')).includes('progress is safe') && await q.evaluate(()=>localStorage.getItem('casecraft_state_v1'))===before, 'progress is unchanged after context loss');
  await q.click('.w3d-fail .w3d-retry'); await settle(q);
  assert(await status(q)==='ready' && await q.locator('#w3dHost canvas').count()===1, 'retry rebuilds the 3D campus');
  await q.close();

  // ---------- 4. 2D toggle is remembered as a display preference only
  await p.click('[data-w3d-pref="2d"]');
  assert(await p.locator('#w3dHost').count()===0 && await p.locator('.iso-stage:not(.is-compact)').count()===1, '2D toggle shows the original map');
  assert(await p.evaluate(()=>localStorage.getItem('casecraft_view_v1'))==='2d', 'view preference stored under its own key');
  await p.reload(); await p.waitForTimeout(300);
  assert(await p.locator('#w3dHost').count()===0, '2D preference survives a reload');
  await p.click('[data-w3d-pref="3d"]'); await settle(p);
  assert(await p.locator('#w3dHost canvas').count()===1, 'switching back to 3D re-mounts the campus');

  // ---------- 5. Vietnamese
  await p.click('#langToggle').catch(()=>{});
  await p.evaluate(()=>{ state.lang='vi'; render(); });
  assert((await p.textContent('.w3d-bar')).includes('Khuôn viên 3D') && (await p.textContent('.w3d-hint')).includes('Kéo để xoay'), 'VI strings for the view switch and hint');
  assert((await p.textContent('.w3d-label[data-w3d="hq"]')).length>0 && await p.getAttribute('.w3d-tool >> nth=0','aria-label')==='Phóng to', 'VI labels and tool names update');
  await p.evaluate(()=>{ state.lang='en'; saveState(); render(); });
  await p.close();

  // ---------- 6. CDN blocked → automatic 2D fallback, nothing breaks
  p = await mk(null, { blockCdn:true, tag:'cdn: ' });
  await newPlayerWorld(p);
  assert(await status(p)==='failed' && await p.evaluate(()=>window.__cc3d.reason)==='cdn', 'blocked CDN is detected');
  assert((await p.textContent('.w3d-fail')).includes('2D map') && await p.locator('.iso-stage:not(.is-compact) .iso-tile').count()===5, 'fallback shows a notice and the full 2D map');
  await p.click('[data-loc="hq"]'); assert((await p.textContent('#ccBld')).includes('Corporate HQ'), '2D tiles work after the fallback');
  await shot(p, 'w3d_fallback_cdn');
  await p.close();

  // ---------- 6b. leaving the World while the engine is still loading (stale async mount)
  p = await mk(null, { tag:'stale: ' });
  if(THREE_FILE){ await p.unroute(THREE_RE); await p.route(THREE_RE, async r=>{ await new Promise(res=>setTimeout(res, 1500)); r.fulfill({ status:200, contentType:'application/javascript', body:fs.readFileSync(THREE_FILE) }); }); }
  await p.goto(url); await p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); }); await p.reload();
  await p.evaluate(()=>{ state.onboarded = true; state.view='world'; render(); });
  assert(await status(p)==='loading', 'engine is loading when the player leaves');
  await p.evaluate(()=>nav('dashboard'));
  await settle(p); await p.waitForTimeout(300);
  assert(await p.locator('canvas').count()===0 && await p.evaluate(()=>state.view)==='dashboard', 'a late-finishing load does not mount a canvas on the Dashboard');
  const fs1 = await p.evaluate(()=>window.__cc3d.api ? window.__cc3d.api.frames : 0); await p.waitForTimeout(500);
  assert(await p.evaluate(()=>window.__cc3d.api ? window.__cc3d.api.frames : 0)===fs1, 'no loop runs after a stale load');
  await p.evaluate(()=>nav('world')); await p.waitForTimeout(400);
  assert(await p.locator('#w3dHost canvas').count()===1, 'returning to the World mounts the loaded campus');
  await p.close();

  // ---------- 6c. both CDNs hang → one overall deadline, then 2D with retry
  p = await mk(null, { tag:'hang: ' });
  await p.unroute(THREE_RE).catch(()=>{});
  await p.route(/unpkg\.com|cdn\.jsdelivr\.net/, ()=>{ /* never answers */ });
  await p.goto(url); await p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); }); await p.reload();
  const t0 = Date.now();
  await p.evaluate(()=>{ state.onboarded = true; state.view='world'; render(); });
  await settle(p); const took = Date.now()-t0;
  assert(await status(p)==='failed' && took < 9500, 'two hanging CDNs fall back within the 8 s deadline ('+took+' ms)');
  assert(await p.locator('.w3d-fail .w3d-retry').count()===1, 'immediate fallback notice offers "Try 3D again"');
  await p.close();

  // ---------- 7. no WebGL → fallback
  p = await mk(null, { noWebGL:true, tag:'nogl: ' });
  await newPlayerWorld(p);
  assert(await status(p)==='failed' && await p.evaluate(()=>window.__cc3d.reason)==='webgl', 'missing WebGL is detected and the 2D map is used');
  await p.close();

  // ---------- 8. reduced motion defaults to 2D; can opt in
  p = await mk({ viewport:{width:1280,height:900}, reducedMotion:'reduce' });
  await p.goto(url); await p.evaluate(()=>{ localStorage.clear(); sessionStorage.clear(); }); await p.reload();
  await p.evaluate(()=>{ state.onboarded = true; state.view='world'; render(); }); await p.waitForTimeout(200);
  assert(await p.locator('#w3dHost').count()===0, 'prefers-reduced-motion starts on the 2D map');
  await p.click('[data-w3d-pref="3d"]'); await settle(p);
  assert(await status(p)==='ready', 'reduced-motion player can still opt into 3D');
  await tapBuilding(p, 'consult'); await p.waitForTimeout(150);
  assert(await p.evaluate(()=>state.worldPanel)==='consult', 'with reduced motion the panel opens without a walk animation');
  await p.close();

  // ---------- 9. mobile 375px with touch
  const m = await mk({ viewport:{width:375,height:780}, isMobile:true, hasTouch:true }, { tag:'mobile: ' });
  await newPlayerWorld(m, 'vi');
  assert(await status(m)==='ready', 'mobile: 3D loads');
  let ow = await m.evaluate(()=>document.documentElement.scrollWidth);
  assert(ow<=375, 'mobile: 3D world fits 375px ('+ow+')');
  const hb = await m.evaluate(()=>document.getElementById('w3dHost').getBoundingClientRect().height);
  assert(hb>=300 && hb<=460, 'mobile: 3D stage height is sensible ('+hb+')');
  await tapBuilding(m, 'arena', true);
  await m.waitForFunction(()=>state.worldPanel==='arena', null, { timeout:4000 });
  assert((await m.textContent('#ccBld')).length>0, 'mobile: tapping a building opens its panel');
  await shot(m, 'w3d_mobile');
  await m.evaluate(()=>{ state.worldPanel = null; render(); });
  await m.evaluate(()=>window.__cc3d.api.freeze());
  // VI labels readable at 375px: inside the stage, and the You marker never covers one
  const lab = await m.evaluate(()=>{ const h = document.getElementById('w3dHost').getBoundingClientRect(); const ls = [...document.querySelectorAll('.w3d-label')].filter(l=>l.style.visibility!=='hidden').map(l=>l.getBoundingClientRect());
    const y = document.querySelector('.w3d-you'), yr = y.getBoundingClientRect(), yv = y.style.visibility!=='hidden';
    return { inside: ls.every(r=>r.left>=h.left-1 && r.right<=h.right+1), over: yv && ls.some(r=>yr.left<r.right && yr.right>r.left && yr.top<r.bottom && yr.bottom>r.top) }; });
  assert(lab.inside && !lab.over, 'mobile VI: labels stay inside the 3D stage and the "You" marker covers none '+JSON.stringify(lab));
  await m.evaluate(()=>document.getElementById('w3dHost').scrollIntoView());
  const topOk = await m.evaluate(()=>document.getElementById('w3dHost').getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1);
  assert(topOk, 'mobile: scrolling to the campus keeps it below the sticky header');
  await shot(m, 'w3d_mobile_vi');
  // touch gestures via CDP: pinch zooms the scene, a vertical swipe scrolls the page
  const cdp = await m.context().newCDPSession(m);
  await m.evaluate(()=>scrollTo(0,0)); await m.waitForTimeout(200);
  const box = await m.locator('#w3dHost canvas').boundingBox(); const cx = box.x + box.width/2, cy = box.y + box.height/2;
  const z0 = await m.evaluate(()=>window.__cc3d.api.radius);
  const tp = (d)=>[{x:cx-d,y:cy,id:1},{x:cx+d,y:cy,id:2}];
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:tp(20) });
  for(const d of [40,60,80,100]) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:tp(d) });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
  const z1 = await m.evaluate(()=>window.__cc3d.api.radius);
  assert(z1 < z0*0.6, 'mobile: two-finger pinch zooms the 3D camera ('+z0.toFixed(1)+' → '+z1.toFixed(1)+')');
  // Headless Chromium does not turn synthetic touch gestures into page scrolls, so check the contract that gives
  // vertical swipes to the browser: the canvas only claims horizontal drags and pinches.
  assert(await m.evaluate(()=>getComputedStyle(document.querySelector('#w3dHost canvas')).touchAction)==='pan-y', 'mobile: canvas uses touch-action pan-y, so a vertical swipe scrolls the page (verify on a real phone)');
  await m.close();

  // ---------- 10. a legacy save keeps its progress with the 3D world
  const LEGACY = JSON.stringify({ lang:'en', view:'world', player:{ name:'Khanh', level:2, xp:451, xpToNext:500 }, unlockedLevel:2,
    stage1:{ submitted:true, score:15.25 } });
  p = await mk(null, { tag:'legacy: ' });
  await p.goto(url); await p.evaluate(L=>{ localStorage.clear(); localStorage.setItem('casecraft_state_v1', L); }, LEGACY); await p.reload();
  await p.evaluate(()=>nav('world')); await settle(p);
  const ls = await p.evaluate(()=>JSON.parse(localStorage.getItem('casecraft_state_v1')));
  assert(ls.player.xp===451 && ls.player.name==='Khanh', 'legacy save keeps XP and name in the 3D world');
  assert(!(await p.textContent('.w3d-label[data-w3d="lab"]')).includes('🔒'), 'legacy Level 2 player sees Data Lab unlocked in 3D');
  await p.close();

  assert(errors.length===0, 'no page errors: '+errors.join(' | '));
  fs.writeFileSync('output/qa_results_world3d.json', JSON.stringify(results));
  console.log(`\n${results.filter(r=>r[0]).length}/${results.length} passed`);
  await browser.close();
})();
