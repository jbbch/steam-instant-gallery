(() => {
  'use strict';
  const app = location.pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1];
  if (!app || navigator.connection?.saveData) return;

  function asset(raw) {
    if (typeof raw !== 'string') return;
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' && /^(shared|store)(\.[a-z0-9-]+)?\.steamstatic\.com$/.test(u.hostname) &&
          !u.username && !u.password && !u.port &&
          /\/apps\/\d+\/.*\.(jpg|jpeg|webp|png|avif)$/i.test(u.pathname)) return u.href;
    } catch {}
  }
  function hint(rel, href) {
    const link = document.createElement('link');
    link.rel = rel;
    if (rel === 'preload') {
      link.as = 'image';
      link.setAttribute('fetchpriority','high');
    }
    link.href = href;
    document.head.appendChild(link);
  }
  function box(parent, css) {
    const el = document.createElement('div');
    el.style.cssText = 'box-sizing:border-box;pointer-events:none;' + css;
    el.setAttribute('aria-hidden','true');
    parent.appendChild(el);
    return el;
  }
  function bg(url) { return 'url("' + url + '")'; }

  // Decorative CSS shapes only. Steam owns the interactive controls.
  function displayMarks(parent) {
    const row = box(parent,'position:absolute;bottom:6px;right:10px;display:flex;align-items:center;gap:14px;height:26px;color:#b8bcbf');
    box(row,'width:26px;height:15px;border:2px solid currentColor;border-radius:2px');
    const frame = box(row,'position:relative;width:26px;height:26px');
    for (const y of ['top','bottom']) {
      for (const x of ['left','right']) {
        box(frame, 'position:absolute;width:7px;height:7px;' + x + ':3px;' + y +
          ':3px;border-' + x + ':3px solid currentColor;border-' + y + ':3px solid currentColor');
      }
    }
  }

  function paint(root, data) {
    const main = root.querySelector('.gamehighlight_desktopskeleton_itemview');
    const strip = root.querySelector('.gamehighlight_desktopskeleton_stripitems');
    const bar = root.querySelector('.gamehighlight_desktopskeleton_stripscrollbar');
    if (!main || !strip || !bar || root.dataset.instantGallery) return;
    const videos = (Array.isArray(data?.trailers) ? data.trailers : []).filter(Boolean);
    const shots = (Array.isArray(data?.screenshots) ? data.screenshots : []).filter(Boolean);
    const featured = videos.filter(v => v.featured).slice(0,2);
    const items = [...featured, ...shots, ...videos.filter(v => !featured.includes(v))];
    if (!items.length) return;
    const skip = /(?:^|;\s*)bGameHighlightAutoplayDisabled=true(?:;|$)/.test(document.cookie);
    const index = skip && shots.length ? featured.length : 0;
    const current = items[index];
    const large = asset(current.poster) || (hd && asset(current.full));
    const medium = asset(current.standard);
    const tiny = asset(current.thumbnail);
    if (!large && !medium && !tiny) return;
    root.dataset.instantGallery = '1';
    if (large || medium) hint('preload',large || medium);
    Object.assign(main.style, {
      backgroundImage:[large,medium,tiny].filter(Boolean).map(bg).join(','),
      backgroundSize:'100% 100%', backgroundPosition:'center', backgroundRepeat:'no-repeat',
      backgroundColor:'#000'
    });

    if (!videos.includes(current)) displayMarks(main);

    // Keep Steam's own responsive height and margins. The extra 3px above
    // and below the strip leave room for the native selection outline.
    strip.style.cssText += ';position:relative;background:transparent';
    const row = box(strip,'position:absolute;inset:-3px 0;display:flex;gap:4px;padding:3px 0;overflow:hidden');
    for (const [i,item] of items.slice(0,Math.ceil(screen.width / 120)+3).entries()) {
      const tile = box(row,'position:relative;flex:0 0 116px;height:65px;background:#000 center/100% 100% no-repeat');
      const thumb = asset(item.thumbnail);
      if (thumb) {
        const image = document.createElement('img');
        image.alt = '';
        image.style.cssText = 'display:block;width:116px;height:65px';
        image.src = thumb;
        tile.appendChild(image);
      }
      if (videos.includes(item)) {
        const badge = box(tile,'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:32px;background:rgba(0,0,0,.7);color:#c6d4df;display:flex;align-items:center;justify-content:center');
        box(badge,'width:15px;height:18px;margin-left:2px;background:currentColor;clip-path:polygon(0 0,100% 50%,0 100%)');
      }
      if (i === index) box(tile,'position:absolute;inset:-3px 0;border:3px solid #d6d7d8');
    }

    bar.style.cssText += ';display:flex;background:transparent;overflow:hidden';
    function arrow(right) {
      const button = box(bar,'flex:0 0 38px;border-radius:3px;background:#233c51cc;display:flex;align-items:center;justify-content:center');
      button.style.color = '#d6d7d8';
      box(button,'width:8px;height:8px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(' +
        (right ? 45 : 225) + 'deg)');
    }
    const rtl = bar.matches(':dir(rtl)');
    arrow(rtl);
    const track = box(bar,'flex:1 1 0;background:#0003;border-radius:3px');
    box(track,'width:60px;box-sizing:content-box;height:18px;border-inline:1px solid black;border-radius:3px;background:#233c51cc');
    arrow(!rtl);
  }

  let warmed = false;
  let hd = true;
  let ready = false;
  browser.storage.local.get({hd:true}).then(prefs => {
    hd = prefs.hd;
  }).catch(() => {
    hd = false;
  }).finally(() => {
    ready = true;
    scan();
  });
  function scan() {
    if (!document.head) return;
    if (!warmed) {
      const cover = asset(document.querySelector('link[rel="image_src"]')?.href);
      if (cover) {
        warmed = true;
        hint('preconnect',new URL(cover).origin);
      }
    }
    if (!ready) return;
    const gallery = document.querySelector('.gamehighlight_desktopcarousel[data-props]');
    const root = gallery?.previousElementSibling;
    if (!root?.classList.contains('gamehighlight_desktopskeleton')) return;
    let data;
    try { data = JSON.parse(gallery.getAttribute('data-props')); } catch { return; }
    observer.disconnect();
    paint(root,data);
  }
  const observer = new MutationObserver(scan);
  observer.observe(document,{childList:true,subtree:true,attributeFilter:['data-props']});
  window.addEventListener('DOMContentLoaded',()=>observer.disconnect(),{once:true});
  scan();
  setTimeout(()=>observer.disconnect(),15000);
})();
