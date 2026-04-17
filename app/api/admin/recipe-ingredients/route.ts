import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

async function recalcHPP(supabase: Awaited<ReturnType<typeof createServiceClient>>, recipeId: number) {
  // Sum all recipe ingredient costs
  const { data: items } = await supabase
    .from("recipe_ingredients")
    .select("cost")
    .eq("recipe_id", recipeId);

  const totalCost = (items ?? []).reduce((s, i) => s + (Number(i.cost) || 0), 0);

  // Update recipe estimated_cost
  await supabase
    .from("variant_recipes")
    .update({ estimated_cost: totalCost, updated_at: new Date().toISOString() })
    .eq("id", recipeId);

  // Get the variant_id from recipe
  const { data: recipe } = await supabase
    .from("variant_recipes")
    .select("variant_id")
    .eq("id", recipeId)
    .single();

  if (recipe?.variant_id) {
    // Get variant price
    const { data: variant } = await supabase
      .from("coffee_variants")
      .select("price")
      .eq("id", recipe.variant_id)
      .single();

    if (variant) {
      const price = Number(variant.price);
      const profitAmount = price - totalCost;
      const profitPercentage = price > 0 ? (profitAmount / price) * 100 : 0;

      await supabase
        .from("coffee_variants")
        .update({
          cost_price: totalCost,
          profit_amount: profitAmount,
          profit_percentage: profitPercentage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", recipe.variant_id);
    }
  }
}

// POST — add ingredient to recipe
export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { recipeId, ingredientId, quantity, notes } = await request.json();

    if (!recipeId || !ingredientId || !quantity) {
      return NextResponse.json({ error: "recipeId, ingredientId, quantity required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Get ingredient cost_per_unit
    const { data: ing } = await supabase
      .from("ingredients")
      .select("cost_per_unit")
      .eq("id", ingredientId)
      .single();

    const costPerUnit = Number(ing?.cost_per_unit) || 0;
    const cost = quantity * costPerUnit;

    const { data: ri, error } = await supabase
      .from("recipe_ingredients")
      .insert({
        recipe_id: recipeId,
        ingredient_id: ingredientId,
        quantity,
        notes: notes || null,
        cost,
      })
      .select("id")
      .single();

    if (error || !ri) {
      console.error("Recipe ingredient insert error:", error);
      return NextResponse.json({ error: "Failed to add ingredient" }, { status: 500 });
    }

    await recalcHPP(supabase, recipeId);

    return NextResponse.json({ success: true, id: ri.id });
  } catch (error) {
    console.error("Recipe ingredients POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT — update recipe ingredient
export async function PUT(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, quantity, notes } = await request.json();

    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Get existing to find recipe_id and ingredient cost
    const { data: existing } = await supabase
      .from("recipe_ingredients")
      .select("recipe_id, ingredient_id")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { data: ing } = await supabase
      .from("ingredients")
      .select("cost_per_unit")
      .eq("id", existing.ingredient_id)
      .single();

    const costPerUnit = Number(ing?.cost_per_unit) || 0;
    const cost = (quantity ?? 0) * costPerUnit;

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (quantity !== undefined) { updateData.quantity = quantity; updateData.cost = cost; }
    if (notes !== undefined) updateData.notes = notes;

    const { error } = await supabase
      .from("recipe_ingredients")
      .update(updateData)
      .eq("id", id);

    if (error) {
      console.error("Recipe ingredient update error:", error);
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    await recalcHPP(supabase, existing.recipe_id!);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recipe ingredients PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE — remove ingredient from recipe
export async function DELETE(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Get recipe_id before delete
    const { data: existing } = await supabase
      .from("recipe_ingredients")
      .select("recipe_id")
      .eq("id", Number(id))
      .single();

    const { error } = await supabase
      .from("recipe_ingredients")
      .delete()
      .eq("id", Number(id));

    if (error) {
      console.error("Recipe ingredient delete error:", error);
      return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
    }

    if (existing?.recipe_id) {
      await recalcHPP(supabase, existing.recipe_id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recipe ingredients DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
