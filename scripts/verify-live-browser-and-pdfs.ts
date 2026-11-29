import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { PDFDocument } from 'pdf-lib';

const BASE_URL = 'http://localhost:3000';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

interface HandoverStore {
  storeName: string;
  slug: string;
  templateId: string;
  guestUrl: string;
  ownerLoginUrl: string;
  ownerEmail: string;
  temporaryPassword: string;
}

async function main() {
  const handover = JSON.parse(readFileSync(join(process.cwd(), '.demo-stores-handover.local.json'), 'utf8')) as {
    stores: HandoverStore[];
  };

  const outDir = join(process.cwd(), 'verification-evidence');
  mkdirSync(join(outDir, 'guest-desktop'), { recursive: true });
  mkdirSync(join(outDir, 'guest-mobile'), { recursive: true });
  mkdirSync(join(outDir, 'owner-dashboards'), { recursive: true });
  mkdirSync(join(outDir, 'previews'), { recursive: true });
  mkdirSync(join(outDir, 'pdfs'), { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const results: Array<{ check: string; status: string; detail: string }> = [];

  try {
    const page = await browser.newPage();

    // 1. Verify all 8 Guest Storefronts (Desktop 1440px + Mobile 390px)
    for (const s of handover.stores) {
      await page.setViewport({ width: 1440, height: 900 });
      const res = await page.goto(`${BASE_URL}/store/${s.slug}`, { waitUntil: 'networkidle2', timeout: 30000 });
      const desktopStats = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        brokenImgs: Array.from(document.querySelectorAll('img')).filter((i) => !i.complete || i.naturalWidth === 0).length,
        hasFooter: document.body.innerText.includes('Powered by ZENTRO Networks'),
        template: document.querySelector('[data-template]')?.getAttribute('data-template'),
      }));
      await page.screenshot({ path: join(outDir, 'guest-desktop', `${s.slug}.png`), fullPage: false });

      await page.setViewport({ width: 390, height: 844 });
      await page.reload({ waitUntil: 'networkidle2', timeout: 30000 });
      const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      await page.screenshot({ path: join(outDir, 'guest-mobile', `${s.slug}.png`), fullPage: false });

      results.push({
        check: `Guest Storefront: ${s.slug}`,
        status: res?.status() === 200 && !desktopStats.overflow && !mobileOverflow && desktopStats.hasFooter ? 'PASS' : 'WARN',
        detail: `HTTP ${res?.status()}, tpl=${desktopStats.template}, brokenImgs=${desktopStats.brokenImgs}, overflow=${desktopStats.overflow}/${mobileOverflow}`,
      });
    }

    // 2. Verify Owner Login, Themed Dashboard, Storefront Preview Modal, and 10 PDF Exports
    const testStores = handover.stores.filter((s) => s.temporaryPassword && !s.temporaryPassword.startsWith('('));
    const primaryOwner = testStores.find((s) => s.slug === 'arctic-living') ?? testStores[0];

    if (primaryOwner) {
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(`${BASE_URL}/owner/login`, { waitUntil: 'networkidle2' });
      await page.type('input[name="email"], input[type="email"]', primaryOwner.ownerEmail);
      await page.type('input[name="password"], input[type="password"]', primaryOwner.temporaryPassword);
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
        page.click('button[type="submit"]'),
      ]);

      const dashUrl = page.url();
      await page.screenshot({ path: join(outDir, 'owner-dashboards', `${primaryOwner.slug}.png`) });
      results.push({
        check: `Owner Login & Dashboard (${primaryOwner.slug})`,
        status: dashUrl.includes('/owner') && !dashUrl.includes('/login') ? 'PASS' : 'FAIL',
        detail: `Landed at ${dashUrl}`,
      });

      // Open Storefront Studio & click Preview
      await page.goto(`${BASE_URL}/owner/settings#storefront-studio`, { waitUntil: 'networkidle2', timeout: 30000 });
      const clickedPreview = await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Live Preview'));
        if (btn) {
          btn.click();
          return true;
        }
        return false;
      });
      if (clickedPreview) {
        await page.waitForSelector('iframe[title*="Guest Storefront Preview"]', { timeout: 10000 });
        await new Promise((r) => setTimeout(r, 1500));
        await page.screenshot({ path: join(outDir, 'previews', 'owner-storefront-preview-desktop.png') });
        results.push({ check: 'Storefront Studio Preview Modal', status: 'PASS', detail: 'Rendered live iframe preview' });
      }

      // Download & verify all 10 PDF combinations via authenticated page.evaluate(fetch)
      const modules = ['catalogue', 'variants', 'inventory', 'prices', 'low-stock'] as const;
      for (const mod of modules) {
        for (const inc of ['1', '0'] as const) {
          const pdfUrl = `/owner/exports/pdf?module=${mod}&includeImages=${inc}&orientation=landscape&mode=download`;
          const base64 = await page.evaluate(async (url) => {
            const r = await fetch(url);
            if (!r.ok) return { ok: false, status: r.status, b64: '' };
            const buf = await r.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let bin = '';
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
            return { ok: true, status: r.status, b64: btoa(bin) };
          }, pdfUrl);

          if (base64.ok && base64.b64) {
            const raw = Buffer.from(base64.b64, 'base64');
            const doc = await PDFDocument.load(raw);
            const fname = `${primaryOwner.slug}_${mod}_${inc === '1' ? 'with_images' : 'no_images'}.pdf`;
            writeFileSync(join(outDir, 'pdfs', fname), raw);
            results.push({
              check: `PDF Export: ${mod} (images=${inc})`,
              status: doc.getPageCount() >= 1 ? 'PASS' : 'FAIL',
              detail: `${doc.getPageCount()} pages, ${raw.byteLength} bytes`,
            });
          } else {
            results.push({
              check: `PDF Export: ${mod} (images=${inc})`,
              status: 'FAIL',
              detail: `HTTP ${base64.status}`,
            });
          }
        }
      }
    }
  } finally {
    await browser.close();
  }

  console.table(results);
  writeFileSync(join(process.cwd(), 'verification-evidence', 'verification-summary.json'), JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
