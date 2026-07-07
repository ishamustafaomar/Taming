// ============ main.js — bootstrap ============
window.T = window.T || {};

window.addEventListener('DOMContentLoaded', () => {
  T.ui.bindMenu();

  // audio contexts need a user gesture — prime on the first click anywhere
  const prime = () => { T.sfx.init(); window.removeEventListener('pointerdown', prime); };
  window.addEventListener('pointerdown', prime);

  // generic click feedback for menu buttons
  document.getElementById('menu').addEventListener('click', (e) => {
    if (e.target.closest('button')) T.sfx.play('click');
  });
});
