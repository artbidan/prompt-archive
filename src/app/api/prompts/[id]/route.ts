import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
type PromptUpdate = Database["public"]["Tables"]["prompts"]["Update"];

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data, error } = await supabase
    .from("prompts")
    .select("*, images:prompt_images(id, storage_path, sort_order)")
    .eq("id", id)
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { images, ...promptData } = body as { images?: { path: string }[] } & PromptUpdate;

  const { data, error } = await supabase
    .from("prompts")
    .update(promptData as PromptUpdate)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (images !== undefined) {
    await supabase.from("prompt_images").delete().eq("prompt_id", id);
    if (images.length) {
      await supabase.from("prompt_images").insert(
        images.map((img: { path: string }, i: number) => ({
          prompt_id: id,
          storage_path: img.path,
          sort_order: i,
        }))
      );
    }
  }

  return NextResponse.json(data);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { error } = await supabase.from("prompts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
