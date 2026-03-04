import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSupabaseClient } from "@/lib/supabase";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { threadId } = await params;

  if (!threadId) {
    return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
  }

  let body: { content?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const content = (body.content ?? "").toString();

  if (!content || content.trim().length === 0) {
    return NextResponse.json(
      { error: "Content cannot be empty" },
      { status: 400 }
    );
  }

  if (content.length > 8000) {
    return NextResponse.json(
      { error: "Content is too long (max 8000 characters)" },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseClient();

    const { data: existing, error: fetchError } = await supabase
      .from("thread")
      .select("id, user_id")
      .eq("id", threadId)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    // Seul le créateur peut modifier son thread
    if (existing.user_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error: updateError } = await supabase
      .from("thread")
      .update({
        content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", threadId);

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update thread" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating thread:", error);
    return NextResponse.json(
      { error: "Unexpected error while updating thread" },
      { status: 500 }
    );
  }
}

