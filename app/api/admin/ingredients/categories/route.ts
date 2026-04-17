import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createServiceClient();

    const { data: categories, error } = await supabase
      .from("ingredient_categories")
      .select("id, name, description, color")
      .order("name");

    if (error) {
      console.error("Categories fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
    }

    return NextResponse.json({ categories: categories ?? [] });
  } catch (error) {
    console.error("Categories error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
