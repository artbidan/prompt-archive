"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button, buttonVariants } from "@/components/ui/button";
import { TagInput } from "@/components/tag-input";
import { ImageUpload } from "@/components/image-upload";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export default function NewCompCardPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    model_name: "",
    agency: "",
    tags: [] as string[],
    notes: "",
  });
  const [images, setImages] = useState<{ url: string; path: string }[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.model_name) {
      toast.error("모델 이름을 입력해주세요");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/comp-cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, images }),
    });
    if (res.ok) {
      toast.success("저장되었습니다");
      router.push("/comp-cards");
    } else {
      toast.error("저장에 실패했습니다");
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/comp-cards" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-semibold">새 컴카드</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">모델 이름 *</label>
          <Input
            placeholder="모델 이름"
            value={form.model_name}
            onChange={(e) => setForm({ ...form, model_name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">에이전시</label>
          <Input
            placeholder="에이전시 / 소속"
            value={form.agency}
            onChange={(e) => setForm({ ...form, agency: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">태그</label>
          <TagInput
            value={form.tags}
            onChange={(tags) => setForm({ ...form, tags })}
            placeholder="키, 헤어컬러, 스타일 등"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">이미지</label>
          <ImageUpload
            bucket="comp-card-images"
            onImagesChange={setImages}
            maxImages={20}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">메모</label>
          <Textarea
            placeholder="추가 메모..."
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="resize-none"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? "저장 중..." : "저장"}
          </Button>
          <Link href="/comp-cards" className={cn(buttonVariants({ variant: "outline" }))}>
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}
