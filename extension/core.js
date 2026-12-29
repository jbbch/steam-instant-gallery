'use strict';

const Gallery = (() => {
  const STANDARD_WIDTH = 600;
  const TILE_WIDTH = 116;
  const GAP = 4;

  function asset(raw) {
    if (typeof raw !== 'string') return;
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' && /^(shared|store)(\.[a-z0-9-]+)?\.steamstatic\.com$/.test(u.hostname) &&
          !u.username && !u.password && !u.port &&
          /\/apps\/\d+\/.*\.(jpg|jpeg|webp|png|avif)$/i.test(u.pathname)) return u.href;
    } catch { /* Invalid metadata is ignored. */ }
  }

  function quality(prefs) {
    if (['auto', 'standard', 'high'].includes(prefs.quality)) return prefs.quality;
    if (typeof prefs.hd === 'boolean') return prefs.hd ? 'high' : 'standard';
    return 'auto';
  }

  function plan(raw, skipTrailers, mode, width, scale) {
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    const list = a => Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : [];
    const videos = list(data?.trailers);
    const shots = list(data?.screenshots);
    const featured = videos.filter(v => v.featured).slice(0, 2);
    const items = [...featured, ...shots, ...videos.filter(v => !featured.includes(v))];
    const index = skipTrailers && shots.length ? featured.length : 0;
    const current = items[index];
    if (!current || width <= 0) return;

    const high = mode === 'high' || (mode === 'auto' && width * scale > STANDARD_WIDTH);
    const primary = asset(current.poster) || (high && asset(current.full));
    const sources = [...new Set([primary, asset(current.standard), asset(current.thumbnail)].filter(Boolean))];
    if (!sources.length) return;
    const count = Math.ceil(width / (TILE_WIDTH + GAP));
    return {
      sources, index, video: videos.includes(current),
      tiles: items.slice(0, count).map(item => ({
        thumbnail: asset(item.thumbnail), video: videos.includes(item)
      }))
    };
  }
  return { asset, quality, plan, TILE_WIDTH, GAP };
})();
