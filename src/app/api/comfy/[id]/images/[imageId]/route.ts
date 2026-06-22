import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  const { imageId } = await params;
  const body = await req.json();
  const { data, error } = await supabase
    .from("comfy_model_images")
    .update(body)
    .eq("id", imageId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  const { imageId } = await params;
  const { data: img } = await supabase
    .from("comfy_model_images")
    .select("storage_path")
    .eq("id", imageId)
    .single();
  if (img?.storage_path) {
    await supabase.storage.from("prompt-images").remove([img.storage_path]);
  }
  const { error } = await supabase.from("comfy_model_images").delete().eq("id", imageId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
