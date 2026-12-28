"use client";

import { useEffect, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { AlignCenter, AlignLeft, AlignRight, Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Redo2, Underline as UnderlineIcon, Undo2, Unlink2 } from "lucide-react";

type Props = { value: string; onChange: (html: string) => void; disabled?: boolean };

export default function LegalRichTextEditor({ value, onChange, disabled = false }: Props) {
  const editor = useEditor({
    extensions: [StarterKit, Underline, TextAlign.configure({ types: ["heading", "paragraph"] })],
    content: value || "<p></p>",
    editable: !disabled,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: { attributes: { class: "legal-tiptap min-h-[330px] px-5 py-5 text-sm leading-7 text-slate-800 focus:outline-none" } },
  });

  useEffect(() => { editor?.setEditable(!disabled); }, [editor, disabled]);
  useEffect(() => {
    if (!editor) return;
    const next = value || "<p></p>";
    if (editor.getHTML() !== next) editor.commands.setContent(next, { emitUpdate: false });
  }, [editor, value]);

  const tool = (title: string, icon: ReactNode, action: () => void, active = false, enabled = true) => (
    <button key={title} type="button" title={title} aria-label={title} onClick={action} disabled={!editor || disabled || !enabled}
      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${active ? "border-[#143b60] bg-[#143b60] text-white" : "border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-100"}`}>
      {icon}
    </button>
  );

  const setLink = () => {
    if (!editor) return;
    const current = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter HTTPS website URL", current || "https://");
    if (url === null) return;
    const next = url.trim();
    if (!next) return void editor.chain().focus().unsetLink().run();
    if (!/^https:\/\/[^\s]+$/i.test(next)) return void window.alert("Use a valid HTTPS link.");
    editor.chain().focus().extendMarkRange("link").setLink({ href: next }).run();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50/80 px-2 py-2 sm:px-3">
        {tool("Bold", <Bold size={16}/>, () => editor?.chain().focus().toggleBold().run(), !!editor?.isActive("bold"))}
        {tool("Italic", <Italic size={16}/>, () => editor?.chain().focus().toggleItalic().run(), !!editor?.isActive("italic"))}
        {tool("Underline", <UnderlineIcon size={16}/>, () => editor?.chain().focus().toggleUnderline().run(), !!editor?.isActive("underline"))}
        <span className="mx-1 h-5 w-px bg-slate-200"/>
        {tool("Heading 2", <><Heading2 size={17}/></>, () => editor?.chain().focus().toggleHeading({level:2}).run(), !!editor?.isActive("heading",{level:2}))}
        {tool("Heading 3", <Heading3 size={17}/>, () => editor?.chain().focus().toggleHeading({level:3}).run(), !!editor?.isActive("heading",{level:3}))}
        {tool("Bullet List", <List size={16}/>, () => editor?.chain().focus().toggleBulletList().run(), !!editor?.isActive("bulletList"))}
        {tool("Numbered List", <ListOrdered size={16}/>, () => editor?.chain().focus().toggleOrderedList().run(), !!editor?.isActive("orderedList"))}
        <span className="mx-1 h-5 w-px bg-slate-200"/>
        {tool("Align Left", <AlignLeft size={16}/>, () => editor?.chain().focus().setTextAlign("left").run(), !!editor?.isActive({textAlign:"left"}))}
        {tool("Align Center", <AlignCenter size={16}/>, () => editor?.chain().focus().setTextAlign("center").run(), !!editor?.isActive({textAlign:"center"}))}
        {tool("Align Right", <AlignRight size={16}/>, () => editor?.chain().focus().setTextAlign("right").run(), !!editor?.isActive({textAlign:"right"}))}
        <span className="mx-1 h-5 w-px bg-slate-200"/>
        {tool("Insert Link", <Link2 size={16}/>, setLink, !!editor?.isActive("link"))}
        {tool("Remove Link", <Unlink2 size={16}/>, () => editor?.chain().focus().unsetLink().run(), false, !!editor?.isActive("link"))}
        {tool("Undo", <Undo2 size={16}/>, () => editor?.chain().focus().undo().run(), false, !!editor?.can().undo())}
        {tool("Redo", <Redo2 size={16}/>, () => editor?.chain().focus().redo().run(), false, !!editor?.can().redo())}
      </div>
      <EditorContent editor={editor}/>
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500"><span>Rich text · Formatting is saved as HTML</span><span>Privacy · Terms · Refund</span></div>
      <style jsx global>{`
        .legal-tiptap h2 {font-weight:750;font-size:1.35rem;line-height:1.5;margin:1.1rem 0 .6rem;color:#142b49}
        .legal-tiptap h3 {font-weight:700;font-size:1.1rem;line-height:1.5;margin:1rem 0 .5rem;color:#142b49}
        .legal-tiptap p {margin:.45rem 0}
        .legal-tiptap ul {list-style:disc;padding-left:1.5rem;margin:.7rem 0}
        .legal-tiptap ol {list-style:decimal;padding-left:1.5rem;margin:.7rem 0}
        .legal-tiptap li {margin:.25rem 0}
        .legal-tiptap blockquote {border-left:3px solid #b28a4a;padding-left:1rem;color:#64748b;margin:1rem 0}
        .legal-tiptap a {color:#1d4ed8;text-decoration:underline}
        .legal-tiptap:empty:before {content:'Write policy here...';color:#94a3b8}
      `}</style>
    </div>
  );
}
