import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET() {
  try {
    const supabase = await createServiceClient();

    const [{ data: coffees, error: coffeesError }, { data: config, error: configError }] =
      await Promise.all([
        supabase
          .from("coffees")
          .select("*, coffee_variants(*)")
          .order("name"),
        supabase.from("config").select("*").limit(1).single(),
      ]);

    if (coffeesError) {
      console.error("Error fetching coffees:", coffeesError);
      return NextResponse.json({ error: "Failed to fetch coffees" }, { status: 500 });
    }

    if (configError) {
      console.error("Error fetching config:", configError);
    }

    return NextResponse.json({
      coffees: coffees ?? [],
      config: config
        ? {
            storeName: config.store_name,
            currency: config.currency,
            adminWhatsapp: config.admin_whatsapp,
            pickupAddress: config.pickup_address,
            pickupCoordinates: config.pickup_coordinates,
            pickupMapLink: config.pickup_map_link,
          }
        : null,
    });
  } catch (error) {
    console.error("Coffees API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
