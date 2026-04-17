import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";
import type { OrderStatus } from "@/types";

const VALID_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

// POST — bulk actions on orders
export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "No order IDs provided" }, { status: 400 });
    }

    // Sanitize: ensure all IDs are strings (UUIDs)
    const sanitizedIds = ids.filter(
      (id: unknown) => typeof id === "string" && id.trim().length > 0
    );
    if (sanitizedIds.length === 0) {
      return NextResponse.json({ error: "Invalid order IDs" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    if (action === "delete") {
      const { error } = await supabase
        .from("orders")
        .delete()
        .in("id", sanitizedIds);

      if (error) {
        console.error("Bulk delete error:", error);
        return NextResponse.json({ error: "Failed to delete orders" }, { status: 500 });
      }

      return NextResponse.json({ success: true, affected: sanitizedIds.length });
    }

    // Status update actions
    const STATUS_MAP: Record<string, OrderStatus> = {
      mark_confirmed: "confirmed",
      mark_preparing: "preparing",
      mark_ready: "ready",
      mark_completed: "completed",
      mark_cancelled: "cancelled",
    };

    const newStatus = STATUS_MAP[action];
    if (!newStatus || !VALID_STATUSES.includes(newStatus)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .in("id", sanitizedIds);

    if (error) {
      console.error("Bulk status update error:", error);
      return NextResponse.json({ error: "Failed to update orders" }, { status: 500 });
    }

    return NextResponse.json({ success: true, affected: sanitizedIds.length });
  } catch (error) {
    console.error("Bulk orders error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
