"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { TagInput } from "@/components/tag-input";
import { ImageUpload } from "@/components/image-upload";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { AI_TOOLS } from "@/lib/tools";

function PromptPair({
  label,
  enValue,
  koValue,
  onEnChange,
  onKoChange,
  enPlaceholder,
  koPlaceholder,
  rows,
}: {
  label: string;
  enValue: string;
  koValue: string;
  onEnChange: (v: string) => void;
  onKoChange: (v: string) => void;
  enPlaceholder?: string;
  koPlaceholder?: string;
  rows?: number;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">EN</span>
          <Textarea
            placeholder={enPlaceholder}
            rows={rows ?? 4}
            value={enValue}
            onChange={(e) => onEnChange(e.target.value)}
            className="font-mono text-sm resize-none"
          />
        </div>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">KO</span>
          <Textarea
            placeholder={koPlaceholder}
            rows={rows ?? 4}
            value={koValue}
            onChange={(e) => onKoChange(e.target.value)}
            className="font-mono text-sm resize-none"
          />
        </div>
      </div>
    </div>
  );
}

export default function NewPromptPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    positive_prompt: "",
    positive_prompt_ko: "",
    negative_prompt: "",
    negative_prompt_ko: "",
    tool: "",
    tags: [] as string[],
    notes: "",
  });
  const [images, setImages] = useState<{ url: string; path: string }[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.positive_prompt && !form.positive_prompt_ko && !form.negative_prompt && !form.negative_prompt_ko) {
      toast.error("프롬프트를 입력해주세요");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, images }),
    });
    if (res.ok) {
      toast.success("저장되었습니다");
      router.push("/prompts");
    } else {
      toast.error("저장에 실패했습니다");
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/prompts" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-semibold">새 프롬프트</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">제목</label>
          <Input
            placeholder="프롬프트 제목 (선택)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <PromptPair
          label="Positive Prompt"
          enValue={form.positive_prompt}
          koValue={form.positive_prompt_ko}
          onEnChange={(v) => setForm({ ...form, positive_prompt: v })}
          onKoChange={(v) => setForm({ ...form, positive_prompt_ko: v })}
          enPlaceholder="English positive prompt..."
          koPlaceholder="한국어 포지티브 프롬프트..."
          rows={5}
        />

        <PromptPair
          label="Negative Prompt"
          enValue={form.negative_prompt}
          koValue={form.negative_prompt_ko}
          onEnChange={(v) => setForm({ ...form, negative_prompt: v })}
          onKoChange={(v) => setForm({ ...form, negative_prompt_ko: v })}
          enPlaceholder="English negative prompt..."
          koPlaceholder="한국어 네거티브 프롬프트..."
          rows={3}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">AI 툴</label>
            <Select
              value={form.tool}
              onValueChange={(v) => setForm({ ...form, tool: v ?? "" })}
            >
              <SelectTrigger>
                <SelectValue placeholder="툴 선택" />
              </SelectTrigger>
              <SelectContent>
                {AI_TOOLS.map((t) => (
                  <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">태그</label>
            <TagInput
              value={form.tags}
              onChange={(tags) => setForm({ ...form, tags })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">결과 이미지</label>
          <ImageUpload
            bucket="prompt-images"
            onImagesChange={setImages}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">메모</label>
          <Textarea
            placeholder="추가 메모..."
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="resize-none"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? "저장 중..." : "저장"}
          </Button>
          <Link href="/prompts" className={cn(buttonVariants({ variant: "outline" }))}>
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}
