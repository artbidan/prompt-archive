"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TagInput } from "@/components/tag-input";
import { RichTextEditor } from "@/components/rich-text-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pin, Trash2, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Note } from "@/types/database";

const FILTER_TABS = ["전체", "교육자료", "스크립트", "기타", "즐겨찾기"];
const NOTE_CATEGORIES = ["교육자료", "스크립트", "기타"];

type SaveStatus = "idle" | "saving" | "saved";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

function categoryStyle(cat: string) {
  if (cat === "교육자료") return "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300";
  if (cat === "스크립트") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
  return "bg-muted text-muted-foreground";
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("전체");
  const [form, setForm] = useState<Partial<Note>>({});
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const fetchNotes = useCallback(async () => {
    const res = await fetch("/api/notes");
    const data = await res.json();
    setNotes(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  const filteredNotes = notes.filter((n) => {
    if (filter === "전체") return true;
    if (filter === "즐겨찾기") return n.is_pinned;
    return n.category === filter;
  });

  const doSave = useCallback(async (id: string, data: Partial<Note>) => {
    setSaveStatus("saving");
    const res = await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setNotes((prev) => prev.map((n) => n.id === id ? { ...n, ...updated } : n));
      setSaveStatus("saved");
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 2500);
    } else {
      setSaveStatus("idle");
    }
  }, []);

  const scheduleAutoSave = useCallback((id: string, data: Partial<Note>) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSaveStatus("saving");
    timerRef.current = setTimeout(() => doSave(id, data), 1500);
  }, [doSave]);

  const updateForm = useCallback((patch: Partial<Note>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (selectedId) scheduleAutoSave(selectedId, next);
      return next;
    });
  }, [selectedId, scheduleAutoSave]);

  const createNote = async () => {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "", content: "", category: "교육자료", tags: [] }),
    });
    if (res.ok) {
      const note = await res.json();
      setNotes((prev) => [note, ...prev]);
      setSelectedId(note.id);
      setForm(note);
      setSaveStatus("idle");
    }
  };

  const selectNote = (note: Note) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSelectedId(note.id);
    setForm(note);
    setSaveStatus("idle");
  };

  const deleteNote = async (id: string) => {
    if (!confirm("삭제하시겠습니까?")) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) { setSelectedId(null); setForm({}); }
    toast.success("삭제되었습니다");
  };

  const togglePin = async (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;
    const res = await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_pinned: !note.is_pinned }),
    });
    if (res.ok) setNotes((prev) => prev.map((n) => n.id === id ? { ...n, is_pinned: !n.is_pinned } : n));
  };

  return (
    <div className="flex h-screen">
      {/* Note List Panel */}
      <div className="w-56 border-r border-border flex flex-col shrink-0 bg-sidebar">
        <div className="p-3 border-b border-border">
          <Button size="sm" className="w-full" onClick={createNote}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />새 문서
          </Button>
        </div>

        <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-border">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "text-[11px] px-2 py-0.5 rounded-full transition-colors",
                filter === tab
                  ? "bg-primary text-primary-foreground font-medium"
                  : "text-muted-foreground hover:bg-accent"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredNotes.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground mt-8 px-4">문서가 없습니다</p>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => selectNote(note)}
                className={cn(
                  "px-3 py-2.5 cursor-pointer border-b border-border/50 transition-colors",
                  selectedId === note.id ? "bg-accent" : "hover:bg-accent/50"
                )}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-sm font-medium truncate leading-snug">
                    {note.title || <span className="text-muted-foreground/50 italic text-xs">제목 없음</span>}
                  </span>
                  {note.is_pinned && <Pin className="w-3 h-3 shrink-0 text-muted-foreground fill-current" />}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-sm font-medium", categoryStyle(note.category))}>
                    {note.category}
                  </span>
                  <span className="text-[10px] text-muted-foreground/60 ml-auto">{formatDate(note.updated_at)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Content Panel */}
      <div className="flex-1 overflow-y-auto bg-background">
        {!selected ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <div className="text-4xl mb-4">📝</div>
              <p className="text-sm font-medium">문서를 선택하거나 새로 만드세요</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={createNote}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />새 문서 만들기
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-12 py-10">
            {/* 상단 액션 바 */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => togglePin(selectedId!)}
                  title={selected.is_pinned ? "고정 해제" : "고정"}
                >
                  <Pin className={cn("w-4 h-4", selected.is_pinned && "fill-current")} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => deleteNote(selectedId!)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              {/* 자동저장 상태 */}
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {saveStatus === "saving" && (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>저장 중...</span>
                  </>
                )}
                {saveStatus === "saved" && (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600">저장됨</span>
                  </>
                )}
                {saveStatus === "idle" && (
                  <span className="text-muted-foreground/50">{formatDate(selected.updated_at)} 수정됨</span>
                )}
              </div>
            </div>

            {/* 제목 */}
            <input
              value={form.title ?? ""}
              onChange={(e) => updateForm({ title: e.target.value })}
              placeholder="제목 없음"
              className="w-full text-4xl font-bold bg-transparent border-none outline-none placeholder:text-muted-foreground/30 mb-4 leading-tight"
            />

            {/* 카테고리 & 태그 */}
            <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border flex-wrap">
              <Select
                value={form.category ?? "교육자료"}
                onValueChange={(v) => updateForm({ category: v ?? "교육자료" })}
              >
                <SelectTrigger className="w-28 h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NOTE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex-1 min-w-0">
                <TagInput value={form.tags ?? []} onChange={(tags) => updateForm({ tags })} />
              </div>
            </div>

            {/* 본문 (항상 편집 가능) */}
            <RichTextEditor
              key={selectedId ?? "new"}
              content={form.content ?? ""}
              onChange={(html) => updateForm({ content: html })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
