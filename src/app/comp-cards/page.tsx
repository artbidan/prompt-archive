"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import type { CompCardWithImages } from "@/types/database";
import { Plus, Search, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function getImageUrl(path: string) {
  return supabase.storage.from("comp-card-images").getPublicUrl(path).data.publicUrl;
}

function CompCardItem({ card, onDelete }: { card: CompCardWithImages; onDelete: () => void }) {
  const [imgIdx, setImgIdx] = useState(0);
  const images = card.images ?? [];
  const currentImg = images[imgIdx] ? getImageUrl(images[imgIdx].storage_path) : null;

  return (
    <div className="group border border-border rounded-lg overflow-hidden hover:border-primary/40 transition-colors">
      <div className="aspect-[3/4] bg-muted relative overflow-hidden">
        {currentImg ? (
          <Image src={currentImg} alt={card.model_name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">이미지 없음</div>
        )}
        {images.length > 1 && (
          <>
            <button
              onClick={() => setImgIdx((i) => Math.max(0, i - 1))}
              disabled={imgIdx === 0}
              className="absolute left-1 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity disabled:hidden"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setImgIdx((i) => Math.min(images.length - 1, i + 1))}
              disabled={imgIdx === images.length - 1}
              className="absolute right-1 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity disabled:hidden"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setImgIdx(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${i === imgIdx ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
          </>
        )}
        <button
          onClick={onDelete}
          className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <div className="p-2.5">
        <p className="text-sm font-medium">{card.model_name}</p>
        {card.agency && <p className="text-xs text-muted-foreground mt-0.5">{card.agency}</p>}
        {card.tags?.length ? (
          <div className="flex gap-1 mt-1.5 flex-wrap">
            {card.tags.map((t) => (
              <Badge key={t} variant="outline" className="text-xs py-0">{t}</Badge>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function CompCardsPage() {
  const [cards, setCards] = useState<CompCardWithImages[]>([]);
  const [search, setSearch] = useState("");

  const fetchCards = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    const res = await fetch(`/api/comp-cards?${params}`);
    const data = await res.json();
    setCards(Array.isArray(data) ? data : []);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchCards, 200);
    return () => clearTimeout(t);
  }, [fetchCards]);

  const deleteCard = async (id: string) => {
    if (!confirm("삭제하시겠습니까?")) return;
    await fetch(`/api/comp-cards/${id}`, { method: "DELETE" });
    setCards((prev) => prev.filter((c) => c.id !== id));
    toast.success("삭제되었습니다");
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">모델 컴카드</h1>
          <p className="text-muted-foreground text-sm mt-1">패션 모델 레퍼런스 이미지</p>
        </div>
        <Link href="/comp-cards/new" className={cn(buttonVariants({ variant: "default" }))}>
          <Plus className="w-4 h-4 mr-1.5" />새 컴카드
        </Link>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="모델 이름 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      {cards.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground border border-dashed rounded-lg">
          <p className="mb-3">컴카드가 없습니다</p>
          <Link href="/comp-cards/new" className={cn(buttonVariants({ variant: "outline" }))}>
            첫 번째 컴카드 추가하기
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {cards.map((card) => (
            <CompCardItem
              key={card.id}
              card={card}
              onDelete={() => deleteCard(card.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
