const SAFE_IMAGE_URL = /^(https?:\/\/|data:image\/(png|jpe?g|gif|webp|avif);base64,)/i;

export function extractFirstImage(text) {
  if (!text) return null;
  const match = text.match(/!\[([^\]]*)\]\(([^)\s]+)\)/);
  if (!match) return null;
  const url = match[2];
  return SAFE_IMAGE_URL.test(url) ? url : null;
}

export function stripMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/^\s*[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Lightweight markdown parser for rich journal rendering
export function renderMarkdown(text) {
  if (!text) return '';

  let html = text
    // Escape raw HTML tags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks (```lang ... ```)
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    return `<pre><code>${code.trim()}</code></pre>`;
  });

  // Images (![alt](url))
  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (match, alt, url) => {
    if (!SAFE_IMAGE_URL.test(url)) return '';
    return `<figure class="md-figure"><img src="${url}" alt="${alt}" loading="lazy" /></figure>`;
  });

  // Inline code (`code`)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Headers (# H1, ## H2, ### H3)
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Blockquotes (> Quote)
  html = html.replace(/^&gt;\s?(.*$)/gim, '<blockquote>$1</blockquote>');

  // Bold (**bold**) & Italic (*italic*)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // Horizontal rules (---)
  html = html.replace(/^---$/gim, '<hr style="border:0;border-top:1px solid var(--border-color);margin:1.25rem 0;" />');

  // Bullet list items (* item or - item)
  html = html.replace(/^\s*[-*]\s+(.*)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gims, '<ul>$1</ul>');
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  // Line breaks & paragraphs
  html = html
    .split(/\n\n+/)
    .map((para) => {
      if (
        para.startsWith('<h1>') ||
        para.startsWith('<h2>') ||
        para.startsWith('<h3>') ||
        para.startsWith('<pre>') ||
        para.startsWith('<ul>') ||
        para.startsWith('<blockquote>') ||
        para.startsWith('<figure') ||
        para.startsWith('<hr')
      ) {
        return para;
      }
      return `<p>${para.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('');

  return html;
}

// Mood configurations with emoji, display text and accent colors
export const MOODS = [
  { id: 'great', label: 'Great', emoji: '😄', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
  { id: 'good', label: 'Good', emoji: '🙂', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' },
  { id: 'calm', label: 'Calm', emoji: '😌', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.12)' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)' },
  { id: 'reflective', label: 'Reflective', emoji: '🤔', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' },
  { id: 'anxious', label: 'Anxious', emoji: '😟', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' },
  { id: 'tired', label: 'Exhausted', emoji: '😴', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.12)' },
];

export function getMoodInfo(moodId) {
  return MOODS.find((m) => m.id === moodId) || MOODS.find((m) => m.id === 'neutral');
}
