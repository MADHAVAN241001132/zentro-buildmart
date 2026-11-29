'use client';

import { FileDown } from 'lucide-react';

interface PdfExportTriggerProps {
  module: 'products' | 'orders' | 'invoices' | 'inventory' | 'customers' | 'suppliers' | 'reports';
  label?: string;
  filterQs?: string;
  className?: string;
}

export function PdfExportTrigger({
  module,
  label = 'Export PDF',
  filterQs,
  className = 'inline-flex items-center gap-1.5 rounded-control border border-burgundy/30 bg-burgundy/5 px-4 py-2 text-sm font-semibold text-burgundy hover:bg-burgundy/10 transition-colors',
}: PdfExportTriggerProps) {
  const qs = new URLSearchParams(filterQs || '');
  qs.set('module', module);

  return (
    <a
      href={`/owner/exports/pdf?${qs.toString()}`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <FileDown className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
