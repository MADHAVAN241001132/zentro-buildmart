import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();

test('owner appearance actions reject modifications and editor hides controls in owner mode', () => {
  const actions = readFileSync(join(root, 'app/owner/(portal)/settings/appearance-actions.ts'), 'utf8');
  assert.match(actions, /Storefront template and theme modifications are restricted to Super Admin/);
  assert.doesNotMatch(actions, /saveStoreAppearanceDraft|publishStoreAppearance|resetStoreAppearanceToDefault/);

  const editor = readFileSync(join(root, 'components/studio/storefront-studio-editor.tsx'), 'utf8');
  assert.match(editor, /mode === 'admin' \?/);
});

test('portal authentication uses isolated cookies and local sign-out', () => {
  const server = readFileSync(join(root, 'lib/supabase/server.ts'), 'utf8');
  assert.match(server, /admin:\s*'zb-admin-auth'/);
  assert.match(server, /owner:\s*'zb-owner-auth'/);

  const mw = readFileSync(join(root, 'middleware.ts'), 'utf8');
  assert.match(mw, /x-zentro-portal/);
  assert.match(mw, /zb-admin-auth/);
  assert.match(mw, /zb-owner-auth/);

  const adminActions = readFileSync(join(root, 'app/admin/login/actions.ts'), 'utf8');
  const ownerActions = readFileSync(join(root, 'app/owner/login/actions.ts'), 'utf8');
  assert.match(adminActions, /signOut\(\{\s*scope:\s*'local'\s*\}\)/);
  assert.match(ownerActions, /signOut\(\{\s*scope:\s*'local'\s*\}\)/);

  const ownerLoginPage = readFileSync(join(root, 'app/owner/login/page.tsx'), 'utf8');
  assert.match(ownerLoginPage, /Owner &amp; Staff Sign In/);
  assert.match(ownerLoginPage, /Access your showroom and manage business operations based on your assigned role\./);
});

test('guest order tracking isolates by store and guest session and new session modal uses portal', () => {
  const checkout = readFileSync(join(root, 'lib/services/checkout.ts'), 'utf8');
  assert.match(checkout, /export async function listGuestOrders/);
  assert.match(checkout, /\.eq\('store_id',\s*storeId\)/);
  assert.match(checkout, /\.eq\('guest_session_id',\s*sessionId\)/);

  const modal = readFileSync(join(root, 'components/guest/guest-session-manager.tsx'), 'utf8');
  assert.match(modal, /createPortal/);
});

test('manual guest order tracking verifies order number and mobile, and header shows Track Order without session orders', () => {
  const checkout = readFileSync(join(root, 'lib/services/checkout.ts'), 'utf8');
  assert.match(checkout, /export async function lookupGuestOrderByOrderAndMobile/);
  assert.match(checkout, /storedMobile !== cleanMobile/);

  const ordersPage = readFileSync(join(root, 'app/store/[storeSlug]/orders/page.tsx'), 'utf8');
  assert.match(ordersPage, /ManualOrderTrackForm/);

  const header = readFileSync(join(root, 'components/guest/site-header.tsx'), 'utf8');
  assert.match(header, /hasOrders \? \(ongoingOrderCount > 0 \? `Track Order \(\$\{ongoingOrderCount\}\)` : 'My Orders'\) : 'Track Order'/);
});

test('template and CMS previews use ScaledPreviewFrame and real iframe surfaces', () => {
  const frame = readFileSync(join(root, 'components/studio/scaled-preview-frame.tsx'), 'utf8');
  assert.match(frame, /ResizeObserver/);
  assert.match(frame, /transform:\s*`scale\(\$\{scale\}\)`/);

  const previewModal = readFileSync(join(root, 'components/studio/storefront-preview-modal.tsx'), 'utf8');
  assert.match(previewModal, /ScaledPreviewFrame/);
  assert.match(previewModal, /params\.set\('surface', surface\)/);

  const cms = readFileSync(join(root, 'components/admin/cms-studio.tsx'), 'utf8');
  assert.match(cms, /ScaledPreviewFrame/);

  const tplLib = readFileSync(join(root, 'components/admin/template-library-manager.tsx'), 'utf8');
  assert.match(tplLib, /StorefrontPreviewModal/);
  assert.match(tplLib, /Live Preview/);
});
