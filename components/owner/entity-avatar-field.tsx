'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Upload } from 'lucide-react';
import { EntityAvatar } from '@/components/ui/entity-avatar';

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
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('entityType', entityType);
      fd.append('entityId', entityId);
      fd.append('file', file);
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
