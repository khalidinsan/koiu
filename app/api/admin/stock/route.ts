import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function PUT(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { variantId, available } = await request.json();

    if (!variantId) {
      return NextResponse.json({ error: "variantId required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const { error } = await supabase
      .from("coffee_variants")
      .update({
        available,
        stock: available ? 100 : 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", variantId);

    if (error) {
      console.error("Stock update error:", error);
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Stock PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
