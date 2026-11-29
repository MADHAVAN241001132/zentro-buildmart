import type { ReactNode } from 'react';
import { requireOwnerFeature } from '@/lib/services/owner';

export const dynamic = 'force-dynamic';

export default async function InventoryLayout({ children }: { children: ReactNode }) {
  await requireOwnerFeature('inventory_management', 'inventory_management');
  return <>{children}</>;
}
