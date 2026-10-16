import path from 'path';
import mongoose from 'mongoose';
import type { RequestHandler } from 'express';
import Blog, { StatusEnum } from '../models/Blog';
import { storyDocumentDir } from '../middleware/blogUpload';

// The admin variant must only be mounted after adminAuthMiddleware.
export const downloadBlogAttachment = (admin = false): RequestHandler => async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.blogId)) {
      res.status(404).json({ success: false, message: 'File not found' }); return;
    }
    const blog = await Blog.findOne({ _id: req.params.blogId, ...(admin ? {} : { status: StatusEnum.Approved }) });
    const attachment = blog?.attachments?.find((item: { key: string }) => item.key === req.params.key);
    if (!attachment || path.basename(attachment.key) !== attachment.key) {
      res.status(404).json({ success: false, message: 'File not found' }); return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.download(path.join(storyDocumentDir, attachment.key), attachment.name, error => {
      if (error && !res.headersSent) res.status(404).json({ success: false, message: 'File unavailable' });
    });
  } catch {
    res.status(500).json({ success: false, message: 'Unable to download attachment' });
  }
};
