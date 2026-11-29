import type { ReactNode } from 'react';
import { requireOwnerFeature } from '@/lib/services/owner';

export const dynamic = 'force-dynamic';

export default async function RefundRequestsLayout({ children }: { children: ReactNode }) {
  await requireOwnerFeature('refund_requests', 'refund_management');
  return <>{children}</>;
}
