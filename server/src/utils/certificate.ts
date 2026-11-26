import fs from 'fs/promises';
import path from 'path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/**
 * Donation "Certificate of Appreciation" generator.
 *
 * The design is a flat (rasterised) A4-landscape PDF with no text layer or form
 * fields, so personalised values are drawn as an overlay at fixed coordinates
 * measured against the template. Coordinates are in PDF points from the
 * bottom-left origin; the template page is 841.9 x 595.3 pt.
 */

const TEMPLATE_PATH = path.join(__dirname, '..', 'assets', 'certificate-template.pdf');

// The brand deep green used by the template's headings.
const INK = rgb(0.043, 0.235, 0.18);
const MUTED = rgb(0.29, 0.31, 0.3);

// The template is identical for every certificate, so its bytes are read once
// and reused across requests instead of hitting disk each time.
let templateBytesPromise: Promise<Uint8Array> | null = null;
const loadTemplate = (): Promise<Uint8Array> => {
  if (!templateBytesPromise) {
    templateBytesPromise = fs.readFile(TEMPLATE_PATH).then((b) => new Uint8Array(b));
  }
  return templateBytesPromise;
};

export interface CertificateInput {
  /** Full donor name as it should appear on the certificate. */
  name: string;
  /** Numeric donation amount. */
  amount: number;
  /** ISO 4217 currency code (e.g. "INR"). */
  currency?: string;
  /** Date the contribution was recorded. */
  date: Date;
  /** Human-readable certificate reference (e.g. "ASH-2025-A1B2C3"). */
  certificateNumber: string;
}

/** Draws text horizontally centred on `centerX`, shrinking to fit `maxWidth`. */
const drawCentered = (
  page: PDFPage,
  text: string,
  { centerX, y, size, font, color, maxWidth }: {
    centerX: number; y: number; size: number; font: PDFFont; color: ReturnType<typeof rgb>; maxWidth: number;
  },
): void => {
  let fontSize = size;
  while (fontSize > 8 && font.widthOfTextAtSize(text, fontSize) > maxWidth) {
    fontSize -= 0.5;
  }
  const width = font.widthOfTextAtSize(text, fontSize);
  page.drawText(text, { x: centerX - width / 2, y, size: fontSize, font, color });
};

/** Formats an amount for display. The standard PDF fonts cannot encode the ₹
 *  glyph (it is outside WinAnsi), so INR renders as "Rs." to stay font-safe. */
const formatAmount = (amount: number, currency = 'INR'): string => {
  const grouped = Math.round(amount).toLocaleString('en-IN');
  return currency.toUpperCase() === 'INR' ? `Rs. ${grouped}` : `${currency.toUpperCase()} ${grouped}`;
};

const formatDate = (date: Date): string =>
  date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Builds the personalised certificate PDF and returns its bytes.
 */
export const generateDonationCertificate = async (input: CertificateInput): Promise<Uint8Array> => {
  const templateBytes = await loadTemplate();
  const pdf = await PDFDocument.create();

  // Embed the template as a background layer rather than editing its page tree
  // directly — this keeps the output structurally clean and guarantees the
  // overlaid text renders on top of the artwork.
  const [bg] = await pdf.embedPdf(templateBytes);
  const page = pdf.addPage([bg.width, bg.height]);
  page.drawPage(bg, { x: 0, y: 0, width: bg.width, height: bg.height });

  const { width } = page.getSize();
  const centerX = width / 2;

  const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);

  // Donor name — the large centred line beneath "...proudly presented to".
  drawCentered(page, input.name.trim(), {
    centerX, y: 312, size: 30, font: serifBold, color: INK, maxWidth: 620,
  });

  // Contribution amount — sits on the laurel line between the two sprigs.
  drawCentered(page, formatAmount(input.amount, input.currency), {
    centerX, y: 226, size: 22, font: serifBold, color: INK, maxWidth: 300,
  });

  // Certificate number — printed to the right of the fixed "CERTIFICATE NO." label.
  page.drawText(input.certificateNumber, { x: 672, y: 545, size: 11, font: sans, color: INK });

  // Issue date — a labelled line directly under the certificate number.
  page.drawText(`Date: ${formatDate(input.date)}`, { x: 672, y: 528, size: 11, font: sans, color: MUTED });

  return pdf.save({ useObjectStreams: false });
};

/** Deterministic, human-readable certificate reference derived from a donation. */
export const buildCertificateNumber = (id: string, date: Date): string => {
  const suffix = id.slice(-6).toUpperCase();
  return `ASH-${date.getFullYear()}-${suffix}`;
};
