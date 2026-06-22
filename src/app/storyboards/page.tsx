"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import { Plus, Clapperboard, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface StoryboardWithShots {
  id: string;
  title: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  shots: { id: string; image_path: string; sort_order: number }[];
}

function getImageUrl(path: string) {
  return supabase.storage.from("prompt-images").getPublicUrl(path).data.publicUrl;
}

export default function StoryboardsPage() {
  const router = useRouter();
  const [boards, setBoards] = useState<StoryboardWithShots[]>([]);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/storyboards")
      .then((r) => r.json())
      .then((data) => setBoards(Array.isArray(data) ? data : []));
  }, []);

  const createBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSaving(true);
    const res = await fetch("/api/storyboards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle.trim() }),
    });
    if (res.ok) {
      const board = await res.json();
      router.push(`/storyboards/${board.id}`);
    } else {
      toast.error("생성에 실패했습니다");
      setSaving(false);
    }
  };

  const deleteBoard = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("스토리보드를 삭제하시겠습니까?")) return;
    await fetch(`/api/storyboards/${id}`, { method: "DELETE" });
    setBoards((prev) => prev.filter((b) => b.id !== id));
    toast.success("삭제되었습니다");
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">스토리보드</h1>
          <p className="text-muted-foreground text-sm mt-1">{boards.length}개의 프로젝트</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="w-4 h-4 mr-1.5" />새 스토리보드
        </Button>
      </div>

      {/* 새 스토리보드 인라인 폼 */}
      {creating && (
        <form onSubmit={createBoard} className="flex gap-2 mb-6 p-4 border border-border rounded-lg bg-muted/30">
          <Input
            autoFocus
            placeholder="스토리보드 제목 입력..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={saving || !newTitle.trim()}>
            {saving ? "생성 중..." : "만들기"}
          </Button>
          <Button type="button" variant="outline" onClick={() => { setCreating(false); setNewTitle(""); }}>
            취소
          </Button>
        </form>
      )}

      {boards.length === 0 && !creating ? (
        <div className="text-center py-24 border border-dashed rounded-lg text-muted-foreground">
          <Clapperboard className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="mb-3 font-medium">스토리보드가 없습니다</p>
          <Button variant="outline" onClick={() => setCreating(true)}>
            <Plus className="w-4 h-4 mr-1.5" />첫 번째 스토리보드 만들기
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {boards.map((board) => {
            const firstShot = board.shots?.sort((a, b) => a.sort_order - b.sort_order)[0];
            const thumbUrl = firstShot?.image_path ? getImageUrl(firstShot.image_path) : null;
            return (
              <div
                key={board.id}
                className="group border border-border rounded-xl overflow-hidden hover:border-primary/40 hover:shadow-md transition-all cursor-pointer"
                onClick={() => router.push(`/storyboards/${board.id}`)}
              >
                <div className="aspect-video bg-muted relative overflow-hidden">
                  {thumbUrl ? (
                    <Image src={thumbUrl} alt="" fill className="object-cover group-hover:scale-105 transition-transform duration-200" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Clapperboard className="w-8 h-8 text-muted-foreground/30" />
                    </div>
                  )}
                  <button
                    onClick={(e) => deleteBoard(e, board.id)}
                    className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <div className="absolute bottom-2 left-2">
                    <span className="bg-black/60 text-white text-xs rounded px-1.5 py-0.5">
                      {board.shots?.length ?? 0} 컷
                    </span>
                  </div>
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm truncate">{board.title || "제목 없음"}</p>
                  {board.tags?.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {board.tags.slice(0, 3).map((t) => (
                        <Badge key={t} variant="outline" className="text-xs py-0">{t}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
