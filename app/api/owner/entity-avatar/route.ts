import { NextResponse } from 'next/server';
import { ownerPermissionForRoute, routeDeniedResponse } from '@/lib/services/owner';
import {
  setEntityAvatarUrl,
  uploadEntityAvatarBuffer,
  type AvatarEntityType,
} from '@/lib/services/entity-avatars';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 3 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let owner;
  try {
    const fd = await request.formData();
    const entityType = fd.get('entityType') as AvatarEntityType;
    const entityId = String(fd.get('entityId') ?? '');
    if (entityType !== 'supplier' && entityType !== 'customer') {
      return NextResponse.json({ error: 'Invalid entity type.' }, { status: 400 });
    }
    owner = await ownerPermissionForRoute(entityType === 'supplier' ? 'supplier_management' : 'customer_management');
    if (!UUID.test(entityId)) {
      return NextResponse.json({ error: 'Invalid record identifier.' }, { status: 400 });
    }

    const file = fd.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Please select an image file.' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Only JPEG, PNG, and WebP images are supported.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be 3 MB or smaller.' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const url = await uploadEntityAvatarBuffer(owner.storeId, entityType, entityId, buf, file.type);
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) {
      return routeDeniedResponse(error);
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload failed.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { entityType, entityId } = (await request.json()) as {
      entityType?: AvatarEntityType;
      entityId?: string;
    };
    if (entityType !== 'supplier' && entityType !== 'customer') {
      return NextResponse.json({ error: 'Invalid entity type.' }, { status: 400 });
    }
    const owner = await ownerPermissionForRoute(entityType === 'supplier' ? 'supplier_management' : 'customer_management');
    if (!entityId || !UUID.test(entityId)) {
      return NextResponse.json({ error: 'Invalid record identifier.' }, { status: 400 });
    }
    await setEntityAvatarUrl(owner.storeId, entityType, entityId, null);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error) {
      return routeDeniedResponse(error);
    }
    return NextResponse.json({ error: 'Could not remove image.' }, { status: 500 });
  }
}
