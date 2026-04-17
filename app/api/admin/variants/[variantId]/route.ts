import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ variantId: string }> }
) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { variantId } = await params;
    const supabase = await createServiceClient();

    // Get variant info
    const { data: variant, error: variantErr } = await supabase
      .from("coffee_variants")
      .select("id, size, price, cost_price, coffee_id, coffees(name)")
      .eq("id", variantId)
      .single();

    if (variantErr || !variant) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    // Get recipe with ingredients
    const { data: recipe } = await supabase
      .from("variant_recipes")
      .select("id")
      .eq("variant_id", variantId)
      .single();

    let ingredients: {
      name: string;
      quantity: number;
      unit: string;
      costPerUnit: number;
      totalCost: number;
    }[] = [];

    if (recipe) {
      const { data: recipeIngredients } = await supabase
        .from("recipe_ingredients")
        .select("quantity, ingredients(name, unit, cost_per_unit)")
        .eq("recipe_id", recipe.id);

      if (recipeIngredients) {
        ingredients = recipeIngredients.map((ri) => {
          const ing = ri.ingredients as unknown as {
            name: string;
            unit: string;
            cost_per_unit: number;
          };
          const qty = Number(ri.quantity) || 0;
          const costPerUnit = Number(ing?.cost_per_unit) || 0;
          return {
            name: ing?.name ?? "Unknown",
            quantity: qty,
            unit: ing?.unit ?? "",
            costPerUnit,
            totalCost: qty * costPerUnit,
          };
        });
      }
    }

    const totalHPP = ingredients.reduce((s, i) => s + i.totalCost, 0);
    const coffeeName = (variant.coffees as unknown as { name: string })?.name ?? "Unknown";

    return NextResponse.json({
      variantId: variant.id,
      name: `${coffeeName} — ${variant.size}`,
      price: variant.price,
      costPrice: Number(variant.cost_price) || 0,
      totalHPP,
      ingredients,
    });
  } catch (error) {
    console.error("Variant recipe error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
