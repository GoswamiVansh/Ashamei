import type { IDonation } from '../models/Donation';
import PaymentTransaction from '../models/PaymentTransaction';
import Receipt from '../models/Receipt';
import { generateDonationCertificate, buildCertificateNumber } from './certificate';
import { sendContributionEmail } from './mailer';
import { smtpConfigured } from './passwordResetEmail';

/**
 * Shared post-payment logic used by both the browser-driven verify endpoint and
 * the Razorpay webhook, so a donation is finalised identically whichever path
 * confirms it first. Every step is idempotent — running it twice is harmless.
 */

/** Issues a receipt for a donation if one does not already exist. */
export const ensureReceipt = async (donation: IDonation): Promise<void> => {
  const existing = await Receipt.findOne({ donationId: donation._id }).lean();
  if (existing) return;

  const year = (donation.completedAt || donation.createdAt || new Date()).getFullYear();
  const receiptNumber = `RCPT-${year}-${String(donation._id).slice(-6).toUpperCase()}`;

  try {
    await Receipt.create({
      donationId: donation._id,
      userId: donation.userId,
      receiptNumber,
      issueDate: donation.completedAt || new Date(),
      status: 'generated',
    });
  } catch {
    // A unique-index clash means a concurrent call already created it — fine.
  }
};

/**
 * Emails the contributor a thank-you with their Certificate of Appreciation
 * attached. Best-effort and fire-and-forget: a mail failure never affects the
 * payment. Called only on the transition to completed, so it sends exactly once.
 */
const sendContributionReceiptEmail = async (donation: IDonation): Promise<void> => {
  try {
    if (!smtpConfigured() || !donation.email) return;

    const receipt = await Receipt.findOne({ donationId: donation._id }).lean();
    const name = `${donation.firstName} ${donation.lastName}`.trim();
    const date = new Date(donation.completedAt || donation.createdAt || Date.now());
    const certificateNumber = buildCertificateNumber(String(donation._id), date);
    const pdfBytes = await generateDonationCertificate({
      name,
      amount: donation.amount,
      currency: donation.currency,
      date,
      certificateNumber,
    });

    const amountLabel = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: donation.currency || 'INR',
      maximumFractionDigits: 0,
    }).format(donation.amount);
    const safeName = name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'donor';

    await sendContributionEmail({
      to: donation.email,
      name: donation.firstName || name || 'friend',
      amountLabel,
      dateLabel: date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
      receiptNumber: receipt?.receiptNumber,
      program: donation.program || undefined,
      certificate: Buffer.from(pdfBytes),
      certificateFilename: `ashamei-certificate-${safeName}.pdf`,
    });
  } catch (error) {
    console.error('[donationPayment] receipt email failed:', (error as Error)?.message || error);
  }
};

/** Marks a donation paid, records the successful transaction, and issues a receipt. */
export const markDonationPaid = async (donation: IDonation, paymentId: string): Promise<void> => {
  const justCompleted = donation.status !== 'completed';
  if (justCompleted) {
    donation.status = 'completed';
    donation.gatewayPaymentId = paymentId;
    donation.paymentMethod = 'razorpay';
    donation.completedAt = new Date();
    await donation.save();
  }

  await PaymentTransaction.findOneAndUpdate(
    { donationId: donation._id },
    { status: 'successful', providerTransactionId: paymentId, provider: 'razorpay' },
    { upsert: true, setDefaultsOnInsert: true },
  );

  await ensureReceipt(donation);

  // Only the call that actually completed the donation sends the thank-you,
  // so the verify endpoint and the webhook never double-email the contributor.
  if (justCompleted) void sendContributionReceiptEmail(donation);
};
