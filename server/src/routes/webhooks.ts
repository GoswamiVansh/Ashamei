import { Router, Request, Response } from 'express';
import Donation from '../models/Donation';
import PaymentTransaction from '../models/PaymentTransaction';
import { verifyWebhookSignature, isRazorpayConfigured } from '../utils/razorpay';
import { markDonationPaid } from '../utils/donationPayment';
import env from '../config/env';

const router = Router();

/**
 * POST /api/webhooks/payment
 *
 * Razorpay's authoritative payment confirmation. The browser verify call can be
 * missed (donor closes the tab mid-redirect), so this webhook is the reliable
 * source of truth. Configure it in Dashboard → Webhooks pointing at
 * `<PUBLIC_URL>/api/webhooks/payment` with events `payment.captured` and
 * `payment.failed`, and set RAZORPAY_WEBHOOK_SECRET to the signing secret.
 *
 * Signature = HMAC_SHA256(rawBody, webhook_secret), compared against the
 * `x-razorpay-signature` header over the exact bytes received — so this route
 * reads `req.rawBody`, captured by the express.json verify hook.
 */
router.post('/payment', async (req: Request, res: Response): Promise<void> => {
  if (!isRazorpayConfigured() || !env.razorpay.webhookSecret) {
    console.warn('[Webhook] Received but Razorpay webhook secret is not configured — ignoring.');
    res.status(503).json({ received: false, message: 'Payment processing is not configured.' });
    return;
  }

  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;

  if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
    res.status(400).json({ received: false, error: 'Invalid signature' });
    return;
  }

  try {
    const event = req.body?.event as string | undefined;
    const payment = req.body?.payload?.payment?.entity as
      | { id?: string; order_id?: string; method?: string }
      | undefined;

    if (!payment?.order_id) {
      res.status(200).json({ received: true });
      return;
    }

    const donation = await Donation.findOne({ gatewayOrderId: payment.order_id });
    if (!donation) {
      res.status(200).json({ received: true });
      return;
    }

    if (event === 'payment.captured' && payment.id) {
      await markDonationPaid(donation, payment.id);
    } else if (event === 'payment.failed') {
      if (donation.status === 'pending') {
        donation.status = 'failed';
        await donation.save();
      }
      await PaymentTransaction.findOneAndUpdate(
        { donationId: donation._id },
        { status: 'failed', providerTransactionId: payment.id },
      );
    }

    // Acknowledge so Razorpay stops retrying.
    res.status(200).json({ received: true });
  } catch (error) {
    // A non-2xx tells Razorpay to retry later.
    res.status(500).json({ received: false });
  }
});

export default router;
