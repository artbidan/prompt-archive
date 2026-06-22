"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import type { ComfyModelWithImages } from "@/types/database";


const CATEGORIES = ["Checkpoint", "LoRA", "VAE", "Sampler", "기타"];

function getImageUrl(path: string) {
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

export default function ComfyPage() {
  const router = useRouter();
  const [models, setModels] = useState<ComfyModelWithImages[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const newInputRef = useRef<HTMLInputElement>(null);

  const fetchModels = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (category) params.set("category", category);
    const res = await fetch(`/api/comfy?${params}`);
    const data = await res.json();
    setModels(Array.isArray(data) ? data : []);
  }, [search, category]);

  useEffect(() => {
    const t = setTimeout(fetchModels, 200);
    return () => clearTimeout(t);
  }, [fetchModels]);

  useEffect(() => {
    if (creating) setTimeout(() => newInputRef.current?.focus(), 50);
  }, [creating]);

  async function createModel() {
    if (!newName.trim()) return;
    const res = await fetch("/api/comfy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/comfy/${data.id}`);
    }
  }

  async function deleteModel(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("이 모델을 삭제하시겠어요?")) return;
    await fetch(`/api/comfy/${id}`, { method: "DELETE" });
    setModels((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="flex flex-col h-screen">
      {/* 헤더 */}
      <div className="border-b border-border px-6 py-4 flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-2 mr-2">
          <Boxes className="w-5 h-5 text-muted-foreground" />
          <h1 className="text-lg font-semibold">ComfyUI 모델</h1>
        </div>
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="모델 검색..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant={category === "" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs"
            onClick={() => setCategory("")}
          >
            전체
          </Button>
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              variant={category === c ? "secondary" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setCategory(category === c ? "" : c)}
            >
              {c}
            </Button>
          ))}
        </div>
        <div className="ml-auto">
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" />새 모델
          </Button>
        </div>
      </div>

      {/* 인라인 생성 폼 */}
      {creating && (
        <div className="border-b border-border px-6 py-3 flex items-center gap-2 bg-muted/30 shrink-0">
          <Input
            ref={newInputRef}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") createModel();
              if (e.key === "Escape") { setCreating(false); setNewName(""); }
            }}
            placeholder="모델 이름 입력 후 Enter..."
            className="max-w-xs h-8 text-sm"
          />
          <Button size="sm" onClick={createModel} disabled={!newName.trim()}>
            만들기
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => { setCreating(false); setNewName(""); }}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      {/* 모델 그리드 */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {models.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground gap-3">
            <Boxes className="w-10 h-10 opacity-30" />
            <p className="text-sm">등록된 모델이 없습니다</p>
            <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />첫 모델 추가
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {models.map((model) => {
              const thumb = model.comfy_model_images?.sort((a, b) => a.sort_order - b.sort_order)[0];
              return (
                <div
                  key={model.id}
                  onClick={() => router.push(`/comfy/${model.id}`)}
                  className="group relative border border-border rounded-lg overflow-hidden cursor-pointer hover:border-primary/50 transition-colors bg-card"
                >
                  {/* 썸네일 */}
                  <div className="aspect-video bg-muted relative">
                    {thumb ? (
                      <img
                        src={getImageUrl(thumb.storage_path)}
                        alt={model.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Boxes className="w-8 h-8 text-muted-foreground/30" />
                      </div>
                    )}
                    {/* 삭제 버튼 */}
                    <button
                      onClick={(e) => deleteModel(e, model.id)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 hover:bg-destructive hover:text-destructive-foreground rounded p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {/* 카드 하단 */}
                  <div className="px-3 py-2.5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">{model.name}</span>
                    </div>
                    {/* 사용 모델 배지 */}
                    {model.models_used && model.models_used.filter(e => e.type !== "group").length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {model.models_used
                          .filter((e) => e.type !== "group" && e.name)
                          .slice(0, 4)
                          .map((entry) => (
                            <span
                              key={entry.id}
                              className="text-[10px] rounded-md px-1.5 py-0.5 font-medium truncate max-w-[90px]"
                              style={{
                                backgroundColor: entry.color + "1a",
                                color: entry.color,
                                border: `1px solid ${entry.color}33`,
                              }}
                            >
                              {entry.name}
                            </span>
                          ))}
                        {model.models_used.filter(e => e.type !== "group" && e.name).length > 4 && (
                          <span className="text-[10px] text-muted-foreground/50">
                            +{model.models_used.filter(e => e.type !== "group" && e.name).length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
