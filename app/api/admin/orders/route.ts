import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

// GET — list orders with filter, search, pagination
export async function GET(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = 20;
    const offset = (page - 1) * limit;

    const supabase = await createServiceClient();

    let query = supabase
      .from("orders")
      .select("*, order_items(*), order_additional_fees(*)", { count: "exact" });

    if (status !== "all") {
      query = query.eq("status", status);
    }

    if (search) {
      query = query.or(
        `customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%,order_number.ilike.%${search}%`
      );
    }

    query = query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: orders, count, error } = await query;

    if (error) {
      console.error("Orders fetch error:", error);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    return NextResponse.json({
      orders: orders ?? [],
      total: count ?? 0,
      page,
      totalPages: Math.ceil((count ?? 0) / limit),
    });
  } catch (error) {
    console.error("Orders GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST — create new order
export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerNotes,
      status: orderStatus = "pending",
      paymentMethod = "cash",
      pickupTime,
      items,
      fees,
    } = body;

    if (!customerName?.trim()) {
      return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });
    }

    // Validate phone if provided and not a placeholder
    const phonePlaceholders = ["—", "-", ""];
    const phoneRaw = (customerPhone ?? "").trim();
    if (phoneRaw && !phonePlaceholders.includes(phoneRaw)) {
      const cleanPhone = phoneRaw.replace(/\D/g, "");
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        return NextResponse.json({ error: "No. HP harus 10-15 digit" }, { status: 400 });
      }
    }

    // Validate status
    const validStatuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
    if (!validStatuses.includes(orderStatus)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }

    // Validate payment method
    if (paymentMethod && !["cash", "transfer"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Metode pembayaran tidak valid" }, { status: 400 });
    }

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "Minimal 1 item" }, { status: 400 });
    }

    // Validate item prices & quantities
    for (const item of items) {
      if (!item.price || item.price < 0 || !item.quantity || item.quantity < 1) {
        return NextResponse.json({ error: "Harga dan jumlah item harus valid" }, { status: 400 });
      }
    }

    const supabase = await createServiceClient();

    // Generate order number
    const orderNumber = `KOIU-${Date.now().toString(36).toUpperCase()}`;

    // Calculate totals
    const itemsTotal = items.reduce(
      (sum: number, item: { price: number; quantity: number }) =>
        sum + item.price * item.quantity,
      0
    );
    const feesTotal = (fees ?? []).reduce(
      (sum: number, fee: { amount: number }) => sum + (fee.amount || 0),
      0
    );
    const totalAmount = itemsTotal + feesTotal;

    // Insert order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: customerName.trim(),
        customer_phone: phoneRaw || "—",
        customer_notes: customerNotes?.trim() || null,
        total_amount: totalAmount,
        status: orderStatus,
        payment_method: paymentMethod,
        pickup_time: pickupTime || null,
      })
      .select("id, order_number")
      .single();

    if (orderError || !order) {
      console.error("Order insert error:", orderError);
      return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
    }

    // Insert order items
    const orderItems = items.map(
      (item: {
        coffeeId: number;
        variantId: string;
        coffeeName: string;
        variantSize: string;
        price: number;
        quantity: number;
        itemNotes?: string;
      }) => ({
        order_id: order.id,
        coffee_id: item.coffeeId,
        variant_id: item.variantId,
        coffee_name: item.coffeeName,
        variant_size: item.variantSize,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity,
        item_notes: item.itemNotes || null,
      })
    );

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.error("Order items insert error:", itemsError);
    }

    // Insert fees if any
    if (fees && fees.length > 0) {
      const orderFees = fees
        .filter((f: { name: string; amount: number }) => f.name && f.amount > 0)
        .map((f: { name: string; amount: number }) => ({
          order_id: order.id,
          fee_name: f.name,
          fee_amount: f.amount,
        }));

      if (orderFees.length > 0) {
        const { error: feesError } = await supabase
          .from("order_additional_fees")
          .insert(orderFees);

        if (feesError) {
          console.error("Order fees insert error:", feesError);
        }
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNumber: order.order_number,
    });
  } catch (error) {
    console.error("Orders POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT — update order
export async function PUT(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { orderId, ...updateData } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Validate status if provided
    const validStatuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
    if (updateData.status && !validStatuses.includes(updateData.status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }

    // Validate payment method if provided
    if (updateData.paymentMethod && !["cash", "transfer"].includes(updateData.paymentMethod)) {
      return NextResponse.json({ error: "Metode pembayaran tidak valid" }, { status: 400 });
    }

    // Build update object
    const orderUpdate: Record<string, unknown> = {};
    if (updateData.status) orderUpdate.status = updateData.status;
    if (updateData.customerName) orderUpdate.customer_name = updateData.customerName;
    if (updateData.customerPhone) orderUpdate.customer_phone = updateData.customerPhone;
    if (updateData.customerNotes !== undefined)
      orderUpdate.customer_notes = updateData.customerNotes || null;
    if (updateData.paymentMethod) orderUpdate.payment_method = updateData.paymentMethod;
    if (updateData.pickupTime !== undefined)
      orderUpdate.pickup_time = updateData.pickupTime || null;

    // If items provided — replace all
    if (updateData.items && updateData.items.length > 0) {
      // Delete existing items
      await supabase.from("order_items").delete().eq("order_id", orderId);

      // Insert new items
      const newItems = updateData.items.map(
        (item: {
          coffeeId: number;
          variantId: string;
          coffeeName: string;
          variantSize: string;
          price: number;
          quantity: number;
          itemNotes?: string;
        }) => ({
          order_id: orderId,
          coffee_id: item.coffeeId,
          variant_id: item.variantId,
          coffee_name: item.coffeeName,
          variant_size: item.variantSize,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
          item_notes: item.itemNotes || null,
        })
      );

      await supabase.from("order_items").insert(newItems);

      // Recalculate total
      const itemsTotal = updateData.items.reduce(
        (sum: number, item: { price: number; quantity: number }) =>
          sum + item.price * item.quantity,
        0
      );

      // Handle fees replacement
      await supabase.from("order_additional_fees").delete().eq("order_id", orderId);

      let feesTotal = 0;
      if (updateData.fees && updateData.fees.length > 0) {
        const newFees = updateData.fees
          .filter((f: { name: string; amount: number }) => f.name && f.amount > 0)
          .map((f: { name: string; amount: number }) => ({
            order_id: orderId,
            fee_name: f.name,
            fee_amount: f.amount,
          }));

        if (newFees.length > 0) {
          await supabase.from("order_additional_fees").insert(newFees);
          feesTotal = newFees.reduce(
            (sum: number, f: { fee_amount: number }) => sum + f.fee_amount,
            0
          );
        }
      }

      orderUpdate.total_amount = itemsTotal + feesTotal;
    }

    orderUpdate.updated_at = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("orders")
      .update(orderUpdate)
      .eq("id", orderId);

    if (updateError) {
      console.error("Order update error:", updateError);
      return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Orders PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE — delete order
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

    // Delete items and fees first (might need cascade, but let's be explicit)
    await supabase.from("order_items").delete().eq("order_id", id);
    await supabase.from("order_additional_fees").delete().eq("order_id", id);

    const { error } = await supabase.from("orders").delete().eq("id", id);

    if (error) {
      console.error("Order delete error:", error);
      return NextResponse.json({ error: "Failed to delete order" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Orders DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
