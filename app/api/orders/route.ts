import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import { sanitizePhone, isValidPhone } from "@/lib/utils";

interface OrderItemPayload {
  coffeeId: number;
  variantId: string;
  coffeeName: string;
  variantSize: string;
  price: number;
  quantity: number;
  itemNotes?: string;
}

interface OrderPayload {
  customerName: string;
  customerPhone: string;
  customerNotes?: string;
  items: OrderItemPayload[];
}

export async function POST(request: NextRequest) {
  try {
    const body: OrderPayload = await request.json();

    const { customerName, customerPhone, customerNotes, items } = body;

    if (!customerName || !customerPhone || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Nama, nomor HP, dan minimal 1 item diperlukan" },
        { status: 400 }
      );
    }

    const phone = sanitizePhone(customerPhone);
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { error: "Nomor HP harus 10-15 digit" },
        { status: 400 }
      );
    }

    const totalAmount = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const orderNumber = `KOIU-${Date.now().toString(36).toUpperCase()}`;

    const supabase = await createServiceClient();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: customerName.trim(),
        customer_phone: phone,
        customer_notes: customerNotes?.trim() || null,
        total_amount: totalAmount,
        status: "pending",
        payment_method: "cash",
      })
      .select("id, order_number")
      .single();

    if (orderError || !order) {
      console.error("Error creating order:", orderError);
      return NextResponse.json(
        { error: "Gagal membuat pesanan" },
        { status: 500 }
      );
    }

    const orderItems = items.map((item) => ({
      order_id: order.id,
      coffee_id: item.coffeeId,
      variant_id: item.variantId,
      coffee_name: item.coffeeName,
      variant_size: item.variantSize,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
      item_notes: item.itemNotes?.trim() || null,
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.error("Error creating order items:", itemsError);
      // Clean up the order if items failed
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: "Gagal menyimpan item pesanan" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      orderNumber: order.order_number,
      orderId: order.id,
    });
  } catch (error) {
    console.error("Orders API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
