// Browser-only design trial. Not part of the application or its acceptance result.
// Attach after hydration. No product data, selected period or focus is assigned.
export function showTimelineOption(input) {
  const list = document.getElementById('timeline-base-options');
  if (!list) return;
  const option = document.getElementById(input.getAttribute('aria-activedescendant') || '');
  if (!option || document.activeElement !== input || !list.contains(option) ||
      input.getAttribute('aria-expanded') !== 'true') {
    if (list.matches(':popover-open')) list.hidePopover();
    return;
  }
  // A scroll container clips both axes. A manual popover keeps Vue's DOM and
  // combobox semantics, but draws the list above the table's clipping boundary.
  if (!list.matches(':popover-open')) {
    list.setAttribute('popover', 'manual');
    list.showPopover();
  }
  const box = input.getBoundingClientRect();
  const edge = 8;
  const above = box.top - edge;
  const below = innerHeight - box.bottom - edge;
  const upwards = below < 220 && above > below;
  const room = Math.max(0, upwards ? above : below);
  const width = Math.max(0, Math.min(innerWidth - edge * 2, Math.max(box.width, 220)));
  const left = Math.max(edge, Math.min(innerWidth - edge - width, box.left));
  Object.assign(list.style, {
    position: 'fixed', inset: 'auto', margin: '0', padding: '0',
    width: width + 'px', left: left + 'px', color: 'inherit',
    boxSizing: 'border-box', maxHeight: 'min(16rem, ' + room + 'px)',
    ...(upwards ? { bottom: (innerHeight - box.top) + 'px' } : { top: box.bottom + 'px' }),
  });
  const bounds = list.getBoundingClientRect();
  const active = option.getBoundingClientRect();
  const delta = active.top < bounds.top ? active.top - bounds.top :
    Math.max(0, active.bottom - bounds.bottom);
  if (delta) list.scrollBy({ top: delta, behavior: 'instant' });
}

export function showTimelineLink(link) {
  if (document.activeElement !== link) return;
  const region = link.closest('.timeline-scroll');
  const year = link.closest('tr')?.querySelector('th:first-child');
  if (!region || !year) return;
  link.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  const edge = Math.max(region.getBoundingClientRect().left, year.getBoundingClientRect().right);
  const offset = link.getBoundingClientRect().left - edge;
  if (offset < 0) region.scrollBy({ left: offset, behavior: 'instant' });
}

export function installTimelineTrial(showOption, showLink) {
  const input = document.getElementById('timeline-base-input');
  const region = input.closest('.timeline-scroll');
  const active = new MutationObserver(() => showOption(input));
  active.observe(input, { attributes: true, attributeFilter: ['aria-activedescendant', 'aria-expanded'] });
  const update = () => { if (document.activeElement === input) showOption(input); };
  window.addEventListener('resize', update);
  window.addEventListener('scroll', update, { capture: true, passive: true });
  region.addEventListener('focusin', event => {
    const link = event.target.closest('a');
    if (link && link.matches(':focus-visible')) requestAnimationFrame(() => showLink(link));
  });
}
