"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import ImageExt from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  Bold, Italic, Strikethrough, List, ListOrdered,
  Table as TableIcon, Image as ImageIcon, Minus, Trash2, Code,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
}

export function RichTextEditor({ content, onChange }: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      ImageExt.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: "내용을 입력하세요..." }),
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  const uploadImage = useCallback(async (file: File) => {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `notes/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("prompt-images").upload(path, file);
    if (error) return;
    const { data } = supabase.storage.from("prompt-images").getPublicUrl(path);
    editor?.chain().focus().setImage({ src: data.publicUrl }).run();
  }, [editor]);

  if (!editor) return null;

  const inTable = editor.isActive("table");

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 flex-wrap mb-4 p-1.5 border border-border rounded-lg bg-muted/30 sticky top-0 z-10 backdrop-blur-sm">
        <ToolBtn active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="제목 1">H1</ToolBtn>
        <ToolBtn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="제목 2">H2</ToolBtn>
        <ToolBtn active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="제목 3">H3</ToolBtn>

        <Sep />

        <ToolBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="굵게"><Bold className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="기울임"><Italic className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} title="취소선"><Strikethrough className="w-3.5 h-3.5" /></ToolBtn>

        <Sep />

        <ToolBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="불릿 목록"><List className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="번호 목록"><ListOrdered className="w-3.5 h-3.5" /></ToolBtn>

        <Sep />

        <ToolBtn onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="표 삽입"><TableIcon className="w-3.5 h-3.5" /></ToolBtn>

        {inTable && (
          <>
            <ToolBtn onClick={() => editor.chain().focus().addRowAfter().run()} title="아래 행 추가">행+</ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().addColumnAfter().run()} title="오른쪽 열 추가">열+</ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().deleteRow().run()} title="행 삭제">행−</ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().deleteColumn().run()} title="열 삭제">열−</ToolBtn>
            <ToolBtn onClick={() => editor.chain().focus().deleteTable().run()} title="표 삭제"><Trash2 className="w-3.5 h-3.5" /></ToolBtn>
          </>
        )}

        <Sep />

        <ToolBtn active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="텍스트 박스">
          <Code className="w-3.5 h-3.5 mr-1" />박스
        </ToolBtn>

        <Sep />

        <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="구분선"><Minus className="w-3.5 h-3.5" /></ToolBtn>

        <ToolBtn onClick={() => fileInputRef.current?.click()} title="이미지 첨부"><ImageIcon className="w-3.5 h-3.5" /></ToolBtn>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadImage(file);
            e.target.value = "";
          }}
        />
      </div>

      <EditorContent editor={editor} className="tiptap-editor rich-content" />
    </div>
  );
}

function ToolBtn({
  onClick, active, title, children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        "px-1.5 py-1 rounded text-xs font-medium transition-colors min-w-[26px] flex items-center justify-center",
        active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
      )}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-border mx-0.5 shrink-0" />;
}
