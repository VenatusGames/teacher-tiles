const menu = document.getElementById('portal-destinations');
const trigger = document.querySelector('.workspace-switch');

function positionMenu() {
  const anchor = trigger.getBoundingClientRect();
  const left = Math.max(8, Math.min(anchor.left, document.documentElement.clientWidth - menu.offsetWidth - 8));
  menu.style.left = left + 'px';
  menu.style.top = Math.max(8, anchor.bottom + 6) + 'px';
  menu.style.maxHeight = Math.max(120, innerHeight - anchor.bottom - 16) + 'px';
}

menu.addEventListener('toggle', () => {
  if (menu.matches(':popover-open')) {
    positionMenu();
    menu.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
  }
});
menu.addEventListener('click', event => {
  if (event.target.closest('[data-portal-view]') && menu.matches(':popover-open')) {
    menu.hidePopover();
    trigger.focus({preventScroll:true});
  }
});
window.addEventListener('resize', () => {
  if (menu.matches(':popover-open')) positionMenu();
});
window.addEventListener('scroll', () => {
  if (menu.matches(':popover-open')) menu.hidePopover();
});
