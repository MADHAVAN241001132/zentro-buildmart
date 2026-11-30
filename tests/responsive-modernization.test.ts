import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('Responsive & UI/UX Modernization Regression Tests', () => {
  it('provides reusable ResponsiveTable and FilterCard components', () => {
    const tableSrc = read('components/ui/responsive-table.tsx');
    assert.ok(tableSrc.includes('export function ResponsiveTable'));
    assert.ok(tableSrc.includes('md:hidden'));
    assert.ok(tableSrc.includes('hidden md:block'));

    const filterSrc = read('components/ui/filter-card.tsx');
    assert.ok(filterSrc.includes('export function FilterCard'));
    assert.ok(filterSrc.includes('export function FilterField'));
  });

  it('constrains native date inputs on mobile viewports in globals.css', () => {
    const css = read('app/globals.css');
    assert.ok(css.includes('input[type="date"]'));
    assert.ok(css.includes('max-width: 100%'));
    assert.ok(css.includes('min-width: 0'));
  });

  it('uses structured responsive filters and mobile cards on Admin Dashboard and QR pages', () => {
    const adminDash = read('app/admin/(portal)/page.tsx');
    assert.ok(adminDash.includes('grid-cols-1 gap-3 sm:grid-cols-2'));
    assert.ok(adminDash.includes('md:hidden'));
    assert.ok(adminDash.includes('hidden md:block'));

    const adminQr = read('app/admin/(portal)/qr/page.tsx');
    assert.ok(adminQr.includes('grid-cols-1 gap-3 sm:grid-cols-2'));
    assert.ok(adminQr.includes('md:hidden'));
    assert.ok(adminQr.includes('hidden overflow-x-auto rounded-card border border-line bg-card md:block'));
  });

  it('uses mobile cards on Owner Dashboard, Orders, POS, and Business Reports', () => {
    const ownerPages = [
      'app/owner/(portal)/page.tsx',
      'app/owner/(portal)/orders/page.tsx',
      'app/owner/(portal)/pos/page.tsx',
      'app/owner/(portal)/pos/[billId]/bill-editor.tsx',
      'app/owner/(portal)/pos/sales/page.tsx',
      'app/owner/(portal)/reports/page.tsx',
      'app/owner/(portal)/reports/report-views.tsx',
      'app/owner/(portal)/payments/page.tsx',
      'app/owner/(portal)/purchasing/page.tsx',
      'app/owner/(portal)/qr/analytics/page.tsx',
      'app/owner/(portal)/quotations/page.tsx',
      'app/owner/(portal)/refund-requests/page.tsx',
      'app/owner/(portal)/coupons/page.tsx',
      'app/owner/(portal)/customers/page.tsx',
      'app/owner/(portal)/suppliers/page.tsx',
      'app/store/[storeSlug]/compare/page.tsx',
    ];

    for (const file of ownerPages) {
      const src = read(file);
      assert.ok(src.includes('md:hidden'), `${file} should render mobile cards`);
      assert.match(src, /hidden\b.*\bmd:(block|table)/, `${file} should hide desktop table on mobile`);
    }
  });
});
