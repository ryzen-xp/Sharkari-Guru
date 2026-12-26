"use client";

import { useRef, useState } from 'react';
import { Markdown } from '@/components/shared/Markdown';
import { TEXT_COLORS, normalizeTextColor } from '@/lib/text-colors';

function serialize(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof HTMLElement)) return '';
  const text = Array.from(node.childNodes).map(serialize).join('');
  const color = normalizeTextColor(node.style.color || node.getAttribute('color') || node.dataset.textColor || '');
  if (TEXT_COLORS.some(item => item.hex === color) && text.trim()) {
    const formatted = ['B', 'STRONG'].includes(node.tagName) ? `**${text}**` : ['I', 'EM'].includes(node.tagName) ? `*${text}*` : text;
    return `[${formatted}](#text-color-${color.slice(1)})`;
  }
  switch (node.tagName) {
    case 'B': case 'STRONG': return `**${text}**`;
    case 'I': case 'EM': return `*${text}*`;
    case 'BR': return '\n';
    case 'A': { const href = node.getAttribute('href') ?? ''; return /^https?:\/\//.test(href) ? `[${text}](${href})` : text; }
    case 'LI': return `- ${text.trim()}\n`;
    case 'UL': case 'OL': return `\n${text}\n`;
    case 'H2': case 'H3': return `\n## ${text}\n\n`;
    case 'P': case 'DIV': return `${text}\n\n`;
    default: return text;
  }
}

export function RichTextField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const editor = useRef<HTMLDivElement>(null);
  const [initial] = useState(value);
  const [colorHint, setColorHint] = useState('');
  const publish = () => { if (editor.current) onChange(Array.from(editor.current.childNodes).map(serialize).join('').trim()); };
  function applyColor(hex: string) {
    const root = editor.current;
    const selection = window.getSelection();
    if (!root || !selection?.rangeCount || selection.isCollapsed || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) {
      setColorHint('Select the text you want to color first.');
      return;
    }
    root.focus();
    document.execCommand('foreColor', false, hex);
    selection.collapseToEnd();
    // Exit the colored inline run so following input does not inherit its color.
    let node = selection.anchorNode instanceof HTMLElement ? selection.anchorNode : selection.anchorNode?.parentElement;
    let colored: HTMLElement | null = null;
    while (node && node !== root) {
      if (node.style.color || node.hasAttribute('color') || node.dataset.textColor) colored = node;
      node = node.parentElement;
    }
    if (colored && selection.rangeCount) {
      const caret = selection.getRangeAt(0);
      caret.setStartAfter(colored);
      caret.collapse(true);
      selection.removeAllRanges();
      selection.addRange(caret);
    }
    document.execCommand('foreColor', false, getComputedStyle(root).color);
    publish();
    setColorHint('Color applied. New text uses the normal color.');
  }
  return <div className="overflow-hidden rounded-xl border border-navy-200 dark:border-navy-700">
    <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap gap-1 border-b border-navy-100 bg-navy-50 p-2 dark:border-navy-700 dark:bg-navy-800">
      {([['Bold', 'bold'], ['Italic', 'italic'], ['Bullet list', 'insertUnorderedList'], ['Clear format', 'removeFormat']] as const).map(([name, command]) => <button key={name} type="button" className="min-h-9 rounded-lg px-3 text-xs font-semibold hover:bg-white dark:hover:bg-navy-700" onMouseDown={event => event.preventDefault()} onClick={() => { editor.current?.focus(); document.execCommand(command); publish(); }}>{name}</button>)}
      <span className="mx-1 self-center text-xs text-navy-500">Text color</span>
      {TEXT_COLORS.map(color => <button key={color.hex} type="button" title={color.name} aria-label={`${color.name} text`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent hover:border-navy-300 focus-visible:outline-2" onMouseDown={event => event.preventDefault()} onClick={() => applyColor(color.hex)}><span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} /></button>)}
    </div>
    {colorHint && <p role="status" className="px-4 pt-2 text-xs text-navy-500 dark:text-navy-300">{colorHint}</p>}
    <div ref={editor} role="textbox" aria-label={label} aria-multiline contentEditable suppressContentEditableWarning onInput={publish} onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); publish(); }} className="min-h-36 bg-white p-4 text-sm leading-7 outline-offset-[-2px] dark:bg-navy-950"><Markdown>{initial}</Markdown></div>
  </div>;
}
