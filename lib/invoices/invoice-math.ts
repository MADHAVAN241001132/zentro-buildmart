/**
 * Pure invoice arithmetic. No I/O, so it can be unit tested without a database or PDF library.
 * Every value is integer paise. Rounding is exact: the rate split below is computed from integers and
 * the sums are checked against the stored order totals before any invoice is printed.
 */

export interface InvoiceLineFigures {
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  gstRateBps: number;
  taxablePaise: number;
  taxPaise: number;
  lineTotalPaise: number;
}

export interface InvoiceTotalFigures {
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxPaise: number;
  deliveryPaise: number;
  totalPaise: number;
}

export interface GstRateRow {
  rateBps: number;
  taxablePaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
}

/**
 * Returns a list of problems. An empty list means the stored figures agree with each other.
 * The rules follow the database invariants (orders_total_check) and lib/pricing.ts.
 */
export function reconcileInvoiceFigures(lines: InvoiceLineFigures[], totals: InvoiceTotalFigures): string[] {
  const problems: string[] = [];
  const sum = (pick: (line: InvoiceLineFigures) => number) => lines.reduce((acc, line) => acc + pick(line), 0);

  if (lines.length === 0) problems.push('The invoice has no lines.');

  const lineSubtotal = sum((line) => Math.round(line.quantity * line.unitPricePaise));
  if (lineSubtotal !== totals.subtotalPaise) {
    problems.push('Line amounts do not add up to the subtotal.');
  }
  if (sum((line) => line.discountPaise) !== totals.discountPaise) {
    problems.push('Line discounts do not add up to the order discount.');
  }
  if (sum((line) => line.taxablePaise) !== totals.taxablePaise) {
    problems.push('Line taxable values do not add up to the taxable amount.');
  }
  if (sum((line) => line.taxPaise) !== totals.taxPaise) {
    problems.push('Line GST does not add up to the GST total.');
  }
  if (sum((line) => line.lineTotalPaise) !== totals.taxablePaise + totals.taxPaise) {
    problems.push('Line totals do not equal taxable value plus GST.');
  }
  if (totals.taxablePaise !== totals.subtotalPaise - totals.discountPaise) {
    problems.push('Taxable amount is not the subtotal less the discount.');
  }
  if (totals.totalPaise !== totals.subtotalPaise - totals.discountPaise + totals.taxPaise + totals.deliveryPaise) {
    problems.push('Payable total does not equal subtotal less discount, plus GST and delivery.');
  }
  return problems;
}

/**
 * GST grouped by rate. Within a state (intra-state supply) GST is shown as CGST and SGST, each half of the rate.
 * CGST is rounded down and SGST takes the remaining paisa, so the two always add up to the row's tax.
 */
export function gstBreakdownByRate(lines: InvoiceLineFigures[]): GstRateRow[] {
  const rows = new Map<number, { taxablePaise: number; taxPaise: number }>();
  for (const line of lines) {
    const row = rows.get(line.gstRateBps) ?? { taxablePaise: 0, taxPaise: 0 };
    row.taxablePaise += line.taxablePaise;
    row.taxPaise += line.taxPaise;
    rows.set(line.gstRateBps, row);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rateBps, row]) => {
      const cgstPaise = Math.floor(row.taxPaise / 2);
      return {
        rateBps,
        taxablePaise: row.taxablePaise,
        taxPaise: row.taxPaise,
        cgstPaise,
        sgstPaise: row.taxPaise - cgstPaise,
      };
    });
}

/** Indian digit grouping for paise, with no currency symbol: 1234567 -> "12,345.67". Safe for WinAnsi PDF text. */
export function formatPlainInr(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new RangeError('Amount must be a safe integer of paise');
  const sign = paise < 0 ? '-' : '';
  const absolute = Math.abs(paise);
  const rupees = Math.floor(absolute / 100);
  const remainder = absolute % 100;
  const digits = String(rupees);
  let grouped: string;
  if (digits.length <= 3) {
    grouped = digits;
  } else {
    const last3 = digits.slice(-3);
    const rest = digits.slice(0, -3);
    grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  }
  return `${sign}${grouped}.${String(remainder).padStart(2, '0')}`;
}

/** Quantity with up to three decimals and no trailing zeros, e.g. 12.5 -> "12.5", 3 -> "3". */
export function formatQuantity(quantity: number): string {
  return String(Number(quantity.toFixed(3)));
}

/** GST rate in basis points as a percentage label: 1800 -> "18%", 1250 -> "12.5%". */
export function formatGstRate(rateBps: number): string {
  return `${Number((rateBps / 100).toFixed(2))}%`;
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n] ?? '';
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one > 0 ? `${TENS[ten]} ${ONES[one]}` : (TENS[ten] ?? '');
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (hundred > 0 && rest > 0) return `${ONES[hundred]} Hundred ${twoDigitsToWords(rest)}`;
  if (hundred > 0) return `${ONES[hundred]} Hundred`;
  return twoDigitsToWords(rest);
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remainder = num % 1000;
  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (remainder > 0) parts.push(threeDigitsToWords(remainder));
  return parts.join(' ').trim();
}

/** Converts integer paise to Indian currency words, e.g. "Rupees Twelve Thousand Five Hundred Only". */
export function amountInWordsINR(paise: number): string {
  if (!Number.isSafeInteger(paise)) return 'Rupees Zero Only';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;
  const prefix = paise < 0 ? 'Minus ' : '';
  const rupeePart = `Rupees ${integerToIndianWords(rupees)}`;
  if (remPaise > 0) {
    return `${prefix}${rupeePart} and ${twoDigitsToWords(remPaise)} Paise Only`;
  }
  return `${prefix}${rupeePart} Only`;
}

/** Determines whether the document should be titled TAX INVOICE or BILL / RECEIPT. */
export function isTaxInvoiceDocument(gstin: string | null | undefined, taxPaise: number): boolean {
  return Boolean((gstin && gstin.trim().length > 0) || taxPaise > 0);
}
