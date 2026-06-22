"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/copy-button";
import { supabase } from "@/lib/supabase";
import type { PromptWithImages } from "@/types/database";
import { Star, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { AI_TOOLS } from "@/lib/tools";

function getImageUrl(path: string) {
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<PromptWithImages[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTool, setSelectedTool] = useState("");
  const [showFav, setShowFav] = useState(false);
  const router = useRouter();

  const fetchPrompts = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (selectedTool) params.set("tool", selectedTool);
    if (showFav) params.set("favorite", "true");
    const res = await fetch(`/api/prompts?${params}`);
    const data = await res.json();
    setPrompts(Array.isArray(data) ? data : []);
  }, [search, selectedTool, showFav]);

  useEffect(() => {
    const t = setTimeout(fetchPrompts, 200);
    return () => clearTimeout(t);
  }, [fetchPrompts]);

  const toggleFavorite = async (e: React.MouseEvent, p: PromptWithImages) => {
    e.preventDefault();
    await fetch(`/api/prompts/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_favorite: !p.is_favorite }),
    });
    setPrompts((prev) =>
      prev.map((x) => x.id === p.id ? { ...x, is_favorite: !x.is_favorite } : x)
    );
  };

  const deletePrompt = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (!confirm("정말 삭제하시겠습니까?")) return;
    await fetch(`/api/prompts/${id}`, { method: "DELETE" });
    setPrompts((prev) => prev.filter((x) => x.id !== id));
    toast.success("삭제되었습니다");
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">프롬프트 갤러리</h1>
          <p className="text-muted-foreground text-sm mt-1">{prompts.length}개의 프롬프트</p>
        </div>
        <Link href="/prompts/new" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="w-4 h-4 mr-1.5" />새 프롬프트
        </Link>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="프롬프트 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <Button
            variant={showFav ? "default" : "outline"}
            size="sm"
            onClick={() => setShowFav(!showFav)}
          >
            <Star className="w-3.5 h-3.5 mr-1" />즐겨찾기
          </Button>
          <Button
            variant={selectedTool === "" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedTool("")}
          >
            전체
          </Button>
          {AI_TOOLS.map((t) => (
            <Button
              key={t}
              variant={selectedTool === t ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedTool(selectedTool === t ? "" : t)}
              className="capitalize"
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      {prompts.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
          <p className="mb-3">프롬프트가 없습니다</p>
          <Link href="/prompts/new" className={cn(buttonVariants({ variant: "outline" }))}>
            첫 번째 프롬프트 추가하기
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {prompts.map((p) => {
            const firstImg = p.images?.[0];
            const imgUrl = firstImg ? getImageUrl(firstImg.storage_path) : null;
            return (
              <div
                key={p.id}
                className="group border border-border rounded-lg overflow-hidden hover:border-primary/40 transition-colors cursor-pointer"
                onClick={() => router.push(`/prompts/${p.id}`)}
              >
                <div className="aspect-square bg-muted relative overflow-hidden">
                  {imgUrl ? (
                    <Image
                      src={imgUrl}
                      alt=""
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      이미지 없음
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => toggleFavorite(e, p)}
                      className="bg-black/60 text-white rounded-full p-1 hover:bg-black/80"
                    >
                      <Star className={`w-3 h-3 ${p.is_favorite ? "fill-yellow-400 text-yellow-400" : ""}`} />
                    </button>
                    <button
                      onClick={(e) => deletePrompt(e, p.id)}
                      className="bg-black/60 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  {p.positive_prompt && (
                    <div
                      className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CopyButton text={p.positive_prompt} size="sm" className="bg-black/60 text-white border-0 hover:bg-black/80 text-xs h-7" />
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-sm font-medium truncate">{p.title || "제목 없음"}</p>
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {p.tool && <Badge variant="secondary" className="text-xs py-0">{p.tool}</Badge>}
                    {p.tags?.slice(0, 2).map((t) => (
                      <Badge key={t} variant="outline" className="text-xs py-0">{t}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
