import 'server-only';
import sharp from 'sharp';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { fetchStoreLogo } from '@/lib/invoices/store-logo';
import type { InvoiceLogo } from '@/lib/invoices/invoice-pdf';
import { requireEnv } from '@/lib/env';

export interface StorePdfBranding {
  storeName: string;
  addressLine: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  logo: InvoiceLogo | null;
}

export async function loadStorePdfBranding(storeId: string, fallbackName: string): Promise<StorePdfBranding> {
  const supabase = await createSupabaseServerClient();
  const { data: store } = await supabase
    .from('stores')
    .select('name, logo_url, address_line, city, state, pincode, phone, email, gstin')
    .eq('id', storeId)
    .maybeSingle();

  const logo = await fetchStoreLogo((store?.logo_url as string | null) ?? null);
  const addressParts = [store?.address_line, store?.city, store?.state, store?.pincode].filter(Boolean);

  return {
    storeName: (store?.name as string | null) ?? fallbackName,
    addressLine: addressParts.length > 0 ? addressParts.join(', ') : null,
    phone: (store?.phone as string | null) ?? null,
    email: (store?.email as string | null) ?? null,
    gstin: (store?.gstin as string | null) ?? null,
    logo,
  };
}

/**
 * Converts raw image bytes (PNG, JPEG, WebP, etc.) into a pdf-lib compatible PNG or JPEG buffer.
 * Preserves aspect ratio and keeps embedded PDF image size reasonable.
 */
export async function toPdfCompatibleImage(bytes: Uint8Array, sourceLabel: string): Promise<InvoiceLogo | null> {
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (isPng) return { bytes, kind: 'png' };
  if (isJpg) return { bytes, kind: 'jpg' };

  try {
    const converted = await sharp(bytes)
      .rotate()
      .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 8 })
      .toBuffer();
    if (converted.byteLength === 0) return null;
    return { bytes: new Uint8Array(converted), kind: 'png' };
  } catch (err) {
    console.warn(`[pdf-image] Failed converting ${sourceLabel} to PNG:`, err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Fetches a product image from Supabase Storage for embedding in PDFs.
 * Supports PNG, JPEG, and WebP (auto-converted to PNG via sharp).
 */
export async function fetchProductImageForPdf(imageUrl: string | null): Promise<InvoiceLogo | null> {
  if (!imageUrl) return null;
  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  let allowedOrigin: string | null = null;
  try {
    allowedOrigin = new URL(requireEnv('NEXT_PUBLIC_SUPABASE_URL')).origin;
  } catch {
    allowedOrigin = null;
  }

  if (url.protocol !== 'https:') return null;
  if (allowedOrigin && url.origin !== allowedOrigin) return null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: 'error', cache: 'no-store' });
      if (!res.ok) {
        if (attempt === 2) console.warn(`[pdf-image] HTTP ${res.status} fetching ${imageUrl}`);
        continue;
      }
      const len = Number(res.headers.get('content-length') ?? '0');
      if (len > 3_000_000) {
        console.warn(`[pdf-image] Image too large (${len} bytes): ${imageUrl}`);
        return null;
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength === 0 || bytes.byteLength > 3_000_000) return null;
      return await toPdfCompatibleImage(bytes, imageUrl);
    } catch (err) {
      if (attempt === 2) {
        console.warn(`[pdf-image] Failed fetching ${imageUrl}:`, err instanceof Error ? err.message : err);
      }
    }
  }
  return null;
}
