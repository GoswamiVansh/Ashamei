import sanitizeHtml from 'sanitize-html';
// Parse HTML with a maintained sanitizer before storing editor content.
export const sanitizeRichText = (input: unknown): string => typeof input !== 'string' ? '' : sanitizeHtml(input, {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'h1', 'h2', 'u', 's', 'span', 'figure', 'figcaption'],
  allowedAttributes: {
    a: ['href', 'name', 'target', 'rel'], img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['class', 'style'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'],
  },
  allowedStyles: { '*': { 'text-align': [/^(left|right|center|justify)$/], color: [/^#[0-9a-f]{3,8}$/i] } },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
});
export default sanitizeRichText;

// Also protect readers of records created before write-time sanitization existed.
export const sanitizeBlogForRead = <T extends object>(blog: T): T & { content: string } => ({
  ...blog,
  content: sanitizeRichText('content' in blog ? blog.content : undefined),
});
