const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = name => fs.readFileSync('extension/' + name + '.js', 'utf8');
const api = vm.runInNewContext(code('core') + '\nGallery', { URL });
const base = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/123/';
const shot = { full: base + 'full.jpg', standard: base + 'std.jpg', thumbnail: base + 'tiny.jpg' };
const trailer = { featured: true, poster: base + 'poster.jpg', thumbnail: base + 'movie.jpg' };
const plan = (data, skip = false, mode = 'auto', width = 808, scale = 1) =>
  api.plan(JSON.stringify(data), skip, mode, width, scale);
const tick = () => new Promise(resolve => setImmediate(resolve));

test('automatic resolution follows physical display width', () => {
  const size = (w, d) => plan({ screenshots:[shot] }, false, 'auto', w, d).sources[0];
  assert.equal(size(600, 1), shot.standard);
  assert.equal(size(601, 1), shot.full);
  assert.equal(size(400, 2), shot.full);
});

test('old preferences survive migration and explicit modes take precedence', () => {
  assert.equal(api.quality({}), 'auto');
  assert.equal(api.quality({ hd:false }), 'standard');
  assert.equal(api.quality({ hd:true }), 'high');
  assert.equal(api.quality({ hd:true, quality:'auto' }), 'auto');
  assert.equal(plan({screenshots:[shot]}, false, 'high', 320).sources[0], shot.full);
  assert.equal(plan({screenshots:[shot]}, false, 'standard').sources.includes(shot.full), false);
});

test('featured trailer order, autoplay and trailer-only pages', () => {
  const data = { trailers:[{...trailer, featured:false}, trailer, trailer, trailer], screenshots:[shot] };
  assert.equal(plan(data).sources[0], trailer.poster);
  assert.equal(plan(data, true).index, 2);
  assert.equal(plan(data, true).sources[0], shot.full);
  assert.equal(plan({trailers:[trailer]}, true).video, true);
});

test('only visible tiles including a partial tile', () => {
  const tiles = w => plan({screenshots:Array(40).fill(shot)}, false, 'auto', w).tiles.length;
  assert.equal(tiles(808), 7);
  assert.equal(tiles(600), 5);
  assert.equal(tiles(601), 6);
});

test('malformed data, missing galleries and non-Steam URLs', () => {
  assert.equal(api.plan('{', false, 'auto', 808, 1), undefined);
  for (const data of [null, {}, {screenshots:[null]}, {screenshots:[{}]}, {trailers:'bad'}])
    assert.equal(plan(data), undefined);
  for (const url of ['http://shared.steamstatic.com/apps/123/a.jpg', base + 'file.js',
    'https://shared.steamstatic.com.invalid/apps/123/a.jpg', 'data:image/png,abc'])
    assert.equal(api.asset(url), undefined);
  assert.equal(plan({screenshots:[{thumbnail:shot.thumbnail}]}).sources[0], shot.thumbnail);
});

test('options save and recover on storage failure', async () => {
  const choice = {}, status = {}, prefs = {hd:false};
  const local = {get:async () => prefs, set:async v => Object.assign(prefs,v)};
  vm.runInNewContext(code('options'), { Gallery:api, browser:{storage:{local}},
    document:{querySelector:s => s === '#quality' ? choice : status} });
  await tick();
  assert.equal(choice.value, 'standard');
  choice.value = 'high';
  await choice.onchange();
  assert.equal(prefs.quality, 'high');
  local.set = async () => { throw Error('unavailable'); };
  choice.value = 'auto';
  await choice.onchange();
  assert.equal(choice.value, 'high');
  assert.equal(choice.disabled, false);
});

test('the preview requests one primary image and falls back only on error', async () => {
  const imgs = [], frames = [];
  const box = () => ({style:{setProperty(){}}, appendChild(){}, setAttribute(){}, isConnected:true});
  const root = {...box(), clientWidth:808, dataset:{}, classList:{contains:()=>true}, querySelector:box};
  const gallery = {children:[], previousElementSibling:root,
    getAttribute:()=>JSON.stringify({screenshots:[shot]})};
  const document = { head:box(), cookie:'', addEventListener(){},
    querySelector:s=>s.startsWith('link') ? null : gallery,
    createElement(tag) { const el=box(); if (tag==='img') imgs.push(el); return el; } };
  vm.runInNewContext(code('gallery'), { Gallery:api, browser:{storage:{local:{get:async()=>({})}}},
    location:{pathname:'/app/123/'}, navigator:{}, document, devicePixelRatio:1,
    MutationObserver:class {observe(){} disconnect(){}}, setTimeout(){}, clearTimeout(){},
    requestAnimationFrame(fn){return frames.push(fn);}, cancelAnimationFrame(){} });
  await tick();
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.deepEqual(imgs.map(i=>i.src), [shot.full,shot.thumbnail]);
  imgs[0].onerror();
  assert.equal(imgs[0].src,shot.standard);
  imgs[0].onerror();
  assert.equal(imgs[0].src,shot.thumbnail);
});
