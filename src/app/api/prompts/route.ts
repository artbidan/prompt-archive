import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("q") || "";
  const tool = searchParams.get("tool") || "";
  const tag = searchParams.get("tag") || "";
  const favorite = searchParams.get("favorite") === "true";

  let query = supabase
    .from("prompts")
    .select("*, images:prompt_images(id, storage_path, sort_order)")
    .order("created_at", { ascending: false });

  if (search) {
    query = query.or(
      `positive_prompt.ilike.%${search}%,negative_prompt.ilike.%${search}%,title.ilike.%${search}%`
    );
  }
  if (tool) query = query.eq("tool", tool);
  if (tag) query = query.contains("tags", [tag]);
  if (favorite) query = query.eq("is_favorite", true);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { images, ...promptData } = body;

  const { data: prompt, error } = await supabase
    .from("prompts")
    .insert(promptData)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (images?.length) {
    await supabase.from("prompt_images").insert(
      images.map((img: { path: string }, i: number) => ({
        prompt_id: prompt.id,
        storage_path: img.path,
        sort_order: i,
      }))
    );
  }

  return NextResponse.json(prompt);
}
