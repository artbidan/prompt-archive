"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import type { ComfyModel, ComfyModelEntry, ComfyModelImage } from "@/types/database";

// ─── 상수 ────────────────────────────────────────────────────────────────────

const CATEGORIES = ["Checkpoint", "LoRA", "VAE", "Sampler", "ControlNet", "기타"];

const PRESET_COLORS = [
  "#6366f1", "#a855f7", "#3b82f6", "#10b981",
  "#f43f5e", "#f97316", "#f59e0b", "#64748b",
  "#ec4899", "#14b8a6", "#84cc16", "#ef4444",
];

type SaveStatus = "idle" | "saving" | "saved";

function getImageUrl(path: string) {
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

// 아무 hex 색상에서 배지 스타일 계산
function badgeStyle(color: string): { backgroundColor: string; color: string; border: string } {
  return {
    backgroundColor: color + "1a",  // ~10% opacity
    color: color,
    border: `1px solid ${color}33`, // ~20% opacity
  };
}

// ─── 모델 행 컴포넌트 ─────────────────────────────────────────────────────────

function ModelEntryRow({
  entry,
  onUpdate,
  onDelete,
}: {
  entry: ComfyModelEntry;
  onUpdate: (patch: Partial<ComfyModelEntry>) => void;
  onDelete: () => void;
}) {
  const colorInputRef = useRef<HTMLInputElement>(null);
  const colorBtnRef = useRef<HTMLButtonElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCoords, setPickerCoords] = useState({ top: 0, left: 0 });
  const pickerRef = useRef<HTMLDivElement>(null);

  function openPicker() {
    const rect = colorBtnRef.current?.getBoundingClientRect();
    if (rect) {
      setPickerCoords({
        top: rect.bottom + 6,
        left: Math.min(rect.left, window.innerWidth - 184),
      });
    }
    setPickerOpen((v) => !v);
  }

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.id });

  const dragStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
    position: isDragging ? "relative" : undefined,
  };

  // 팝오버 외부 클릭 닫기
  useEffect(() => {
    if (!pickerOpen) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [pickerOpen]);

  // ── 그룹 헤더 행 ──────────────────────────────────────────────────────────
  if (entry.type === "group") {
    return (
      <div
        ref={setNodeRef}
        style={dragStyle}
        className="group flex items-center gap-1 px-2 py-1.5 bg-muted/40"
      >
        {/* 드래그 핸들 */}
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors shrink-0 touch-none"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <span className="text-[9px] text-muted-foreground/40 shrink-0">▸</span>
        <input
          value={entry.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="그룹 이름 입력..."
          className="flex-1 bg-transparent outline-none text-xs font-semibold text-muted-foreground placeholder:text-muted-foreground/30 border-b border-transparent focus:border-border transition-colors py-0.5"
        />
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  // ── 모델 엔트리 행 ────────────────────────────────────────────────────────
  return (
    <div
      ref={setNodeRef}
      style={dragStyle}
      className="group flex items-stretch min-h-[40px] bg-background"
    >
      {/* 드래그 핸들 */}
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing px-1.5 text-muted-foreground/20 hover:text-muted-foreground/50 transition-colors shrink-0 touch-none flex items-center"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      {/* 왼쪽: 컬러 + 모델명 */}
      <div className="w-48 shrink-0 pr-3 py-2.5 border-r border-border flex items-center gap-2">
        {/* 컬러 피커 */}
        <div className="relative shrink-0">
          <button
            ref={colorBtnRef}
            onClick={openPicker}
            className="w-4 h-4 rounded-sm hover:opacity-80 transition-opacity ring-1 ring-border/50"
            style={{ backgroundColor: entry.color }}
          />
          {pickerOpen && (
            <div
              ref={pickerRef}
              style={{ position: "fixed", top: pickerCoords.top, left: pickerCoords.left }}
              className="z-[9999] bg-popover border border-border rounded-xl shadow-lg p-3 w-[176px] space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-md shrink-0 ring-1 ring-border cursor-pointer overflow-hidden"
                  style={{ backgroundColor: entry.color }}
                  onClick={() => colorInputRef.current?.click()}
                >
                  <input
                    ref={colorInputRef}
                    type="color"
                    value={entry.color}
                    onChange={(e) => onUpdate({ color: e.target.value })}
                    className="opacity-0 w-full h-full cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={entry.color}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onUpdate({ color: v });
                  }}
                  className="flex-1 text-xs font-mono border border-border rounded px-2 py-1 bg-background outline-none focus:ring-1 focus:ring-primary/50 uppercase"
                  maxLength={7}
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => { onUpdate({ color: c }); setPickerOpen(false); }}
                    className="w-5 h-5 rounded-sm hover:scale-110 transition-transform ring-1 ring-border/30"
                    style={{
                      backgroundColor: c,
                      outline: entry.color === c ? `2px solid ${c}` : undefined,
                      outlineOffset: entry.color === c ? "2px" : undefined,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 모델명 배지 */}
        <span
          className="text-xs font-medium rounded-md px-1.5 py-0.5 flex-1 min-w-0"
          style={badgeStyle(entry.color)}
        >
          <input
            value={entry.name}
            onChange={(e) => onUpdate({ name: e.target.value })}
            placeholder="모델명..."
            className="bg-transparent border-none outline-none w-full font-medium"
            style={{ color: entry.color }}
          />
        </span>
      </div>

      {/* 오른쪽: 역할 */}
      <div className="flex-1 px-3 py-2.5 flex items-center">
        <input
          value={entry.role}
          onChange={(e) => onUpdate({ role: e.target.value })}
          placeholder="역할, 파라미터, 특이사항..."
          className="w-full text-xs text-foreground/80 bg-transparent border-none outline-none placeholder:text-muted-foreground/30"
        />
      </div>

      {/* 삭제 */}
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 text-muted-foreground hover:text-destructive shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── 메인 페이지 ──────────────────────────────────────────────────────────────

export default function ComfyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [model, setModel] = useState<ComfyModel | null>(null);
  const [images, setImages] = useState<ComfyModelImage[]>([]);
  const [loading, setLoading] = useState(true);

  // 편집 필드
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [modelEntries, setModelEntries] = useState<ComfyModelEntry[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  // UI 상태
  const [headerPickerOpen, setHeaderPickerOpen] = useState(false);
  const headerColorInputRef = useRef<HTMLInputElement>(null);
  const headerPickerRef = useRef<HTMLDivElement>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editingCaption, setEditingCaption] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // dnd-kit 센서
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // 헤더 팔레트 외부 클릭 닫기
  useEffect(() => {
    if (!headerPickerOpen) return;
    const handler = (e: MouseEvent) => {
      if (headerPickerRef.current && !headerPickerRef.current.contains(e.target as Node)) {
        setHeaderPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [headerPickerOpen]);

  // ── 데이터 로드 ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetch(`/api/comfy/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.id) {
          setModel(data);
          setName(data.name ?? "");
          setColor(data.color ?? "#6366f1");
          setCategory(data.category ?? "");
          setDescription(data.description ?? "");
          const entries: ComfyModelEntry[] = Array.isArray(data.models_used)
            ? data.models_used.map((e: ComfyModelEntry) => ({ ...e, type: e.type ?? "entry" }))
            : [];
          setModelEntries(entries);
          setTags(data.tags ?? []);
          const imgs: ComfyModelImage[] = data.comfy_model_images ?? [];
          setImages(imgs.sort((a, b) => a.sort_order - b.sort_order));
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  // ── 자동 저장 ────────────────────────────────────────────────────────────

  const scheduleSave = useCallback(
    (patch: Partial<ComfyModel>) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setSaveStatus("saving");
      saveTimerRef.current = setTimeout(async () => {
        const res = await fetch(`/api/comfy/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          setSaveStatus("saved");
          if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
          savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 2500);
        } else {
          setSaveStatus("idle");
        }
      }, 1500);
    },
    [id]
  );

  // ── 이미지 업로드 ────────────────────────────────────────────────────────

  const uploadAndAddImage = useCallback(
    async (file: File) => {
      setUploadingImage(true);
      try {
        const ext = file.type.split("/")[1] || "png";
        const path = `comfy/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("prompt-images")
          .upload(path, file);
        if (upErr) return;
        const res = await fetch(`/api/comfy/${id}/images`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storage_path: path, sort_order: images.length }),
        });
        if (res.ok) {
          const newImg: ComfyModelImage = await res.json();
          setImages((prev) => [...prev, newImg]);
        }
      } finally {
        setUploadingImage(false);
      }
    },
    [id, images.length]
  );

  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.items ?? [])
        .find((i) => i.type.startsWith("image/"))
        ?.getAsFile();
      if (!file) return;
      await uploadAndAddImage(file);
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [uploadAndAddImage]);

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    Array.from(e.target.files ?? []).forEach((f) => uploadAndAddImage(f));
    e.target.value = "";
  }

  useEffect(() => {
    if (!lightboxUrl) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [lightboxUrl]);

  async function deleteImage(imageId: string) {
    await fetch(`/api/comfy/${id}/images/${imageId}`, { method: "DELETE" });
    setImages((prev) => prev.filter((img) => img.id !== imageId));
  }

  async function saveCaption(imageId: string) {
    await fetch(`/api/comfy/${id}/images/${imageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caption: captionDraft }),
    });
    setImages((prev) =>
      prev.map((img) => (img.id === imageId ? { ...img, caption: captionDraft } : img))
    );
    setEditingCaption(null);
  }

  // ── 모델 엔트리 조작 ─────────────────────────────────────────────────────

  function addEntry(type: "entry" | "group") {
    const next: ComfyModelEntry[] = [
      ...modelEntries,
      {
        id: crypto.randomUUID(),
        type,
        name: "",
        color: type === "entry" ? PRESET_COLORS[modelEntries.filter(e => e.type === "entry").length % PRESET_COLORS.length] : "",
        role: "",
      },
    ];
    setModelEntries(next);
    scheduleSave({ models_used: next });
  }

  function updateEntry(entryId: string, patch: Partial<ComfyModelEntry>) {
    const next = modelEntries.map((e) => (e.id === entryId ? { ...e, ...patch } : e));
    setModelEntries(next);
    scheduleSave({ models_used: next });
  }

  function removeEntry(entryId: string) {
    const next = modelEntries.filter((e) => e.id !== entryId);
    setModelEntries(next);
    scheduleSave({ models_used: next });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = modelEntries.findIndex((e) => e.id === active.id);
    const newIndex = modelEntries.findIndex((e) => e.id === over.id);
    const next = arrayMove(modelEntries, oldIndex, newIndex);
    setModelEntries(next);
    scheduleSave({ models_used: next });
  }

  // ── 태그 ─────────────────────────────────────────────────────────────────

  function addTag(value: string) {
    const trimmed = value.trim().replace(/,$/, "");
    if (!trimmed || tags.includes(trimmed)) return;
    const next = [...tags, trimmed];
    setTags(next);
    setTagInput("");
    scheduleSave({ tags: next });
  }

  function removeTag(tag: string) {
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    scheduleSave({ tags: next });
  }

  // ─── 렌더 ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!model) {
    return (
      <div className="flex items-center justify-center h-screen text-muted-foreground text-sm">
        워크플로우를 찾을 수 없습니다.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* ── 헤더 ─────────────────────────────────────────────────────────── */}
      <div className="border-b border-border px-5 py-3 flex items-center gap-3 shrink-0 bg-background">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-muted-foreground shrink-0"
          onClick={() => router.push("/comfy")}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>

        {/* 헤더 컬러 박스 + 피커 */}
        <div ref={headerPickerRef} className="relative shrink-0">
          <button
            onClick={() => setHeaderPickerOpen((v) => !v)}
            className="w-5 h-5 rounded-sm ring-1 ring-border/50 hover:opacity-80 transition-opacity"
            style={{ backgroundColor: color }}
          />
          {headerPickerOpen && (
            <div className="absolute top-7 left-0 z-40 bg-popover border border-border rounded-xl shadow-lg p-3 w-[176px] space-y-2.5">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-md shrink-0 ring-1 ring-border cursor-pointer overflow-hidden"
                  style={{ backgroundColor: color }}
                  onClick={() => headerColorInputRef.current?.click()}
                >
                  <input
                    ref={headerColorInputRef}
                    type="color"
                    value={color}
                    onChange={(e) => {
                      setColor(e.target.value);
                      scheduleSave({ color: e.target.value });
                    }}
                    className="opacity-0 w-full h-full cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^#[0-9a-fA-F]{0,6}$/.test(v)) {
                      setColor(v);
                      if (v.length === 7) scheduleSave({ color: v });
                    }
                  }}
                  className="flex-1 text-xs font-mono border border-border rounded px-2 py-1 bg-background outline-none focus:ring-1 focus:ring-primary/50 uppercase"
                  maxLength={7}
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setHeaderPickerOpen(false);
                      scheduleSave({ color: c });
                    }}
                    className="w-5 h-5 rounded-sm hover:scale-110 transition-transform ring-1 ring-border/30"
                    style={{
                      backgroundColor: c,
                      outline: color === c ? `2px solid ${c}` : undefined,
                      outlineOffset: color === c ? "2px" : undefined,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 이름 */}
        <Input
          value={name}
          onChange={(e) => { setName(e.target.value); scheduleSave({ name: e.target.value }); }}
          className="h-8 text-base font-semibold border-transparent bg-transparent shadow-none px-1 w-52 focus-visible:border-border focus-visible:bg-background"
          placeholder="워크플로우 이름"
        />

        {/* 카테고리 */}
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); scheduleSave({ category: e.target.value }); }}
          className="h-8 text-xs border border-border rounded-md px-2 bg-background text-foreground shrink-0"
        >
          <option value="">카테고리</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {/* 태그 */}
        <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
          {tags.map((tag) => (
            <span key={tag} className="flex items-center gap-0.5 text-xs bg-muted rounded px-1.5 py-0.5 shrink-0">
              {tag}
              <button onClick={() => removeTag(tag)} className="text-muted-foreground hover:text-foreground ml-0.5">
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); }
              if (e.key === "Backspace" && !tagInput && tags.length) removeTag(tags[tags.length - 1]);
            }}
            onBlur={() => tagInput && addTag(tagInput)}
            placeholder={tags.length === 0 ? "태그..." : ""}
            className="text-xs h-6 bg-transparent border-none outline-none min-w-[60px] text-foreground placeholder:text-muted-foreground/50"
          />
        </div>

        {/* 저장 상태 */}
        <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
          {saveStatus === "saving" && <><Loader2 className="w-3 h-3 animate-spin" />저장 중...</>}
          {saveStatus === "saved" && <><Check className="w-3 h-3 text-emerald-500" /><span className="text-emerald-600">저장됨</span></>}
        </div>
      </div>

      {/* ── 바디 ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">
        {/* 메인 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">

          {/* ── 노드 캡처 이미지 ─────────────────────────────────────────── */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">노드 캡처</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground/40">Ctrl+V 붙여넣기</span>
                <label className="cursor-pointer inline-flex items-center gap-1 h-7 px-2.5 text-xs rounded-md border border-border bg-background hover:bg-accent transition-colors font-medium">
                  {uploadingImage
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <ImagePlus className="w-3 h-3" />}
                  이미지 추가
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
                </label>
              </div>
            </div>

            {images.length === 0 ? (
              <label className="cursor-pointer block">
                <div className="border-2 border-dashed border-border rounded-xl h-40 flex flex-col items-center justify-center text-muted-foreground/40 gap-2 hover:border-primary/40 transition-colors">
                  <ImagePlus className="w-7 h-7" />
                  <span className="text-xs">이미지를 붙여넣거나(Ctrl+V) 클릭해서 추가</span>
                </div>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
              </label>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {images.map((img) => (
                  <div key={img.id} className="group relative space-y-1">
                    <div className="rounded-lg overflow-hidden bg-muted border border-border aspect-video relative">
                      <img
                        src={getImageUrl(img.storage_path)}
                        alt={img.caption || "node screenshot"}
                        className="w-full h-full object-cover cursor-zoom-in"
                        onClick={() => setLightboxUrl(getImageUrl(img.storage_path))}
                      />
                      <button
                        onClick={() => deleteImage(img.id)}
                        className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {editingCaption === img.id ? (
                      <div className="flex gap-1">
                        <Input
                          autoFocus
                          value={captionDraft}
                          onChange={(e) => setCaptionDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveCaption(img.id);
                            if (e.key === "Escape") setEditingCaption(null);
                          }}
                          className="h-6 text-xs"
                          placeholder="메모..."
                        />
                        <Button size="sm" className="h-6 px-2" onClick={() => saveCaption(img.id)}>
                          <Check className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setEditingCaption(img.id); setCaptionDraft(img.caption || ""); }}
                        className="text-left w-full text-[10px] text-muted-foreground/50 hover:text-muted-foreground truncate"
                      >
                        {img.caption || "메모 추가..."}
                      </button>
                    )}
                  </div>
                ))}
                <label className="cursor-pointer">
                  <div className="aspect-video rounded-lg border-2 border-dashed border-border flex items-center justify-center hover:border-primary/40 transition-colors">
                    {uploadingImage
                      ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      : <ImagePlus className="w-5 h-5 text-muted-foreground/30" />}
                  </div>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
                </label>
              </div>
            )}
          </section>

          {/* ── 사용 모델 ────────────────────────────────────────────────── */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">사용 모델</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-muted-foreground"
                  onClick={() => addEntry("group")}
                >
                  <Plus className="w-3 h-3 mr-1" />그룹
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => addEntry("entry")}
                >
                  <Plus className="w-3 h-3 mr-1" />모델
                </Button>
              </div>
            </div>

            {modelEntries.length === 0 ? (
              <div className="flex gap-2">
                <button
                  onClick={() => addEntry("entry")}
                  className="flex-1 border-2 border-dashed border-border rounded-lg py-6 text-xs text-muted-foreground/40 hover:border-primary/40 hover:text-muted-foreground/60 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />모델 추가
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-border overflow-hidden divide-y divide-border">
                {/* 컬럼 헤더 */}
                <div className="flex items-center bg-muted/30 border-b border-border">
                  <div className="w-10 shrink-0" />
                  <div className="w-48 shrink-0 px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60 border-r border-border">
                    모델
                  </div>
                  <div className="flex-1 px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground/60">
                    역할 / 파라미터
                  </div>
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={modelEntries.map((e) => e.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {modelEntries.map((entry) => (
                      <ModelEntryRow
                        key={entry.id}
                        entry={entry}
                        onUpdate={(patch) => updateEntry(entry.id, patch)}
                        onDelete={() => removeEntry(entry.id)}
                      />
                    ))}
                  </SortableContext>
                </DndContext>

                <button
                  onClick={() => addEntry("entry")}
                  className="w-full py-2 text-[11px] text-muted-foreground/40 hover:text-muted-foreground hover:bg-muted/30 transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3" />행 추가
                </button>
              </div>
            )}
          </section>

          {/* ── 메모 ─────────────────────────────────────────────────────── */}
          <section className="pb-6">
            <div className="mb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">메모</span>
            </div>
            <Textarea
              value={description}
              onChange={(e) => { setDescription(e.target.value); scheduleSave({ description: e.target.value }); }}
              placeholder="워크플로우 관련 메모, 팁, 주의사항..."
              className="text-sm resize-none min-h-[120px]"
            />
          </section>
        </div>

        {/* 사이드바 */}
        <div className="w-52 shrink-0 border-l border-border overflow-y-auto px-4 py-5 space-y-5">
          <section className="space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block">Info</span>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>이미지</span>
                <span className="text-foreground">{images.length}장</span>
              </div>
              <div className="flex justify-between">
                <span>모델</span>
                <span className="text-foreground">{modelEntries.filter(e => e.type === "entry").length}개</span>
              </div>
              <div className="flex justify-between">
                <span>생성일</span>
                <span className="text-foreground">
                  {model.created_at ? new Date(model.created_at).toLocaleDateString("ko-KR") : "—"}
                </span>
              </div>
            </div>
          </section>

          <section>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 text-xs"
              onClick={async () => {
                if (!confirm("이 워크플로우를 삭제하시겠어요?")) return;
                await fetch(`/api/comfy/${id}`, { method: "DELETE" });
                router.push("/comfy");
              }}
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />삭제
            </Button>
          </section>
        </div>
      </div>

      {/* ── 라이트박스 ────────────────────────────────────────────────────── */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="확대 이미지"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
