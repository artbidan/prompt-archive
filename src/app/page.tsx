"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import type { PromptWithImages, Note } from "@/types/database";
import { Star, Plus, BookOpen } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function getImageUrl(path: string, bucket: string) {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const [recentPrompts, setRecentPrompts] = useState<PromptWithImages[]>([]);
  const [recentNotes, setRecentNotes] = useState<Note[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/prompts").then((r) => r.json()),
      fetch("/api/notes").then((r) => r.json()),
    ]).then(([rp, notes]) => {
      setRecentPrompts(Array.isArray(rp) ? rp.slice(0, 6) : []);
      setRecentNotes(Array.isArray(notes) ? notes.slice(0, 5) : []);
    });
  }, []);

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">대시보드</h1>
        <p className="text-muted-foreground text-sm mt-1">최근 아카이브와 노트</p>
      </div>

      {/* 최근 노트 */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">최근 노트</h2>
          <Link href="/notes" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            <Plus className="w-3.5 h-3.5 mr-1" />관리
          </Link>
        </div>
        {recentNotes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-md">
            저장된 노트가 없습니다.{" "}
            <Link href="/notes" className="underline">첫 번째 노트 추가하기</Link>
          </div>
        ) : (
          <div className="space-y-1.5">
            {recentNotes.map((note) => (
              <Link
                key={note.id}
                href="/notes"
                className="group flex items-start gap-3 border border-border rounded-md px-3 py-2.5 hover:bg-accent/50 transition-colors"
              >
                <BookOpen className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-medium truncate">{note.title || "제목 없음"}</span>
                    <span className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded-sm font-medium shrink-0",
                      note.category === "교육자료" && "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
                      note.category === "스크립트" && "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
                      note.category === "기타" && "bg-muted text-muted-foreground",
                    )}>
                      {note.category}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto shrink-0">{formatDate(note.updated_at)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{note.content || "내용 없음"}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 최근 프롬프트 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">최근 프롬프트</h2>
          <Link href="/prompts" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            전체 보기
          </Link>
        </div>
        {recentPrompts.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm border border-dashed rounded-md">
            저장된 프롬프트가 없습니다.{" "}
            <Link href="/prompts/new" className="underline">첫 번째 프롬프트 추가하기</Link>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {recentPrompts.map((p) => {
              const firstImg = p.images?.[0];
              const imgUrl = firstImg ? getImageUrl(firstImg.storage_path, "prompt-images") : null;
              return (
                <Link
                  key={p.id}
                  href={`/prompts/${p.id}`}
                  className="group border border-border rounded-lg overflow-hidden hover:border-primary/40 transition-colors"
                >
                  <div className="aspect-video bg-muted relative overflow-hidden">
                    {imgUrl ? (
                      <Image src={imgUrl} alt="" fill className="object-cover group-hover:scale-105 transition-transform duration-200" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">이미지 없음</div>
                    )}
                    {p.is_favorite && (
                      <div className="absolute top-2 right-2">
                        <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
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
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
