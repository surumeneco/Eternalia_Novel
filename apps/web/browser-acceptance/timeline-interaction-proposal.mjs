// Browser-only design trial. Not part of the application or its acceptance result.
// The Vue component can call these handlers after updating its option and on link focus.
export function showTimelineOption(input) {
  const option = document.getElementById(input.getAttribute('aria-activedescendant') || '');
  if (!option || document.activeElement !== input || !option.closest('[role="listbox"]')) return;
  option.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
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

// Wire only in the isolated prototype page, after hydration. Do not change the observed targets.
export function installTimelineTrial(showOption, showLink) {
  const input = document.getElementById('timeline-base-input');
  const region = input.closest('.timeline-scroll');
  const active = new MutationObserver(() => showOption(input));
  active.observe(input, { attributes: true, attributeFilter: ['aria-activedescendant', 'aria-expanded'] });
  region.addEventListener('focusin', event => {
    const link = event.target.closest('a');
    if (link && link.matches(':focus-visible')) requestAnimationFrame(() => showLink(link));
  });
}
