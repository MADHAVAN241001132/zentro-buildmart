'use client';

import { InvoicePreviewTrigger } from '@/components/invoices/invoice-preview-modal';

export function PrintButton({ orderId }: { orderId: string }) {
  return <InvoicePreviewTrigger orderId={orderId} label="Preview & Print Invoice" />;
}
