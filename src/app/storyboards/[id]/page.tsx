"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import type { Storyboard, StoryboardShot } from "@/types/database";
import {
  ArrowLeft, Plus, Trash2, GripVertical, ImagePlus, Check, Loader2, X, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SaveStatus = "idle" | "saving" | "saved";

function getImageUrl(path: string) {
  if (!path) return null;
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

// ── 컷 카드 (Sortable) ───────────────────────────────────────
function ShotCard({
  shot,
  index,
  isSelected,
  onSelect,
  onDelete,
  onImageUpload,
}: {
  shot: StoryboardShot;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onImageUpload: (file: File) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: shot.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgUrl = getImageUrl(shot.image_path);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={onSelect}
      className={cn(
        "group relative border rounded-xl overflow-hidden cursor-pointer transition-all bg-card",
        isSelected ? "border-primary ring-2 ring-primary/20 shadow-md" : "border-border hover:border-primary/40 hover:shadow-sm",
        isDragging ? "opacity-50 shadow-xl z-50" : ""
      )}
    >
      {/* 드래그 핸들 */}
      <div
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="absolute top-2 left-2 z-10 p-1 rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-opacity"
      >
        <GripVertical className="w-3 h-3" />
      </div>

      {/* 컷 번호 */}
      <div className="absolute top-2 left-8 z-10 bg-black/50 text-white text-[10px] font-bold rounded px-1.5 py-0.5">
        {String(index + 1).padStart(2, "0")}
      </div>

      {/* 삭제 버튼 */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="absolute top-2 right-2 z-10 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all"
      >
        <Trash2 className="w-3 h-3" />
      </button>

      {/* 이미지 영역 */}
      <div className="aspect-video bg-muted relative overflow-hidden">
        {imgUrl ? (
          <>
            <Image src={imgUrl} alt="" fill className="object-cover" />
            <button
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              className="absolute bottom-2 right-2 z-10 p-1 rounded bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-black/80 transition-all"
              title="이미지 변경"
            >
              <ImagePlus className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
            className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
          >
            <ImagePlus className="w-5 h-5" />
            <span className="text-xs">이미지 추가</span>
          </button>
        )}
      </div>

      {/* 카드 하단 — 단락 정보 */}
      <div className="px-2.5 pt-2 pb-2.5 space-y-1">
        {(
          [
            { label: "SHOT",     value: shot.prompt },
            { label: "ACTION",   value: shot.action },
            { label: "CAMERA",   value: shot.camera_notes },
            { label: "EFFECTS",  value: shot.effects },
            { label: "SOUND",    value: shot.sound },
            { label: "DURATION", value: shot.duration ? `${shot.duration}s` : "" },
          ] as { label: string; value: string }[]
        ).map(({ label, value }) => (
          <div key={label} className="flex items-start gap-1.5 min-h-[16px]">
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-muted-foreground/60 w-14 pt-px leading-tight">
              {label}
            </span>
            <span className="text-[11px] text-foreground/80 leading-tight line-clamp-2 break-words min-w-0">
              {value || <span className="text-muted-foreground/30">—</span>}
            </span>
          </div>
        ))}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImageUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

// ── 메인 페이지 ──────────────────────────────────────────────
export default function StoryboardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [board, setBoard] = useState<Storyboard | null>(null);
  const [shots, setShots] = useState<StoryboardShot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<StoryboardShot>>({});
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [addingShot, setAddingShot] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const [boardPrompt, setBoardPrompt] = useState("");
  const [boardSaveStatus, setBoardSaveStatus] = useState<SaveStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = shots.find((s) => s.id === selectedId) ?? null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  useEffect(() => {
    Promise.all([
      fetch(`/api/storyboards/${id}`).then((r) => r.json()),
      fetch(`/api/storyboards/${id}/shots`).then((r) => r.json()),
    ]).then(([b, s]) => {
      setBoard(b);
      setBoardPrompt(b?.description ?? "");
      if (b?.description) setPromptOpen(true);
      setShots(Array.isArray(s) ? s : []);
    });
  }, [id]);

  // 스토리보드 전체 프롬프트 자동저장
  const scheduleBoardSave = useCallback((value: string) => {
    if (boardTimerRef.current) clearTimeout(boardTimerRef.current);
    setBoardSaveStatus("saving");
    boardTimerRef.current = setTimeout(async () => {
      const res = await fetch(`/api/storyboards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: value }),
      });
      if (res.ok) {
        setBoardSaveStatus("saved");
        if (boardSavedTimerRef.current) clearTimeout(boardSavedTimerRef.current);
        boardSavedTimerRef.current = setTimeout(() => setBoardSaveStatus("idle"), 2500);
      } else {
        setBoardSaveStatus("idle");
      }
    }, 1500);
  }, [id]);

  // 자동저장
  const scheduleAutoSave = useCallback((shotId: string, patch: Partial<StoryboardShot>) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSaveStatus("saving");
    timerRef.current = setTimeout(async () => {
      const res = await fetch(`/api/storyboards/${id}/shots/${shotId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated = await res.json();
        setShots((prev) => prev.map((s) => s.id === shotId ? { ...s, ...updated } : s));
        setSaveStatus("saved");
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
        savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 2500);
      } else {
        setSaveStatus("idle");
      }
    }, 1500);
  }, [id]);

  const updateForm = (patch: Partial<StoryboardShot>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (selectedId) scheduleAutoSave(selectedId, patch);
      return next;
    });
  };

  const selectShot = (shot: StoryboardShot) => {
    setSelectedId(shot.id);
    setForm(shot);
    setSaveStatus("idle");
  };

  const addShot = async () => {
    setAddingShot(true);
    const sort_order = shots.length;
    const res = await fetch(`/api/storyboards/${id}/shots`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sort_order }),
    });
    if (res.ok) {
      const shot = await res.json();
      setShots((prev) => [...prev, shot]);
      setSelectedId(shot.id);
      setForm(shot);
      setSaveStatus("idle");
    }
    setAddingShot(false);
  };

  const deleteShot = async (shotId: string) => {
    if (!confirm("컷을 삭제하시겠습니까?")) return;
    await fetch(`/api/storyboards/${id}/shots/${shotId}`, { method: "DELETE" });
    setShots((prev) => prev.filter((s) => s.id !== shotId));
    if (selectedId === shotId) { setSelectedId(null); setForm({}); }
    toast.success("컷이 삭제되었습니다");
  };

  const uploadImage = useCallback(async (shotId: string, file: File) => {
    const ext = (file.name.split(".").pop() ?? "jpg").replace("jpeg", "jpg");
    const path = `storyboards/${Date.now()}.${ext}`;
    toast.loading("이미지 업로드 중...", { id: "img-upload" });
    const { error } = await supabase.storage.from("prompt-images").upload(path, file);
    if (error) { toast.error("이미지 업로드 실패", { id: "img-upload" }); return; }
    await fetch(`/api/storyboards/${id}/shots/${shotId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_path: path }),
    });
    setShots((prev) => prev.map((s) => s.id === shotId ? { ...s, image_path: path } : s));
    setForm((prev) => prev.storyboard_id === shotId || selectedId === shotId ? { ...prev, image_path: path } : prev);
    toast.success("이미지 업로드 완료", { id: "img-upload" });
  }, [id, selectedId]);

  // 클립보드 붙여넣기로 이미지 업로드
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (!file) continue;
          if (selectedId) {
            await uploadImage(selectedId, file);
          } else {
            toast.info("붙여넣기: 컷을 먼저 선택해주세요");
          }
          break;
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [selectedId, uploadImage]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = shots.findIndex((s) => s.id === active.id);
    const newIdx = shots.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(shots, oldIdx, newIdx);
    setShots(reordered);
    await fetch(`/api/storyboards/${id}/shots`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: reordered.map((s, i) => ({ id: s.id, sort_order: i })) }),
    });
  };

  if (!board) return <div className="p-8 text-muted-foreground">로딩 중...</div>;

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* 헤더 */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-border shrink-0 bg-background">
        <Link href="/storyboards" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-lg font-semibold flex-1 truncate">{board.title || "제목 없음"}</h1>

        {/* 자동저장 상태 */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {saveStatus === "saving" && <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>저장 중...</span></>}
          {saveStatus === "saved" && <><Check className="w-3.5 h-3.5 text-emerald-500" /><span className="text-emerald-600">저장됨</span></>}
        </div>

        <Button size="sm" onClick={addShot} disabled={addingShot}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />컷 추가
        </Button>
      </div>

      {/* 전체 프롬프트 섹션 */}
      <div className="border-b border-border bg-muted/20 shrink-0 flex flex-col min-h-0" style={{ maxHeight: promptOpen ? '40vh' : undefined }}>
        <button
          onClick={() => setPromptOpen((v) => !v)}
          className="w-full flex items-center gap-2 px-6 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
        >
          {promptOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
          <span className="font-medium text-xs uppercase tracking-wide">전체 프롬프트</span>
          {!promptOpen && boardPrompt && (
            <span className="flex-1 text-left truncate text-xs text-muted-foreground/70 ml-1">{boardPrompt}</span>
          )}
          {promptOpen && (
            <span className="ml-auto flex items-center gap-1 text-xs">
              {boardSaveStatus === "saving" && <><Loader2 className="w-3 h-3 animate-spin" />저장 중...</>}
              {boardSaveStatus === "saved" && <><Check className="w-3 h-3 text-emerald-500" /><span className="text-emerald-600">저장됨</span></>}
            </span>
          )}
        </button>
        {promptOpen && (
          <div className="px-6 pb-3 overflow-y-auto flex-1 min-h-0">
            <Textarea
              value={boardPrompt}
              onChange={(e) => {
                setBoardPrompt(e.target.value);
                scheduleBoardSave(e.target.value);
              }}
              placeholder="이 스토리보드 전체에 적용할 프롬프트, 컨셉, 공통 설정 등을 입력하세요..."
              className="text-sm resize-none font-mono w-full h-full min-h-[120px]"
            />
          </div>
        )}
      </div>

      {/* 바디 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 씬 그리드 */}
        <div className="flex-1 overflow-y-auto p-6">
          {shots.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <div className="text-5xl mb-4">🎬</div>
              <p className="font-medium mb-3">컷이 없습니다</p>
              <Button variant="outline" onClick={addShot}>
                <Plus className="w-4 h-4 mr-1.5" />첫 번째 컷 추가하기
              </Button>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={shots.map((s) => s.id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {shots.map((shot, i) => (
                    <ShotCard
                      key={shot.id}
                      shot={shot}
                      index={i}
                      isSelected={selectedId === shot.id}
                      onSelect={() => selectShot(shot)}
                      onDelete={() => deleteShot(shot.id)}
                      onImageUpload={(file) => uploadImage(shot.id, file)}
                    />
                  ))}
                  {/* 컷 추가 버튼 */}
                  <button
                    onClick={addShot}
                    className="aspect-video rounded-xl border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center gap-1.5 text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="text-xs">컷 추가</span>
                  </button>
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

        {/* 사이드 패널 */}
        {selected && (
          <div className="w-80 shrink-0 border-l border-border bg-sidebar overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-sm font-semibold">
                컷 {String(shots.findIndex((s) => s.id === selectedId) + 1).padStart(2, "0")}
              </span>
              <button onClick={() => setSelectedId(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 p-4 space-y-4">
              {/* 이미지 */}
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">이미지</label>
                {form.image_path ? (
                  <div className="relative aspect-video rounded-lg overflow-hidden border border-border group">
                    <Image src={getImageUrl(form.image_path)!} alt="" fill className="object-cover" />
                    <button
                      onClick={() => document.getElementById("side-img-input")?.click()}
                      className="absolute inset-0 bg-black/0 hover:bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <ImagePlus className="w-6 h-6 text-white" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => document.getElementById("side-img-input")?.click()}
                    className="w-full aspect-video rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground/50 hover:text-muted-foreground hover:border-primary/40 transition-colors"
                  >
                    <ImagePlus className="w-6 h-6" />
                    <span className="text-xs">클릭하여 이미지 추가</span>
                  </button>
                )}
                <input
                  id="side-img-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && selectedId) uploadImage(selectedId, file);
                    e.target.value = "";
                  }}
                />
              </div>

              {/* 제목 */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">제목</label>
                <Input
                  value={form.title ?? ""}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  placeholder="컷 제목..."
                  className="text-sm"
                />
              </div>

              {/* DURATION */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Duration</label>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.duration ?? ""}
                    onChange={(e) => updateForm({ duration: e.target.value })}
                    placeholder="0"
                    className="text-sm pr-7"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">s</span>
                </div>
              </div>

              {/* SHOT */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Shot</label>
                <Textarea
                  value={form.prompt ?? ""}
                  onChange={(e) => updateForm({ prompt: e.target.value })}
                  placeholder="이 컷의 샷 묘사 / 프롬프트..."
                  rows={3}
                  className="text-sm resize-none font-mono"
                />
              </div>

              {/* ACTION */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Action</label>
                <Textarea
                  value={form.action ?? ""}
                  onChange={(e) => updateForm({ action: e.target.value })}
                  placeholder="피사체의 움직임, 연기, 행동..."
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              {/* CAMERA */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Camera</label>
                <Textarea
                  value={form.camera_notes ?? ""}
                  onChange={(e) => updateForm({ camera_notes: e.target.value })}
                  placeholder="앵글, 무브먼트, 렌즈, 길이..."
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              {/* EFFECTS */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Effects</label>
                <Textarea
                  value={form.effects ?? ""}
                  onChange={(e) => updateForm({ effects: e.target.value })}
                  placeholder="VFX, 색보정, 필터, 전환효과..."
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              {/* SOUND */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Sound</label>
                <Textarea
                  value={form.sound ?? ""}
                  onChange={(e) => updateForm({ sound: e.target.value })}
                  placeholder="음악, 음향효과, 내레이션..."
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              {/* 삭제 */}
              <Button
                variant="destructive"
                size="sm"
                className="w-full mt-2"
                onClick={() => deleteShot(selectedId!)}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />이 컷 삭제
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
