import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = 20;
    const offset = (page - 1) * limit;

    const supabase = await createServiceClient();

    let query = supabase
      .from("purchases")
      .select("*, purchase_items(*)", { count: "exact" });

    if (search) {
      query = query.or(
        `supplier_name.ilike.%${search}%,purchase_number.ilike.%${search}%,notes.ilike.%${search}%`
      );
    }

    query = query
      .order("purchased_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: purchases, count, error } = await query;

    if (error) {
      console.error("Purchases fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch purchases" }, { status: 500 });
    }

    return NextResponse.json({
      purchases: purchases ?? [],
      total: count ?? 0,
      page,
      totalPages: Math.ceil((count ?? 0) / limit),
    });
  } catch (error) {
    console.error("Purchases GET error:", error);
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
      supplierName,
      paymentMethod = "cash",
      notes,
      purchasedAt,
      items,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Minimal 1 item" }, { status: 400 });
    }

    if (paymentMethod && !["cash", "transfer"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Metode pembayaran tidak valid" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const purchaseNumber = `PUR-${Date.now().toString(36).toUpperCase()}`;

    const totalAmount = items.reduce(
      (sum: number, item: { unitPrice: number; quantity: number }) =>
        sum + item.unitPrice * item.quantity,
      0
    );

    const { data: purchase, error: purchaseError } = await supabase
      .from("purchases")
      .insert({
        purchase_number: purchaseNumber,
        supplier_name: supplierName?.trim() || null,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        notes: notes?.trim() || null,
        purchased_at: purchasedAt || new Date().toISOString(),
      })
      .select("id, purchase_number")
      .single();

    if (purchaseError || !purchase) {
      console.error("Purchase insert error:", purchaseError);
      return NextResponse.json({ error: "Failed to create purchase" }, { status: 500 });
    }

    const purchaseItems = items.map(
      (item: {
        ingredientId: number | null;
        ingredientName: string;
        quantity: number;
        packageSize: number | null;
        unitPrice: number;
        notes?: string;
      }) => ({
        purchase_id: purchase.id,
        ingredient_id: item.ingredientId,
        ingredient_name: item.ingredientName,
        quantity: item.quantity,
        package_size: item.packageSize,
        unit_price: item.unitPrice,
        subtotal: item.unitPrice * item.quantity,
        notes: item.notes || null,
      })
    );

    const { error: itemsError } = await supabase
      .from("purchase_items")
      .insert(purchaseItems);

    if (itemsError) {
      console.error("Purchase items insert error:", itemsError);
    }

    // Update ingredient stock and prices
    for (const item of items) {
      if (!item.ingredientId) continue;

      const { data: ingredient } = await supabase
        .from("ingredients")
        .select("id, current_stock, package_price, package_size, cost_per_unit")
        .eq("id", item.ingredientId)
        .single();

      if (!ingredient) continue;

      const stockIncrease = item.packageSize
        ? item.quantity * item.packageSize
        : item.quantity;

      const newStock = (Number(ingredient.current_stock) || 0) + stockIncrease;

      const updateData: Record<string, unknown> = {
        current_stock: newStock,
        updated_at: new Date().toISOString(),
      };

      // Update price if changed
      const oldPackagePrice = Number(ingredient.package_price) || 0;
      if (item.unitPrice !== oldPackagePrice && item.unitPrice > 0) {
        updateData.package_price = item.unitPrice;
        if (item.packageSize && item.packageSize > 0) {
          updateData.cost_per_unit = item.unitPrice / item.packageSize;
          updateData.package_size = item.packageSize;
        }
        updateData.last_package_update = new Date().toISOString();

        // Price history
        await supabase.from("ingredient_price_history").insert({
          ingredient_id: item.ingredientId,
          old_price: oldPackagePrice,
          new_price: item.unitPrice,
          change_reason: `Purchase ${purchaseNumber}`,
        });
      }

      await supabase
        .from("ingredients")
        .update(updateData)
        .eq("id", item.ingredientId);
    }

    return NextResponse.json({
      success: true,
      purchaseId: purchase.id,
      purchaseNumber: purchase.purchase_number,
    });
  } catch (error) {
    console.error("Purchases POST error:", error);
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

    // purchase_items cascade on delete
    const { error } = await supabase.from("purchases").delete().eq("id", id);

    if (error) {
      console.error("Purchase delete error:", error);
      return NextResponse.json({ error: "Failed to delete purchase" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Purchases DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
