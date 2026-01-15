import { NextResponse } from "next/server";
import { getActiveCheats } from "@/lib/database-shop";

export async function GET() {
  try {
    const products = await getActiveCheats();
    return NextResponse.json({ products });
  } catch (error) {
    console.error('Error fetching shop cheats:', error);
    return NextResponse.json({ products: [] }, { status: 500 });
  }
}
