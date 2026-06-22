"use client";

import { useEffect, useState } from "react";
import { AI_TOOLS } from "@/lib/tools";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CopyButton } from "@/components/copy-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { QuickPrompt } from "@/types/database";
import { Plus, Trash2, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";

const TOOLS = ["", ...AI_TOOLS];

function QuickPromptRow({
  qp,
  onDelete,
  onUpdate,
  onCopy,
}: {
  qp: QuickPrompt;
  onDelete: () => void;
  onUpdate: (data: Partial<QuickPrompt>) => void;
  onCopy: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ label: qp.label, content: qp.content, tool: qp.tool ?? "" });

  const save = () => {
    onUpdate({ label: form.label, content: form.content, tool: form.tool || null });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="border border-primary/40 rounded-md p-3 space-y-2">
        <Input
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          placeholder="라벨"
          className="h-8 text-sm"
        />
        <Textarea
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="font-mono text-xs resize-none"
          rows={3}
        />
        <div className="flex items-center gap-2">
          <Select value={form.tool} onValueChange={(v) => setForm({ ...form, tool: v ?? "" })}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue placeholder="툴 (선택)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">범용</SelectItem>
              {TOOLS.filter(Boolean).map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-1 ml-auto">
            <Button size="sm" onClick={save} className="h-8"><Check className="w-3.5 h-3.5" /></Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)} className="h-8"><X className="w-3.5 h-3.5" /></Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3 border border-border rounded-md px-3 py-2.5 hover:bg-accent/50 transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium">{qp.label}</span>
          {qp.tool && <Badge variant="outline" className="text-xs py-0">{qp.tool}</Badge>}
          <span className="text-xs text-muted-foreground ml-auto">{qp.usage_count}회</span>
        </div>
        <p className="text-xs text-muted-foreground font-mono line-clamp-2">{qp.content}</p>
      </div>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <CopyButton text={qp.content} size="sm" onCopied={onCopy} />
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          <Pencil className="w-3.5 h-3.5" />
        </Button>
        <Button variant="ghost" size="sm" onClick={onDelete} className="hover:text-destructive">
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

function AddQuickPromptForm({
  type,
  onAdd,
}: {
  type: "positive" | "negative";
  onAdd: (qp: QuickPrompt) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ label: "", content: "", tool: "" });
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label || !form.content) return;
    setSaving(true);
    const res = await fetch("/api/quick-prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, type, tool: form.tool || null }),
    });
    if (res.ok) {
      const data = await res.json();
      onAdd(data);
      setForm({ label: "", content: "", tool: "" });
      setOpen(false);
      toast.success("추가되었습니다");
    }
    setSaving(false);
  };

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="w-full border-dashed">
        <Plus className="w-3.5 h-3.5 mr-1" />추가
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="border border-border rounded-md p-3 space-y-2">
      <Input
        value={form.label}
        onChange={(e) => setForm({ ...form, label: e.target.value })}
        placeholder="라벨 (예: 고품질 기본)"
        className="h-8 text-sm"
        required
      />
      <Textarea
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        placeholder="프롬프트 내용..."
        className="font-mono text-xs resize-none"
        rows={3}
        required
      />
      <div className="flex items-center gap-2">
        <Select value={form.tool} onValueChange={(v) => setForm({ ...form, tool: v ?? "" })}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="툴 (선택)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">범용</SelectItem>
            {TOOLS.filter(Boolean).map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-1 ml-auto">
          <Button type="submit" size="sm" disabled={saving} className="h-8">
            {saving ? "저장 중..." : "저장"}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} className="h-8">
            취소
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function QuickPromptsPage() {
  const [prompts, setPrompts] = useState<QuickPrompt[]>([]);

  useEffect(() => {
    fetch("/api/quick-prompts")
      .then((r) => r.json())
      .then((data) => setPrompts(Array.isArray(data) ? data : []));
  }, []);

  const deletePrompt = async (id: string) => {
    if (!confirm("삭제하시겠습니까?")) return;
    await fetch(`/api/quick-prompts/${id}`, { method: "DELETE" });
    setPrompts((prev) => prev.filter((q) => q.id !== id));
    toast.success("삭제되었습니다");
  };

  const updatePrompt = async (id: string, data: Partial<QuickPrompt>) => {
    const res = await fetch(`/api/quick-prompts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setPrompts((prev) => prev.map((q) => q.id === id ? { ...q, ...updated } : q));
      toast.success("수정되었습니다");
    }
  };

  const handleCopied = async (id: string) => {
    const qp = prompts.find((q) => q.id === id);
    const newCount = (qp?.usage_count ?? 0) + 1;
    await fetch(`/api/quick-prompts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usage_count: newCount }),
    });
    setPrompts((prev) => prev.map((q) => q.id === id ? { ...q, usage_count: newCount } : q));
    toast.success("클립보드에 복사되었습니다");
  };

  const positive = prompts.filter((q) => q.type === "positive");
  const negative = prompts.filter((q) => q.type === "negative");

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">퀵 프롬프트</h1>
        <p className="text-muted-foreground text-sm mt-1">자주 사용하는 프롬프트 스니펫</p>
      </div>

      <Tabs defaultValue="positive">
        <TabsList className="mb-4">
          <TabsTrigger value="positive">Positive ({positive.length})</TabsTrigger>
          <TabsTrigger value="negative">Negative ({negative.length})</TabsTrigger>
        </TabsList>

        {(["positive", "negative"] as const).map((type) => {
          const list = type === "positive" ? positive : negative;
          return (
            <TabsContent key={type} value={type} className="space-y-2">
              {list.map((qp) => (
                <QuickPromptRow
                  key={qp.id}
                  qp={qp}
                  onDelete={() => deletePrompt(qp.id)}
                  onUpdate={(data) => updatePrompt(qp.id, data)}
                  onCopy={() => handleCopied(qp.id)}
                />
              ))}
              <AddQuickPromptForm
                type={type}
                onAdd={(qp) => setPrompts((prev) => [...prev, qp])}
              />
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
