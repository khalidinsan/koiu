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
    const startDate = searchParams.get("startDate") || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const endDate = searchParams.get("endDate") || new Date().toISOString();

    const supabase = await createServiceClient();

    // Latest balance override before start date
    const { data: override } = await supabase
      .from("balance_overrides")
      .select("*")
      .lte("effective_date", startDate)
      .order("effective_date", { ascending: false })
      .limit(1)
      .single();

    const startingBalance = override ? Number(override.amount) : 0;

    // Income: completed orders in period
    const { data: incomeOrders } = await supabase
      .from("orders")
      .select("id, order_number, customer_name, total_amount, status, payment_method, created_at")
      .eq("status", "completed")
      .gte("created_at", startDate)
      .lte("created_at", endDate)
      .order("created_at", { ascending: false });

    // Expenses: purchases in period
    const { data: expensePurchases } = await supabase
      .from("purchases")
      .select("id, purchase_number, supplier_name, total_amount, payment_method, purchased_at")
      .gte("purchased_at", startDate)
      .lte("purchased_at", endDate)
      .order("purchased_at", { ascending: false });

    // Overrides within period (for display)
    const { data: periodOverrides } = await supabase
      .from("balance_overrides")
      .select("*")
      .gte("effective_date", startDate)
      .lte("effective_date", endDate)
      .order("effective_date", { ascending: false });

    const totalIncome = (incomeOrders ?? []).reduce(
      (sum, o) => sum + Number(o.total_amount),
      0
    );
    const totalExpenses = (expensePurchases ?? []).reduce(
      (sum, p) => sum + Number(p.total_amount),
      0
    );

    // If there's an override within the period, use the latest one as the new base
    const latestPeriodOverride = (periodOverrides ?? [])[0];
    let endingBalance: number;

    if (latestPeriodOverride) {
      // Recalculate from the override point
      const overrideDate = latestPeriodOverride.effective_date;

      const incomeAfterOverride = (incomeOrders ?? [])
        .filter((o) => o.created_at && o.created_at >= overrideDate)
        .reduce((sum, o) => sum + Number(o.total_amount), 0);

      const expensesAfterOverride = (expensePurchases ?? [])
        .filter((p) => p.purchased_at && p.purchased_at >= overrideDate)
        .reduce((sum, p) => sum + Number(p.total_amount), 0);

      endingBalance =
        Number(latestPeriodOverride.amount) + incomeAfterOverride - expensesAfterOverride;
    } else {
      endingBalance = startingBalance + totalIncome - totalExpenses;
    }

    // Build transaction list (chronological)
    const transactions = [
      ...(incomeOrders ?? []).map((o) => ({
        id: o.id,
        type: "income" as const,
        label: `Order ${o.order_number}`,
        description: o.customer_name,
        amount: Number(o.total_amount),
        paymentMethod: o.payment_method,
        date: o.created_at,
      })),
      ...(expensePurchases ?? []).map((p) => ({
        id: String(p.id),
        type: "expense" as const,
        label: `Purchase ${p.purchase_number}`,
        description: p.supplier_name || "—",
        amount: Number(p.total_amount),
        paymentMethod: p.payment_method,
        date: p.purchased_at,
      })),
      ...(periodOverrides ?? []).map((o) => ({
        id: String(o.id),
        type: "override" as const,
        label: "Balance Override",
        description: o.notes || "Manual adjustment",
        amount: Number(o.amount),
        paymentMethod: null,
        date: o.effective_date,
      })),
    ].sort((a, b) => {
      const da = new Date(a.date ?? 0).getTime();
      const db = new Date(b.date ?? 0).getTime();
      return db - da;
    });

    return NextResponse.json({
      startingBalance,
      totalIncome,
      totalExpenses,
      endingBalance,
      transactions,
      override: override ?? null,
    });
  } catch (error) {
    console.error("Cash flow error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST — create balance override
export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { amount, effectiveDate, notes } = body;

    if (amount === undefined || amount === null) {
      return NextResponse.json({ error: "Amount required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    const { data, error } = await supabase
      .from("balance_overrides")
      .insert({
        amount,
        effective_date: effectiveDate || new Date().toISOString(),
        notes: notes?.trim() || null,
      })
      .select()
      .single();

    if (error) {
      console.error("Balance override error:", error);
      return NextResponse.json({ error: "Failed to create override" }, { status: 500 });
    }

    return NextResponse.json({ success: true, override: data });
  } catch (error) {
    console.error("Cash flow POST error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
