import Blog, { StatusEnum, type IBlog } from '../models/Blog';
import Newsletter from '../models/Newsletter';
import { smtpConfigured } from './passwordResetEmail';
import { sendBlogNotification } from './mailer';

/**
 * Emails every active subscriber about a newly published blog — exactly once.
 *
 * The "claim" update is atomic: the first caller to flip `notifiedAt` wins, so
 * the many publish paths (admin create/update, author publish) can all call this
 * without ever double-sending. Runs best-effort and never throws into the
 * request that triggered it; callers fire-and-forget.
 */
export async function notifyNewBlogIfNeeded(blogId: unknown): Promise<void> {
  try {
    if (!smtpConfigured()) return;

    const blog = (await Blog.findOneAndUpdate(
      { _id: blogId as string, status: StatusEnum.Approved, notifiedAt: { $in: [null] } },
      { $set: { notifiedAt: new Date() } },
      { new: true },
    ).lean()) as unknown as IBlog | null;
    if (!blog) return;

    const subscribers = await Newsletter.find({ active: true }).select('email unsubscribeToken').lean();
    if (subscribers.length === 0) return;

    const payload = { title: blog.title, slug: blog.slug, excerpt: blog.excerpt, category: blog.category };

    // Gentle, bounded concurrency so a large list cannot overwhelm the relay.
    const CONCURRENCY = 5;
    for (let i = 0; i < subscribers.length; i += CONCURRENCY) {
      const batch = subscribers.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map((s) => sendBlogNotification(s.email, s.unsubscribeToken, payload).catch(() => undefined)),
      );
    }
  } catch (error) {
    console.error('[notifications] blog notify failed:', (error as Error)?.message || error);
  }
}
