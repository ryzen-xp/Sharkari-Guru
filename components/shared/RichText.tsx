import { Fragment, type ReactNode } from 'react';
import { richTextErrors, safeColor, safeLink, type RichNode } from '@/api/src/job-content';

function renderNode(node: RichNode, key: number): ReactNode {
  const children = node.content?.map(renderNode);
  const attrs = node.attrs ?? {};
  switch (node.type) {
    case 'doc': return <Fragment key={key}>{children}</Fragment>;
    case 'text': {
      let result: ReactNode = node.text;
      for (const mark of node.marks ?? []) {
        switch (mark.type) {
          case 'bold': result = <strong>{result}</strong>; break;
          case 'italic': result = <em>{result}</em>; break;
          case 'underline': result = <u>{result}</u>; break;
          case 'textStyle': if (safeColor(mark.attrs?.color)) result = <span style={{ color: mark.attrs.color }}>{result}</span>; break;
          case 'link': if (safeLink(mark.attrs?.href)) result = <a href={mark.attrs.href} rel="noopener noreferrer">{result}</a>; break;
        }
      }
      return <Fragment key={key}>{result}</Fragment>;
    }
    case 'paragraph': return <p key={key}>{children ?? <br />}</p>;
    case 'heading': {
      const Tag = ({ 2: 'h2', 3: 'h3', 4: 'h4' } as const)[Number(attrs.level) as 2 | 3 | 4] ?? 'h2';
      return <Tag key={key}>{children}</Tag>;
    }
    case 'hardBreak': return <br key={key} />;
    case 'bulletList': return <ul key={key}>{children}</ul>;
    case 'orderedList': return <ol key={key} start={Number(attrs.start ?? 1)}>{children}</ol>;
    case 'listItem': return <li key={key}>{children}</li>;
    case 'table': return <div key={key} role="region" aria-label="Scrollable content table" tabIndex={0} className="overflow-x-auto"><table><tbody>{children}</tbody></table></div>;
    case 'tableRow': return <tr key={key}>{children}</tr>;
    case 'tableHeader': return <th key={key} scope="col" colSpan={Number(attrs.colspan ?? 1)} rowSpan={Number(attrs.rowspan ?? 1)}>{children}</th>;
    case 'tableCell': return <td key={key} colSpan={Number(attrs.colspan ?? 1)} rowSpan={Number(attrs.rowspan ?? 1)}>{children}</td>;
    default: return null;
  }
}

// Render allowed nodes as React elements, never as untrusted HTML. Shared by SSR and preview.
export function RichText({ value }: { value: RichNode }) {
  if (richTextErrors(value).length) return <p role="status">This section is unavailable.</p>;
  return <div className="markdown-body rich-content">{renderNode(value, 0)}</div>;
}
