import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import type { CompCard } from "@/types/database";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("q") || "";
  const tag = searchParams.get("tag") || "";

  let query = supabase
    .from("comp_cards")
    .select("*, images:comp_card_images(id, storage_path, sort_order)")
    .order("created_at", { ascending: false });

  if (search) query = query.ilike("model_name", `%${search}%`);
  if (tag) query = query.contains("tags", [tag]);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { images, ...cardData } = body;

  const { data, error } = await supabase
    .from("comp_cards")
    .insert(cardData)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const card = data as CompCard;

  if (images?.length) {
    await supabase.from("comp_card_images").insert(
      images.map((img: { path: string }, i: number) => ({
        comp_card_id: card.id,
        storage_path: img.path,
        sort_order: i,
      }))
    );
  }

  return NextResponse.json(card);
}
