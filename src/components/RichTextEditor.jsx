import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { useEffect } from 'react'

const MenuBar = ({ editor }) => {
  if (!editor) return null

  const btn = (active, onClick, label, title) => (
    <button
      type="button"
      onClick={onClick}
      title={title || label}
      style={{
        padding: '0.25rem 0.5rem',
        fontSize: '0.78rem',
        fontWeight: active ? 700 : 400,
        background: active ? 'var(--blue-light, #dbeafe)' : 'transparent',
        color: active ? 'var(--blue, #2563eb)' : 'var(--text)',
        border: '1px solid transparent',
        borderRadius: 4,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  )

  const addLink = () => {
    const url = window.prompt('URL:')
    if (url) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const addImage = () => {
    const url = window.prompt('Image URL:')
    if (url) editor.chain().focus().setImage({ src: url }).run()
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem', padding: '0.5rem', borderBottom: '1px solid var(--border)', background: 'var(--gray-50, #f9fafb)' }}>
      {btn(editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), 'H2')}
      {btn(editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), 'H3')}
      <span style={{ width: 1, background: 'var(--border)', margin: '0 0.25rem' }} />
      {btn(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), 'B', 'Bold')}
      {btn(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), 'I', 'Italic')}
      {btn(editor.isActive('strike'), () => editor.chain().focus().toggleStrike().run(), 'S̶', 'Strikethrough')}
      <span style={{ width: 1, background: 'var(--border)', margin: '0 0.25rem' }} />
      {btn(editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), '• List')}
      {btn(editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), '1. List')}
      {btn(editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run(), '" Quote')}
      <span style={{ width: 1, background: 'var(--border)', margin: '0 0.25rem' }} />
      {btn(editor.isActive('link'), addLink, '🔗', 'Add link')}
      {btn(false, addImage, '🖼️', 'Add image')}
      <span style={{ width: 1, background: 'var(--border)', margin: '0 0.25rem' }} />
      {btn(false, () => editor.chain().focus().setHorizontalRule().run(), '—', 'Horizontal rule')}
      {btn(editor.isActive('codeBlock'), () => editor.chain().focus().toggleCodeBlock().run(), '<>', 'Code block')}
    </div>
  )
}

export default function RichTextEditor({ content, onChange, placeholder = 'Write your article...' }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Link.configure({ openOnClick: false, HTMLAttributes: { target: '_blank' } }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: content || '',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  // Sync external content changes (e.g., loading an article to edit)
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content || '')
    }
  }, [content, editor])

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius, 6px)', overflow: 'hidden' }}>
      <MenuBar editor={editor} />
      <EditorContent
        editor={editor}
        style={{ minHeight: 300, padding: '1rem', fontSize: '0.9rem', lineHeight: 1.7 }}
      />
      <style>{`
        .tiptap { outline: none; }
        .tiptap h2 { font-size: 1.4rem; font-weight: 700; margin: 1rem 0 0.5rem; }
        .tiptap h3 { font-size: 1.15rem; font-weight: 600; margin: 0.8rem 0 0.4rem; }
        .tiptap p { margin: 0.5rem 0; }
        .tiptap ul, .tiptap ol { padding-left: 1.5rem; margin: 0.5rem 0; }
        .tiptap li { margin: 0.25rem 0; }
        .tiptap blockquote { border-left: 3px solid var(--border); padding-left: 1rem; color: var(--text-muted); margin: 0.75rem 0; }
        .tiptap a { color: var(--blue, #2563eb); text-decoration: underline; }
        .tiptap img { max-width: 100%; border-radius: 6px; margin: 0.75rem 0; }
        .tiptap code { background: var(--gray-50, #f3f4f6); padding: 0.15rem 0.4rem; border-radius: 3px; font-size: 0.85em; }
        .tiptap pre { background: #1e293b; color: #e2e8f0; padding: 1rem; border-radius: 6px; overflow-x: auto; margin: 0.75rem 0; }
        .tiptap hr { border: none; border-top: 1px solid var(--border); margin: 1.5rem 0; }
        .tiptap p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: var(--text-muted); pointer-events: none; float: left; height: 0; }
      `}</style>
    </div>
  )
}
