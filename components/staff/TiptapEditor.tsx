"use client";

import { useEffect, useId, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { TextStyle, Color } from '@tiptap/extension-text-style';
import { emptyDoc, safeLink, type RichNode } from '@/api/src/job-content';
import { TEXT_COLORS } from '@/lib/text-colors';

export default function TiptapEditor({ value, onChange, label }: { value: RichNode; onChange: (value: RichNode) => void; label: string }) {
  const id = useId();
  const [href, setHref] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [error, setError] = useState('');
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({
      heading: { levels: [2, 3, 4] }, blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false,
      link: { openOnClick: false, autolink: false, defaultProtocol: 'https', isAllowedUri: url => safeLink(url) },
    }), TextStyle, Color, TableKit.configure({ table: { resizable: false } })],
    content: value ?? emptyDoc(),
    editorProps: { attributes: { role: 'textbox', 'aria-label': label, 'aria-multiline': 'true', class: 'markdown-body rich-content min-h-40 p-4 outline-offset-[-2px]' } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichNode),
  });
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);
  const state = useEditorState({ editor, selector: ({ editor: e }) => e ? { selectionFrom: e.state.selection.from, selectionTo: e.state.selection.to, heading: e.getAttributes('heading').level, color: e.getAttributes('textStyle').color, link: e.isActive('link'), bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'), table: e.isActive('table'), undo: e.can().undo(), redo: e.can().redo() } : null });
  if (!editor) return <p role="status" className="p-4">Loading {label.toLowerCase()} editor…</p>;
  const button = (name: string, action: () => void, active?: boolean, disabled = false) => <button key={name} type="button" title={name} aria-label={name} aria-pressed={active} disabled={disabled} className="min-h-11 rounded-lg border border-navy-200 px-3 text-xs font-semibold aria-pressed:bg-saffron-100 aria-pressed:text-navy-900 disabled:opacity-40 dark:border-navy-600" onMouseDown={event => event.preventDefault()} onClick={action}>{name}</button>;
  const tableActions = [
    ['Add row above', () => editor.chain().focus().addRowBefore().run(), () => editor.can().addRowBefore()],
    ['Add row below', () => editor.chain().focus().addRowAfter().run(), () => editor.can().addRowAfter()],
    ['Remove row', () => editor.chain().focus().deleteRow().run(), () => editor.can().deleteRow()],
    ['Add column before', () => editor.chain().focus().addColumnBefore().run(), () => editor.can().addColumnBefore()],
    ['Add column after', () => editor.chain().focus().addColumnAfter().run(), () => editor.can().addColumnAfter()],
    ['Remove column', () => editor.chain().focus().deleteColumn().run(), () => editor.can().deleteColumn()],
    ['Merge cells', () => editor.chain().focus().mergeCells().run(), () => editor.can().mergeCells()],
    ['Split cell', () => editor.chain().focus().splitCell().run(), () => editor.can().splitCell()],
    ['Header row', () => editor.chain().focus().toggleHeaderRow().run(), () => editor.can().toggleHeaderRow()],
    ['Remove table', () => editor.chain().focus().deleteTable().run(), () => editor.can().deleteTable()],
  ] as const;
  return <div className="overflow-hidden rounded-xl border border-navy-200 dark:border-navy-700">
    <div role="group" aria-label={`${label} formatting`} className="flex flex-wrap gap-2 border-b border-navy-200 bg-navy-50 p-2 dark:border-navy-700 dark:bg-navy-800">
      <label className="sr-only" htmlFor={id}>Heading style</label><select id={id} aria-label="Heading style" className="min-h-11 rounded-lg border px-2 text-sm dark:bg-navy-900" value={[2,3,4].find(level => editor.isActive('heading', { level })) ?? 0} onChange={e => { const level = Number(e.target.value); if (!level) editor.chain().focus().setParagraph().run(); else editor.chain().focus().setHeading({ level: level as 2 | 3 | 4 }).run(); }}><option value={0}>Paragraph</option><option value={2}>Heading 2</option><option value={3}>Heading 3</option><option value={4}>Heading 4</option></select>
      {button('Bold', () => { editor.chain().focus().toggleBold().run(); }, state?.bold)}
      {button('Italic', () => { editor.chain().focus().toggleItalic().run(); }, state?.italic)}
      {button('Underline', () => { editor.chain().focus().toggleUnderline().run(); }, state?.underline)}
      {button('Bullet list', () => { editor.chain().focus().toggleBulletList().run(); }, state?.bullet)}
      {button('Numbered list', () => { editor.chain().focus().toggleOrderedList().run(); }, state?.ordered)}
      {button('Link', () => { setHref(editor.getAttributes('link').href ?? ''); setError(''); setLinkOpen(v => !v); }, editor.isActive('link'))}
      {button('Remove link', () => { editor.chain().focus().unsetLink().run(); })}
      {button('Insert table', () => { editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); }, undefined, !!state?.table)}
      {button('Undo', () => { editor.chain().focus().undo().run(); }, undefined, !state?.undo)}
      {button('Redo', () => { editor.chain().focus().redo().run(); }, undefined, !state?.redo)}
      {button('Clear formatting', () => { editor.chain().focus().unsetAllMarks().clearNodes().run(); })}
      <label className="flex items-center gap-2 text-xs">Text color<select aria-label="Text color" className="min-h-11 rounded border px-2 dark:bg-navy-900" value={editor.getAttributes('textStyle').color ?? ''} onChange={e => { if (e.target.value) editor.chain().focus().setColor(e.target.value).run(); else editor.chain().focus().unsetColor().run(); }}><option value="">Default</option>{TEXT_COLORS.map(c => <option key={c.hex} value={c.hex}>{c.name}</option>)}</select></label>
    </div>
    {state?.table && <div role="group" aria-label="Table controls" className="flex flex-wrap gap-2 border-b p-2">{tableActions.map(([name, action, can]) => button(name, action, undefined, !can()))}<p className="w-full text-xs">Select adjacent cells by dragging across them, then choose Merge cells.</p></div>}
    {linkOpen && <div className="flex flex-wrap items-center gap-2 border-b p-3"><label className="flex min-w-0 flex-1 flex-col text-xs">Link URL<input autoFocus value={href} onChange={e => setHref(e.target.value)} placeholder="https://example.org" className="min-h-11 rounded border px-3 text-sm dark:bg-navy-950" /></label>{button('Apply link', () => { if (!safeLink(href)) { setError('Use a valid https://, http:// or mailto: URL.'); return; } editor.chain().focus().extendMarkRange('link').setLink({ href }).run(); setLinkOpen(false); setError(''); })}{button('Cancel link', () => setLinkOpen(false))}{error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}</div>}
    <EditorContent editor={editor} />
  </div>;
}
