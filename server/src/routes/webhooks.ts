import { Router, Request, Response } from 'express';

const router = Router();

/**
 * POST /api/webhooks/payment
 *
 * Stub route for future payment-gateway webhook integration.
 *
 * When a payment gateway is selected (e.g. Razorpay, Stripe, PayU),
 * this endpoint should:
 *   1. Verify the webhook signature using the provider's secret
 *   2. Parse the event type (payment.captured, payment.failed, refund.created, etc.)
 *   3. Look up the internal Donation / PaymentTransaction by the provider's order/payment ID
 *   4. Update the Donation status, PaymentTransaction status, and completedAt timestamp
 *   5. For recurring payments: update RecurringDonation.nextPaymentDate
 *   6. For refunds: mark the Donation as 'refunded', record refund details on PaymentTransaction
 *   7. Optionally generate a Receipt record for successful payments
 *   8. Return 200 to acknowledge the event (provider retries on non-2xx)
 *
 * IMPORTANT: Never trust a frontend "payment successful" response as the sole
 * source of truth. The webhook is the authoritative payment confirmation.
 */
router.post('/payment', async (req: Request, res: Response): Promise<void> => {
  // TODO: Implement when payment gateway is selected
  //
  // Example structure for Razorpay:
  //   const crypto = require('crypto');
  //   const signature = req.headers['x-razorpay-signature'];
  //   const expectedSignature = crypto
  //     .createHmac('sha256', WEBHOOK_SECRET)
  //     .update(JSON.stringify(req.body))
  //     .digest('hex');
  //   if (signature !== expectedSignature) { return res.status(401)... }
  //   const event = req.body.event;
  //   switch (event) { ... }

  console.log('[Webhook] Payment webhook received (stub — no gateway configured)', {
    headers: req.headers['content-type'],
    bodyKeys: Object.keys(req.body || {}),
  });

  res.status(503).json({ received: false, message: 'Payment processing is not configured.' });
});

export default router;
