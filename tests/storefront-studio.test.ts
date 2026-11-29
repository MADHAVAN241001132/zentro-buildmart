import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEFAULT_TEMPLATES,
  TEMPLATE_IDS,
  buildThemeCssVars,
  contrastRatio,
  defaultStoreAppearance,
  resolveThemeTokens,
  validateCustomColors,
} from '../lib/themes/templates';

const root = join(__dirname, '..');

test('all 8 approved templates are registered with Royal Heritage as default', () => {
  assert.equal(DEFAULT_TEMPLATES.length, 8);
  assert.equal(TEMPLATE_IDS.length, 8);
  const royal = DEFAULT_TEMPLATES.find((t) => t.id === 'royal_heritage');
  assert.ok(royal);
  assert.equal(royal.isDefault, true);
  assert.equal(royal.defaultPalette.primary, '#6A0D2A');
  assert.equal(royal.defaultPalette.background, '#FFF4E6');
  assert.equal(royal.defaultPalette.accent, '#C9A45C');
});

test('defaultStoreAppearance defaults to Royal Heritage and Guest Storefront Only', () => {
  const def = defaultStoreAppearance('00000000-0000-0000-0000-000000000001');
  assert.equal(def.templateId, 'royal_heritage');
  assert.equal(def.paletteId, 'royal_heritage');
  assert.equal(def.scope, 'guest_only');
  assert.equal(def.ownerCustomizationAllowed, true);
  assert.equal(def.status, 'default');
});

test('resolveThemeTokens and buildThemeCssVars produce scoped variables for every template', () => {
  for (const id of TEMPLATE_IDS) {
    const resolved = resolveThemeTokens({ templateId: id, paletteId: id });
    assert.equal(resolved.templateId, id);
    const vars = buildThemeCssVars(resolved);
    assert.ok(vars['--zb-primary-rgb']);
    assert.ok(vars['--zb-bg-rgb']);
    assert.ok(vars['--font-display']);
    assert.ok(vars['--font-ui']);
    assert.equal(vars.colorScheme, id === 'obsidian_prestige' ? 'dark' : 'light');
  }

  // Unknown template safely falls back to royal_heritage
  const fallback = resolveThemeTokens({ templateId: 'nonexistent_template' });
  assert.equal(fallback.templateId, 'royal_heritage');
});

test('validateCustomColors enforces valid hex and WCAG AA contrast', () => {
  const base = DEFAULT_TEMPLATES[0]!.defaultPalette;
  const ok = validateCustomColors({ primary: '#1E3A8A', text: '#111827', background: '#F8FAFC' }, base);
  assert.equal(ok.valid, true);

  const badHex = validateCustomColors({ primary: 'not-a-color' }, base);
  assert.equal(badHex.valid, false);

  const lowContrast = validateCustomColors({ text: '#FFF4E6', background: '#FFFAF4' }, base);
  assert.equal(lowContrast.valid, false);
  assert.ok(contrastRatio('#111827', '#F8FAFC') > 10);
});

test('migration 0067 enables RLS and backfills existing stores non-destructively', () => {
  const sql = readFileSync(join(root, 'supabase/migrations/0067_storefront_studio_themes.sql'), 'utf8');
  assert.match(sql, /alter table public\.storefront_templates enable row level security/i);
  assert.match(sql, /alter table public\.store_appearance_configs enable row level security/i);
  assert.match(sql, /alter table public\.store_appearance_history enable row level security/i);
  assert.match(sql, /insert into public\.store_appearance_configs/i);
});

test('storefront appearance service protects Royal Heritage and enforces owner customization lock', () => {
  const svc = readFileSync(join(root, 'lib/services/storefront-appearance.ts'), 'utf8');
  assert.match(svc, /Royal Heritage is the platform default and cannot be disabled/);
  assert.match(svc, /!options\?\.isAdmin && !current\.ownerCustomizationAllowed/);
});
