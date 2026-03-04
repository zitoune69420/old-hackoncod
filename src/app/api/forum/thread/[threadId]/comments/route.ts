import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSupabaseClient } from "@/lib/supabase";

// Table comment : id, user_id, thread_id, message, created_at, updated_at, parent_id (optionnel)
// Pour les réponses, ajouter en base : ALTER TABLE public.comment ADD COLUMN parent_id text;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await params;

  if (!threadId) {
    return NextResponse.json({ error: "Missing threadId" }, { status: 400 });
  }

  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("comment")
      .select("id, user_id, thread_id, message, created_at, parent_id")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching comments:", error);
      return NextResponse.json(
        { error: "Failed to load comments" },
        { status: 500 }
      );
    }

    const comments = (data || []).map((c: any) => ({
      id: c.id,
      user_id: c.user_id,
      content: c.message,
      created_at: c.created_at,
      parent_id: c.parent_id ?? null,
    }));

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("Error fetching thread comments:", error);
    return NextResponse.json(
      { error: "Unexpected error while loading comments" },
      { status: 500 }
    );
  }
}

export async function POST(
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

  let body: { content?: string; parent_id?: string | null } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawContent = (body.content ?? "").toString();
  const content = rawContent.trim();
  const parentId = body.parent_id ? String(body.parent_id).trim() || null : null;

  if (!content) {
    return NextResponse.json(
      { error: "Content cannot be empty" },
      { status: 400 }
    );
  }

  if (content.length > 4000) {
    return NextResponse.json(
      { error: "Content is too long (max 4000 characters)" },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseClient();

    const { data: thread, error: threadError } = await supabase
      .from("thread")
      .select("id")
      .eq("id", threadId)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    if (parentId) {
      const { data: parent, error: parentError } = await supabase
        .from("comment")
        .select("id, thread_id")
        .eq("id", parentId)
        .single();
      if (parentError || !parent || parent.thread_id !== threadId) {
        return NextResponse.json({ error: "Parent comment not found" }, { status: 400 });
      }
    }

    const commentId = randomUUID();

    const insertPayload: Record<string, unknown> = {
      id: commentId,
      thread_id: threadId,
      user_id: session.user.id,
      message: content,
    };
    if (parentId !== null) {
      insertPayload.parent_id = parentId;
    }

    const { data, error } = await supabase
      .from("comment")
      .insert(insertPayload)
      .select("id, user_id, message, created_at, parent_id")
      .single();

    if (error) {
      console.error("Error inserting comment:", error);
      const message = error.message || "Failed to add comment";
      const details = (error as { details?: string }).details;
      return NextResponse.json(
        { error: message, details: details || undefined },
        { status: 500 }
      );
    }

    const comment = {
      id: data.id,
      user_id: data.user_id,
      content: data.message,
      created_at: data.created_at,
      parent_id: data.parent_id ?? null,
    };

    return NextResponse.json({ comment });
  } catch (error: unknown) {
    console.error("Error adding thread comment:", error);
    const message = error instanceof Error ? error.message : "Unexpected error while adding comment";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

