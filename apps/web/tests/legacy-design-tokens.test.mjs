import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const assets = new URL('../app/assets/', import.meta.url);
const [paletteScss, colorScss, currentCss] = await Promise.all([
  readFile(new URL('legacy/variables/_pallet.scss', assets), 'utf8'),
  readFile(new URL('legacy/variables/_color.scss', assets), 'utf8'),
  readFile(new URL('css/eternalia.css', assets), 'utf8'),
]);
const [fontScss, marginScss, radiusScss] = await Promise.all([
  readFile(new URL('legacy/variables/_font-size.scss', assets), 'utf8'),
  readFile(new URL('legacy/variables/_margin.scss', assets), 'utf8'),
  readFile(new URL('legacy/variables/_radius.scss', assets), 'utf8'),
]);

function parseLegacyPalette(source) {
  const entries = new Map();
  const groups = [];
  for (const line of source.split(/\r?\n/)) {
    const indent = (line.match(/^ */) ?? [''])[0].length;
    const group = line.match(/^\s*"([^"]+)":\s*\($/);
    const value = line.match(/^\s*"([^"]+)":\s*(#[0-9a-f]{6}),?$/i);
    if (!group && !value) continue;
    while (groups.length && groups.at(-1).indent >= indent) groups.pop();
    if (group) groups.push({ indent, name: group[1] });
    if (value) {
      const key = [...groups.map(item => item.name), value[1]].join('-');
      entries.set(key, value[2].toLowerCase());
    }
  }
  return entries;
}

function parseLegacyColorRoles(source) {
  const entries = new Map();
  let category = null;
  for (const line of source.split(/\r?\n/)) {
    const group = line.match(/^  "([^"]+)":\s*\($/);
    if (group) { category = group[1]; continue; }
    const role = line.match(/^    "([^"]+)":\s*map\.get\(\$eternalia-pallet,\s*(.*?)\),?$/);
    if (!role || !category) continue;
    const palettePath = [...role[2].matchAll(/"([^"]+)"/g)].map(match => match[1]).join('-');
    entries.set(category + '-' + role[1], palettePath);
  }
  return entries;
}

test('active palette values match their v0.3 legacy SCSS source paths', () => {
  const legacy = parseLegacyPalette(paletteScss);
  const active = [...currentCss.matchAll(/--palette-([\w-]+):\s*(#[0-9a-f]{6});/gi)];
  assert.equal(legacy.size, 369);
  assert.equal(active.length, legacy.size);
  assert.deepEqual(new Set(active.map(match => match[1])), new Set(legacy.keys()));
  for (const match of active) {
    assert.equal(legacy.get(match[1]), match[2].toLowerCase(),
      '--palette-' + match[1] + ' must match the imported v0.3 SCSS value');
  }
});

test('active semantic color aliases preserve the v0.3 category/role mapping', () => {
  const legacy = parseLegacyColorRoles(colorScss);
  const aliases = new Map([...currentCss.slice(0, currentCss.indexOf('}')).matchAll(/--color-([\w-]+):\s*var\(--palette-([\w-]+)\);/g)]
    .map(([, role, path]) => [role, path]));
  for (const [role, path] of legacy) {
    if (aliases.has(role)) assert.equal(aliases.get(role), path, role);
  }
  for (const role of ['concept-main','concept-sub','concept-accent','background-page','background-page-bottom',
    'background-header','background-footer','border-base']) assert.equal(aliases.get(role), legacy.get(role), role);
  const approved = {
    'background-bold': 'void-20',
    'background-base': 'void-30',
    'background-soft': 'void-40',
    'background-input': 'void-50',
    'text-base': 'void-180',
    'text-note': 'void-140',
    'text-link': 'flow-dark-180',
    'text-success': 'grass-light-100',
    'text-warning': 'wind-light-50',
    'text-error': 'flame-light-120',
    'text-link-visited': 'flow-dark-150',
    'text-link-hover': 'flow-light-100',
    'text-public': 'sky-light-100',
    'text-unpublished': 'void-160',
    'text-private': 'rock-light-110',
    'text-readable': 'sky-light-100',
    'text-restricted': 'rock-light-110',
    'text-selected-note': 'void-170',
    'action-primary-outline': 'sky-light-100',
    'action-secondary-text': 'void-light',
    'action-secondary-outline': 'void-170',
    'action-secondary-outline-hover': 'void-190',
    'action-secondary-outline-pressed': 'void-light',
    'action-danger-text': 'void-light',
    'action-danger': 'flame-light-120',
    'action-disabled-text': 'void-180',
    'action-disabled-outline': 'void-140',
    'action-bright-text': 'sky-dark-30',
    'action-bright-outline': 'sky-dark-30',
    'text-skip': 'void-light',
    'text-header': 'sky-dark-30',
    'text-nav-active': 'void-light',
    'text-menu': 'void-light',
    'focus-ring': 'flow-light-100',
    'focus-bright': 'flow-dark-40',
    'text-link-visited-soft': 'flow-light-50',
    'border-field': 'void-140'
  };
  for (const [role, path] of Object.entries(approved)) assert.equal(aliases.get(role), path, role);
  const palette = parseLegacyPalette(paletteScss);
  for (const path of aliases.values()) assert.ok(palette.has(path), path);
});

test('screen styles consume role names, including shadows and focus states', async () => {
  const app = new URL('../app/', import.meta.url);
  const files = (await readdir(app, {recursive:true})).filter(file => file.endsWith('.vue'));
  const styles = await Promise.all(files.map(async file =>
    [...(await readFile(new URL(file, app), 'utf8')).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n')));
  for (const [i, css] of [...styles, currentCss.slice(currentCss.indexOf('}'))].entries()) {
    assert.doesNotMatch(css, /#[a-f0-9]{3,8}\b|(?:rgb|hsl)a?\(|--palette-/i, files[i] ?? 'theme');
  }
});

test('active font, radius and spacing tokens retain their v0.3 values', () => {
  const cssValue = name => {
    const match = currentCss.match(new RegExp('--' + name + ':\\s*([^;]+);'));
    assert.ok(match, 'missing CSS token --' + name);
    return match[1].trim();
  };
  for (const match of fontScss.matchAll(/"(xs|s|m|l|xl|xxl)":\s*(\d+px),/g)) {
    assert.equal(cssValue('font-size-' + match[1]), match[2], 'legacy font size ' + match[1]);
  }
  for (const match of radiusScss.matchAll(/"(panel|input|button)":\s*(\d+px),/g)) {
    assert.equal(cssValue('radius-' + match[1]), match[2], 'legacy radius ' + match[1]);
  }
  const legacyValue = (section, key) => {
    const group = marginScss.match(new RegExp('\\$eternalia-' + section + ':\\s*\\(([\\s\\S]*?)\\);'));
    assert.ok(group, 'missing legacy spacing section ' + section);
    const value = group[1].match(new RegExp('"' + key + '":\\s*([^,]+),'));
    assert.ok(value, 'missing legacy spacing key ' + key);
    return value[1].trim();
  };
  assert.equal(cssValue('space-panel-margin'), legacyValue('margin', 'content'));
  assert.equal(cssValue('space-panel-padding'), legacyValue('padding', 'content'));
  assert.equal(cssValue('space-menu-item-padding'), legacyValue('padding', 'menu-item'));
});
