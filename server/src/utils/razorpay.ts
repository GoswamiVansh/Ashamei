import crypto from 'crypto';
import env from '../config/env';

/**
 * Minimal Razorpay client built on the Orders API and HMAC signature checks.
 *
 * The official SDK is avoided deliberately: order creation is a single
 * authenticated POST and every signature check is an HMAC-SHA256 comparison, so
 * native `fetch` + `crypto` keeps the dependency surface (and the Docker image)
 * small while staying on the standard, documented flow.
 */

const ORDERS_ENDPOINT = 'https://api.razorpay.com/v1/orders';

export const isRazorpayConfigured = (): boolean =>
  Boolean(env.razorpay.keyId && env.razorpay.keySecret);

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
  receipt?: string;
}

/**
 * Creates a Razorpay order. `amount` is in the currency's major unit (e.g.
 * rupees) and is converted to the smallest unit (paise) as the API requires.
 */
export const createRazorpayOrder = async (
  amount: number,
  currency: string,
  receipt: string,
  notes: Record<string, string> = {},
): Promise<RazorpayOrder> => {
  const auth = Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString('base64');

  const response = await fetch(ORDERS_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amount * 100),
      currency,
      receipt,
      notes,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Razorpay order creation failed (${response.status}): ${detail}`);
  }

  return response.json() as Promise<RazorpayOrder>;
};

/** Constant-time comparison of two hex digests of equal length. */
const safeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Verifies the signature Checkout returns after a successful payment:
 *   HMAC_SHA256(order_id + "|" + payment_id, key_secret) === razorpay_signature
 */
export const verifyPaymentSignature = (
  orderId: string,
  paymentId: string,
  signature: string,
): boolean => {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
};

/**
 * Verifies a webhook delivery: HMAC_SHA256(rawBody, webhook_secret) === header.
 * Uses the exact bytes Razorpay signed, so the caller must pass the raw request
 * body, not a re-serialised object.
 */
export const verifyWebhookSignature = (rawBody: Buffer | string, signature?: string): boolean => {
  if (!env.razorpay.webhookSecret || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  return safeEqual(expected, signature);
};
