'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Upload } from 'lucide-react';
import { EntityAvatar } from '@/components/ui/entity-avatar';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 3 * 1024 * 1024;

async function optimizeAvatarFile(file: File): Promise<File> {
  if (typeof document === 'undefined' || file.size <= 150 * 1024) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, w, h);
      const outType = file.type === 'image/png' ? 'image/png' : 'image/webp';
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, outType === 'image/png' ? '.png' : '.webp'), { type: outType }));
        },
        outType,
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export function OptionalCreationAvatarInput({ name = 'New' }: { name?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 3 MB or smaller.');
      e.target.value = '';
      return;
    }
    setError(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  const handleClear = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-cream/40 p-3 md:col-span-2">
      <EntityAvatar name={name || 'New'} imageUrl={previewUrl} size="lg" />
      <div className="grid min-w-0 gap-1.5">
        <p className="text-xs font-semibold text-ink">Profile Image (Optional)</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-control border border-burgundy/30 bg-white px-3 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream">
            <Upload className="h-3.5 w-3.5" />
            <span>{previewUrl ? 'Change Image' : 'Upload Image'}</span>
            <input
              ref={inputRef}
              type="file"
              name="avatarFile"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleChange}
              className="sr-only"
            />
          </label>
          {previewUrl ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-control border border-danger/30 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          ) : null}
        </div>
        <p className="text-[11px] text-ink-muted">JPEG, PNG, or WebP up to 3 MB. Shows initial avatar if skipped.</p>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>
    </div>
  );
}

export function EntityAvatarField({
  entityType,
  entityId,
  name,
  initialUrl,
}: {
  entityType: 'supplier' | 'customer';
  entityId: string;
  name: string;
  initialUrl?: string | null;
}) {
  const router = useRouter();
  const [url, setUrl] = useState<string | null>(initialUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 3 MB or smaller.');
      e.target.value = '';
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const optimized = await optimizeAvatarFile(file);
      const fd = new FormData();
      fd.append('entityType', entityType);
      fd.append('entityId', entityId);
      fd.append('file', optimized);
      const res = await fetch('/api/owner/entity-avatar', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setUrl(data.url as string);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/entity-avatar', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType, entityId }),
      });
      if (!res.ok) throw new Error('Could not remove image.');
      setUrl(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remove failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-card p-4">
      <EntityAvatar name={name} imageUrl={url} size="lg" />
      <div className="grid gap-1.5">
        <p className="text-xs font-semibold text-ink">Profile Image (Optional)</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-control border border-burgundy/30 bg-white px-3 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream">
            <Upload className="h-3.5 w-3.5" />
            <span>{busy ? 'Saving...' : url ? 'Replace Image' : 'Upload Image'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} disabled={busy} className="sr-only" />
          </label>
          {url ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleRemove}
              className="inline-flex items-center gap-1 rounded-control border border-danger/30 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          ) : null}
        </div>
        {error ? <p className="text-xs text-danger">{error}</p> : null}
      </div>
    </div>
  );
}
