'use server';

import { lookupGuestOrderByOrderAndMobile } from '@/lib/services/checkout';
import { getStoreBySlug } from '@/lib/services/storefront';

export interface TrackOrderLookupResult {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  method: string;
  totalPaise: number;
  createdAt: string;
  items: { productName: string; variantLabel: string; quantity: number; lineTotalPaise: number }[];
}

export interface TrackOrderLookupState {
  ok: boolean;
  message?: string;
  order?: TrackOrderLookupResult;
}

export async function trackOrderByLookupAction(
  _prev: TrackOrderLookupState,
  formData: FormData,
): Promise<TrackOrderLookupState> {
  const storeSlug = String(formData.get('storeSlug') ?? '').trim();
  const orderNumber = String(formData.get('orderNumber') ?? '').trim();
  const mobile = String(formData.get('mobile') ?? '').trim();

  if (!storeSlug || !orderNumber || !mobile) {
    return { ok: false, message: 'Enter both your Order ID and the mobile number used at checkout.' };
  }

  const store = await getStoreBySlug(storeSlug);
  if (!store) {
    return { ok: false, message: 'Store could not be found.' };
  }

  const order = await lookupGuestOrderByOrderAndMobile(store.id, orderNumber, mobile);
  if (!order) {
    return {
      ok: false,
      message: 'No matching order was found for that Order ID and mobile number in this showroom.',
    };
  }

  return {
    ok: true,
    order: {
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      method: order.method,
      totalPaise: order.totalPaise,
      createdAt: order.createdAt,
      items: order.items,
    },
  };
}
