import { NextRequest, NextResponse } from "next/server";

const LOOKUP_BASE = "https://discord-lookup-api-beta-ten.vercel.app/v1/user";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id || !/^\d{17,20}$/.test(id)) {
    return NextResponse.json({ error: "Invalid Discord ID" }, { status: 400 });
  }

  try {
    const res = await fetch(`${LOOKUP_BASE}/${id}`, {
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const data = await res.json();

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Lookup failed" }, { status: 502 });
  }
}
