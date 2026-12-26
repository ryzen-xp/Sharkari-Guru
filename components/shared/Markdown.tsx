import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { TEXT_COLORS } from '@/lib/text-colors';

export function Markdown({ children }: { children: string }) {
  return <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
    // External media is omitted; content cannot execute HTML or load tracking images.
    img: ({ alt }) => <span>{alt}</span>,
    a: ({ href, children }) => {
      const color = TEXT_COLORS.find(item => href === `#text-color-${item.hex.slice(1)}`);
      return color ? <span data-text-color={color.hex} className={color.className}>{children}</span> : <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
    },
    table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
  }}>{children}</ReactMarkdown></div>;
}
