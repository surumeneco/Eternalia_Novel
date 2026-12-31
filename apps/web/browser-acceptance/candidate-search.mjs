import assert from 'node:assert/strict';

// Exercise the same keyboard and pointer contract for tags and related settings.
export async function openCandidates(field) {
  const input=field.getByRole('combobox');
  if (await input.getAttribute('aria-expanded')!=='true') await input.click();
  return field.getByRole('option');
}
export async function chooseCandidate(field,id) {
  await openCandidates(field);
  await field.locator('[role="option"][data-candidate-id="'+id+'"]').click();
  const input=field.getByRole('combobox');
  assert.equal(await input.inputValue(),'');
  assert.equal(await input.getAttribute('aria-expanded'),'true');
  assert.equal(await field.locator('[data-candidate-id="'+id+'"]').count(),0);
}
export async function candidateIds(field) {
  const rows=await openCandidates(field);
  const ids=await rows.evaluateAll(els=>els.map(el=>el.dataset.candidateId));
  await field.getByRole('combobox').press('Escape');
  return ids;
}
