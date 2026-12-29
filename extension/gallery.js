/* global Gallery */
(() => {
  'use strict';
  if (!/^\/app\/\d+(?:\/|$)/.test(location.pathname) || navigator.connection?.saveData) return;

  const SELECTOR = '.gamehighlight_desktopcarousel[data-props]';
  const TIMEOUT_MS = 15000;
  let mode, warmed = false, stopped = false, frame = 0, resize;
  const observer = new MutationObserver(schedule);
  const timeout = setTimeout(stop, TIMEOUT_MS);

  function stop() {
    stopped = true;
    observer.disconnect();
    resize?.disconnect();
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
  }

  function schedule() {
    if (!frame && !stopped) frame = requestAnimationFrame(scan);
  }

  function box(parent, name) {
    const el = document.createElement('div');
    el.className = 'sig-' + name;
    el.setAttribute('aria-hidden', 'true');
    parent.appendChild(el);
    return el;
  }

  // Reuse the strip thumbnail as an immediate backdrop. Request standard
  // resolution only if selected or if the high-resolution request fails.
  function preview(main, sources, tiny) {
    const layer = box(main, 'preview');
    if (tiny) layer.style.backgroundImage = 'url("' + tiny + '")';
    const img = document.createElement('img');
    img.alt = '';
    img.fetchPriority = 'high';
    img.onload = () => { layer.style.backgroundImage = 'none'; };
    img.onerror = () => {
      if (layer.isConnected && sources.length) img.src = sources.shift();
      else img.remove();
    };
    layer.appendChild(img);
    img.src = sources.shift();
  }

  function paint(root, layout) {
    const part = name => root.querySelector('.gamehighlight_desktopskeleton_' + name);
    const main = part('itemview'), strip = part('stripitems'), bar = part('stripscrollbar');
    if (!main || !strip || !bar || root.dataset.instantGallery) return;
    root.dataset.instantGallery = '1';
    root.style.setProperty('--sig-width', Gallery.TILE_WIDTH + 'px');
    root.style.setProperty('--sig-gap', Gallery.GAP + 'px');
    preview(main, layout.sources, layout.tiles[layout.index]?.thumbnail);
    if (!layout.video) {
      const tools = box(main, 'tools');
      box(tools, 'theater');
      const corners = box(tools, 'corners');
      for (let i = 0; i < 4; i++) box(corners, 'corner');
    }
    const row = box(strip, 'row');
    layout.tiles.forEach(({thumbnail, video}, i) => {
      const tile = box(row, 'tile');
      if (thumbnail) {
        const image = document.createElement('img');
        image.alt = '';
        image.onerror = () => image.remove();
        image.src = thumbnail;
        tile.appendChild(image);
      }
      if (video) box(tile, 'play');
      if (i === layout.index) box(tile, 'selected');
    });
    box(bar, 'arrow');
    box(box(bar, 'track'), 'thumb');
    box(bar, 'arrow');
  }

  function scan() {
    frame = 0;
    if (stopped || !document.head) return;
    if (!warmed) {
      const cover = Gallery.asset(document.querySelector('link[rel="image_src"]')?.href);
      if (cover) {
        warmed = true;
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = new URL(cover).origin;
        document.head.appendChild(link);
      }
    }
    if (!mode) return;
    const gallery = document.querySelector(SELECTOR);
    const root = gallery?.previousElementSibling;
    if (!root?.classList.contains('gamehighlight_desktopskeleton')) {
      if (document.readyState !== 'loading') stop();
      return;
    }
    const width = root.clientWidth;
    if (!width) {
      if (!resize) {
        resize = new ResizeObserver(schedule);
        resize.observe(root);
      }
      return;
    }
    let skip = false;
    try { skip = /(?:^|;\s*)bGameHighlightAutoplayDisabled=true(?:;|$)/.test(document.cookie); }
    catch { /* Cookies can be unavailable in restricted contexts. */ }
    const layout = Gallery.plan(gallery.getAttribute('data-props'), skip, mode, width, devicePixelRatio);
    if (!layout && document.readyState === 'loading') return;
    stop();
    if (layout && !gallery.children.length) paint(root, layout);
  }

  observer.observe(document, {subtree:true, childList:true, attributeFilter:['data-props']});
  document.addEventListener('DOMContentLoaded', schedule, {once:true});
  browser.storage.local.get(['quality', 'hd']).then(Gallery.quality, () => 'standard')
    .then(value => { mode = value; schedule(); });
  schedule();
})();
