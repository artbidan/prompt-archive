"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { TagInput } from "@/components/tag-input";
import { CopyButton } from "@/components/copy-button";
import { ImageUpload } from "@/components/image-upload";
import { supabase } from "@/lib/supabase";
import { AI_TOOLS } from "@/lib/tools";
import type { PromptWithImages } from "@/types/database";
import { toast } from "sonner";
import { ArrowLeft, Star, Pencil, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function getImageUrl(path: string) {
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

function PromptPairView({
  label,
  enValue,
  koValue,
  editing,
  onEnChange,
  onKoChange,
}: {
  label: string;
  enValue: string | null | undefined;
  koValue: string | null | undefined;
  editing: boolean;
  onEnChange?: (v: string) => void;
  onKoChange?: (v: string) => void;
}) {
  const hasContent = enValue || koValue;
  if (!hasContent && !editing) return null;

  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {/* EN */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">EN</span>
            {!editing && enValue && <CopyButton text={enValue} size="sm" />}
          </div>
          {editing ? (
            <Textarea
              value={enValue ?? ""}
              onChange={(e) => onEnChange?.(e.target.value)}
              className="font-mono text-xs resize-none"
              rows={4}
              placeholder="English..."
            />
          ) : (
            <div className="text-xs font-mono bg-muted rounded-md p-2.5 whitespace-pre-wrap break-all min-h-12">
              {enValue || <span className="text-muted-foreground/50">—</span>}
            </div>
          )}
        </div>
        {/* KO */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">KO</span>
            {!editing && koValue && <CopyButton text={koValue} size="sm" />}
          </div>
          {editing ? (
            <Textarea
              value={koValue ?? ""}
              onChange={(e) => onKoChange?.(e.target.value)}
              className="font-mono text-xs resize-none"
              rows={4}
              placeholder="한국어..."
            />
          ) : (
            <div className="text-xs font-mono bg-muted rounded-md p-2.5 whitespace-pre-wrap break-all min-h-12">
              {koValue || <span className="text-muted-foreground/50">—</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PromptDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [prompt, setPrompt] = useState<PromptWithImages | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<PromptWithImages>>({});
  const [editImages, setEditImages] = useState<{ url: string; path: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/prompts/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setPrompt(data);
        setForm(data);
        if (data.images?.[0]) {
          setSelectedImg(getImageUrl(data.images[0].storage_path));
        }
        if (data.images?.length) {
          setEditImages(data.images.map((img: { storage_path: string }) => ({
            path: img.storage_path,
            url: getImageUrl(img.storage_path),
          })));
        }
      });
  }, [id]);

  const save = async () => {
    setSaving(true);
    const res = await fetch(`/api/prompts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, images: editImages }),
    });
    if (res.ok) {
      const updated = await res.json();
      setPrompt((prev) => ({ ...prev!, ...updated }));
      setEditing(false);
      toast.success("저장되었습니다");
    } else {
      toast.error("저장에 실패했습니다");
    }
    setSaving(false);
  };

  const toggleFavorite = async () => {
    if (!prompt) return;
    const next = !prompt.is_favorite;
    await fetch(`/api/prompts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_favorite: next }),
    });
    setPrompt({ ...prompt, is_favorite: next });
  };

  if (!prompt) {
    return <div className="p-8 text-muted-foreground">로딩 중...</div>;
  }

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/prompts" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-semibold flex-1">
          {editing ? (
            <Input
              value={form.title ?? ""}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="제목"
              className="text-xl font-semibold border-0 p-0 shadow-none focus-visible:ring-0 h-auto"
            />
          ) : (
            prompt.title || "제목 없음"
          )}
        </h1>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={toggleFavorite}>
            <Star className={`w-4 h-4 ${prompt.is_favorite ? "fill-yellow-400 text-yellow-400" : ""}`} />
          </Button>
          {editing ? (
            <>
              <Button size="sm" onClick={save} disabled={saving}>
                <Check className="w-4 h-4 mr-1" />{saving ? "저장 중..." : "저장"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => { setEditing(false); setForm(prompt); setEditImages(prompt.images?.map((img) => ({ path: img.storage_path, url: getImageUrl(img.storage_path) })) ?? []); }}>
                <X className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="w-4 h-4 mr-1" />편집
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-8">
        {/* 이미지 */}
        <div className="col-span-2 space-y-3">
          {editing ? (
            <ImageUpload
              bucket="prompt-images"
              existingImages={editImages}
              onImagesChange={setEditImages}
            />
          ) : (
            <>
              {selectedImg && (
                <div className="aspect-square rounded-lg overflow-hidden border border-border relative">
                  <Image src={selectedImg} alt="" fill className="object-cover" />
                </div>
              )}
              {prompt.images?.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {prompt.images.map((img) => {
                    const url = getImageUrl(img.storage_path);
                    return (
                      <button
                        key={img.id}
                        onClick={() => setSelectedImg(url)}
                        className={`w-14 h-14 rounded-md overflow-hidden border-2 shrink-0 ${
                          selectedImg === url ? "border-primary" : "border-transparent"
                        }`}
                      >
                        <Image src={url} alt="" width={56} height={56} className="object-cover w-full h-full" />
                      </button>
                    );
                  })}
                </div>
              )}
              {(!prompt.images || prompt.images.length === 0) && (
                <div className="aspect-square rounded-lg border border-dashed border-border flex items-center justify-center text-muted-foreground text-sm">
                  이미지 없음
                </div>
              )}
            </>
          )}

          {/* 메타정보 */}
          <div className="space-y-3 pt-1">
            {editing ? (
              <Select value={form.tool ?? ""} onValueChange={(v) => setForm({ ...form, tool: v ?? "" })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="툴 선택" />
                </SelectTrigger>
                <SelectContent>
                  {AI_TOOLS.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              prompt.tool && <Badge variant="secondary">{prompt.tool}</Badge>
            )}

            {editing ? (
              <TagInput
                value={form.tags ?? []}
                onChange={(tags) => setForm({ ...form, tags })}
              />
            ) : (
              prompt.tags?.length ? (
                <div className="flex gap-1.5 flex-wrap">
                  {prompt.tags.map((t) => (
                    <Badge key={t} variant="outline">{t}</Badge>
                  ))}
                </div>
              ) : null
            )}

            {(prompt.notes || editing) && (
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">메모</span>
                {editing ? (
                  <Textarea
                    value={form.notes ?? ""}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="resize-none text-sm"
                    rows={3}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">{prompt.notes}</p>
                )}
              </div>
            )}

            <Button
              variant="destructive"
              size="sm"
              className="w-full"
              onClick={async () => {
                if (!confirm("삭제하시겠습니까?")) return;
                await fetch(`/api/prompts/${id}`, { method: "DELETE" });
                router.push("/prompts");
              }}
            >
              삭제
            </Button>
          </div>
        </div>

        {/* 프롬프트 */}
        <div className="col-span-3 space-y-5">
          <PromptPairView
            label="Positive Prompt"
            enValue={editing ? form.positive_prompt : prompt.positive_prompt}
            koValue={editing ? form.positive_prompt_ko : prompt.positive_prompt_ko}
            editing={editing}
            onEnChange={(v) => setForm({ ...form, positive_prompt: v })}
            onKoChange={(v) => setForm({ ...form, positive_prompt_ko: v })}
          />
          <PromptPairView
            label="Negative Prompt"
            enValue={editing ? form.negative_prompt : prompt.negative_prompt}
            koValue={editing ? form.negative_prompt_ko : prompt.negative_prompt_ko}
            editing={editing}
            onEnChange={(v) => setForm({ ...form, negative_prompt: v })}
            onKoChange={(v) => setForm({ ...form, negative_prompt_ko: v })}
          />
        </div>
      </div>
    </div>
  );
}
