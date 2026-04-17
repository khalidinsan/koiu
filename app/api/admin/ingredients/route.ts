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

    const { data: ingredients, error } = await supabase
      .from("ingredients")
      .select("*, ingredient_categories(id, name, description, color)")
      .order("name");

    if (error) {
      console.error("Ingredients fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
    }

    // Fetch categories separately for filter dropdown
    const { data: categories } = await supabase
      .from("ingredient_categories")
      .select("id, name, description, color")
      .order("name");

    return NextResponse.json({
      ingredients: ingredients ?? [],
      categories: categories ?? [],
    });
  } catch (error) {
    console.error("Ingredients error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      name,
      description,
      unit,
      costPerUnit,
      supplier,
      minimumStock,
      currentStock,
      isActive,
      categoryId,
      packageSize,
      packagePrice,
    } = body;

    if (!name?.trim() || !unit?.trim()) {
      return NextResponse.json({ error: "Name and unit required" }, { status: 400 });
    }

    // Validate numeric fields
    if (costPerUnit != null && (typeof costPerUnit !== "number" || costPerUnit < 0)) {
      return NextResponse.json({ error: "Cost per unit must be a non-negative number" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const { data, error } = await supabase
      .from("ingredients")
      .insert({
        name: name.trim(),
        description: description?.trim() || null,
        unit: unit.trim(),
        cost_per_unit: costPerUnit ?? 0,
        supplier: supplier?.trim() || null,
        minimum_stock: minimumStock ?? 0,
        current_stock: currentStock ?? 0,
        is_active: isActive ?? true,
        category_id: categoryId || null,
        package_size: packageSize || null,
        package_price: packagePrice || null,
        last_package_update: packageSize && packagePrice ? new Date().toISOString() : null,
      })
      .select("id")
      .single();

    if (error || !data) {
      console.error("Ingredient insert error:", error);
      return NextResponse.json({ error: "Failed to create ingredient" }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error("Ingredients POST error:", error);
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
    const { id, ...fields } = body;

    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (fields.name !== undefined) updateData.name = fields.name.trim();
    if (fields.description !== undefined) updateData.description = fields.description?.trim() || null;
    if (fields.unit !== undefined) updateData.unit = fields.unit.trim();
    if (fields.costPerUnit !== undefined) updateData.cost_per_unit = fields.costPerUnit;
    if (fields.supplier !== undefined) updateData.supplier = fields.supplier?.trim() || null;
    if (fields.minimumStock !== undefined) updateData.minimum_stock = fields.minimumStock;
    if (fields.currentStock !== undefined) updateData.current_stock = fields.currentStock;
    if (fields.isActive !== undefined) updateData.is_active = fields.isActive;
    if (fields.categoryId !== undefined) updateData.category_id = fields.categoryId || null;
    if (fields.packageSize !== undefined) updateData.package_size = fields.packageSize || null;
    if (fields.packagePrice !== undefined) updateData.package_price = fields.packagePrice || null;
    if (fields.packageSize !== undefined || fields.packagePrice !== undefined) {
      updateData.last_package_update = new Date().toISOString();
    }

    const { error } = await supabase
      .from("ingredients")
      .update(updateData)
      .eq("id", id);

    if (error) {
      console.error("Ingredient update error:", error);
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Ingredients PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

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

    const { error } = await supabase.from("ingredients").delete().eq("id", Number(id));

    if (error) {
      console.error("Ingredient delete error:", error);
      return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Ingredients DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
