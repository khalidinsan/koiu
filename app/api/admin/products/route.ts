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

    const { data: coffees, error } = await supabase
      .from("coffees")
      .select(
        "id, name, description, image, category, best_seller, created_at, updated_at, coffee_variants(id, size, price, original_price, cost_price, profit_amount, profit_percentage, stock, available, created_at)"
      )
      .order("name");

    if (error) {
      console.error("Admin products fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
    }

    return NextResponse.json({ coffees: coffees ?? [] });
  } catch (error) {
    console.error("Admin products error:", error);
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
    const { name, description, image, category, bestSeller, variants } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const { data: coffee, error: coffeeErr } = await supabase
      .from("coffees")
      .insert({
        name: name.trim(),
        description: description?.trim() || "",
        image: image || "",
        category: category?.trim() || "Coffee",
        best_seller: bestSeller ?? false,
      })
      .select("id")
      .single();

    if (coffeeErr || !coffee) {
      console.error("Product insert error:", coffeeErr);
      return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
    }

    if (variants && variants.length > 0) {
      // Validate variant prices
      for (const v of variants) {
        if (!v.size?.trim()) {
          return NextResponse.json({ error: "Variant size is required" }, { status: 400 });
        }
        if (typeof v.price !== "number" || v.price < 0) {
          return NextResponse.json({ error: "Variant price must be a non-negative number" }, { status: 400 });
        }
      }

      const variantRows = variants.map(
        (v: { id: string; size: string; price: number; originalPrice: number; available: boolean }) => ({
          id: v.id || `${coffee.id}-${v.size.toLowerCase().replace(/\s+/g, "")}`,
          coffee_id: coffee.id,
          size: v.size,
          price: v.price,
          original_price: v.originalPrice ?? v.price,
          available: v.available ?? true,
          stock: v.available !== false ? 100 : 0,
        })
      );

      const { error: varErr } = await supabase
        .from("coffee_variants")
        .insert(variantRows);

      if (varErr) console.error("Variant insert error:", varErr);
    }

    return NextResponse.json({ success: true, id: coffee.id });
  } catch (error) {
    console.error("Products POST error:", error);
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
    const { id, name, description, image, category, bestSeller, variants } = body;

    if (!id) {
      return NextResponse.json({ error: "Product id required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (image !== undefined) updateData.image = image;
    if (category !== undefined) updateData.category = category.trim();
    if (bestSeller !== undefined) updateData.best_seller = bestSeller;

    const { error: coffeeErr } = await supabase
      .from("coffees")
      .update(updateData)
      .eq("id", id);

    if (coffeeErr) {
      console.error("Product update error:", coffeeErr);
      return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
    }

    if (variants && variants.length > 0) {
      // Upsert variants — existing ones have id, new ones don't
      for (const v of variants) {
        const variantData = {
          coffee_id: id,
          size: v.size,
          price: v.price,
          original_price: v.originalPrice ?? v.price,
          available: v.available ?? true,
          stock: v.available !== false ? (v.stock ?? 100) : 0,
          updated_at: new Date().toISOString(),
        };

        if (v.id) {
          await supabase
            .from("coffee_variants")
            .update(variantData)
            .eq("id", v.id);
        } else {
          const newId = `${id}-${v.size.toLowerCase().replace(/\s+/g, "")}`;
          await supabase
            .from("coffee_variants")
            .insert({ id: newId, ...variantData });
        }
      }

      // Delete removed variants
      if (body.deletedVariantIds && body.deletedVariantIds.length > 0) {
        await supabase
          .from("coffee_variants")
          .delete()
          .in("id", body.deletedVariantIds);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Products PUT error:", error);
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

    // Delete variants first
    await supabase.from("coffee_variants").delete().eq("coffee_id", Number(id));

    const { error } = await supabase.from("coffees").delete().eq("id", Number(id));

    if (error) {
      console.error("Product delete error:", error);
      return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Products DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
