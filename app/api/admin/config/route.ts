import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createServiceClient();
    const { data, error } = await supabase
      .from("config")
      .select("*")
      .limit(1)
      .single();

    if (error) {
      console.error("Config fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Config error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { store_name, currency, admin_whatsapp, pickup_address, pickup_coordinates, pickup_map_link } = body;

    if (!store_name || !currency || !admin_whatsapp || !pickup_address || !pickup_map_link) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Get current config id
    const { data: current } = await supabase
      .from("config")
      .select("id")
      .limit(1)
      .single();

    if (!current) {
      return NextResponse.json({ error: "Config not found" }, { status: 404 });
    }

    const { error } = await supabase
      .from("config")
      .update({
        store_name,
        currency,
        admin_whatsapp,
        pickup_address,
        pickup_coordinates: pickup_coordinates || "",
        pickup_map_link,
        updated_at: new Date().toISOString(),
      })
      .eq("id", current.id);

    if (error) {
      console.error("Config update error:", error);
      return NextResponse.json({ error: "Failed to update config" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Config error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
