import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { storage_path = "", caption = "", sort_order = 0 } = body;
  const { data, error } = await supabase
    .from("comfy_model_images")
    .insert({ model_id: id, storage_path, caption, sort_order })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
