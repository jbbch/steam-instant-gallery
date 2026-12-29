const toggle = document.querySelector('#hd');
const statusLine = document.querySelector('[role=status]');
browser.storage.local.get({hd:true}).then(({hd}) => {
  toggle.checked = hd;
  toggle.disabled = false;
});
toggle.onchange = async () => {
  try {
    await browser.storage.local.set({hd:toggle.checked});
    statusLine.textContent = 'Saved. Reload the Steam page to apply.';
  } catch {
    toggle.checked = !toggle.checked;
    statusLine.textContent = 'Could not save your preference.';
  }
};
