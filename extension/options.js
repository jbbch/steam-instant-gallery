'use strict';
const choice = document.querySelector('#quality');
const statusLine = document.querySelector('[role=status]');
let saved;
browser.storage.local.get(['quality', 'hd']).then(prefs => {
  saved = choice.value = Gallery.quality(prefs);
  choice.disabled = false;
}).catch(() => {
  statusLine.textContent = 'Could not load preferences. Reopen this page to retry.';
});
choice.onchange = async () => {
  choice.disabled = true;
  try {
    await browser.storage.local.set({quality: choice.value});
    saved = choice.value;
    statusLine.textContent = 'Saved. Reload the Steam page to apply.';
  } catch {
    choice.value = saved;
    statusLine.textContent = 'Could not save your preference.';
  } finally {
    choice.disabled = false;
  }
};
