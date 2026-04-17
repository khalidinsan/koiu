import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

// GET recipes by variantId
export async function GET(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get("variantId");

    if (!variantId) {
      return NextResponse.json({ error: "variantId required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Get variant info with coffee name
    const { data: variant } = await supabase
      .from("coffee_variants")
      .select("id, size, price, original_price, cost_price, profit_amount, profit_percentage, coffees(id, name)")
      .eq("id", variantId)
      .single();

    // Get recipe
    const { data: recipe } = await supabase
      .from("variant_recipes")
      .select("id, name, description, serving_size, estimated_cost, profit_margin, is_active")
      .eq("variant_id", variantId)
      .single();

    let ingredients: unknown[] = [];
    if (recipe) {
      const { data: ri } = await supabase
        .from("recipe_ingredients")
        .select("id, quantity, notes, cost, ingredients(id, name, unit, cost_per_unit, current_stock)")
        .eq("recipe_id", recipe.id)
        .order("id");

      ingredients = (ri ?? []).map((item) => ({
        id: item.id,
        quantity: Number(item.quantity),
        notes: item.notes,
        cost: Number(item.cost) || 0,
        ingredient: item.ingredients,
      }));
    }

    return NextResponse.json({
      variant,
      recipe: recipe ?? null,
      ingredients,
    });
  } catch (error) {
    console.error("Recipes GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST — create recipe for variant
export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { variantId, name, description, servingSize } = await request.json();

    if (!variantId) {
      return NextResponse.json({ error: "variantId required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Check if recipe already exists
    const { data: existing } = await supabase
      .from("variant_recipes")
      .select("id")
      .eq("variant_id", variantId)
      .single();

    if (existing) {
      return NextResponse.json({ id: existing.id, existed: true });
    }

    const { data: recipe, error } = await supabase
      .from("variant_recipes")
      .insert({
        variant_id: variantId,
        name: name || "Recipe",
        description: description || null,
        serving_size: servingSize || 1,
      })
      .select("id")
      .single();

    if (error || !recipe) {
      console.error("Recipe create error:", error);
      return NextResponse.json({ error: "Failed to create recipe" }, { status: 500 });
    }

    return NextResponse.json({ id: recipe.id, existed: false });
  } catch (error) {
    console.error("Recipes POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
