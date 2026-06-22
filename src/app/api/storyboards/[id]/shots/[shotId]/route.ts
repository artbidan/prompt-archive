import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; shotId: string }> }) {
  const { shotId } = await params;
  const body = await req.json();
  const { data, error } = await supabase
    .from("storyboard_shots")
    .update(body)
    .eq("id", shotId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string; shotId: string }> }) {
  const { shotId } = await params;
  const { error } = await supabase.from("storyboard_shots").delete().eq("id", shotId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
