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
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "startDate and endDate required" },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();

    // Fetch all orders in date range (all statuses)
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("id, order_number, customer_name, customer_phone, total_amount, status, payment_method, created_at")
      .gte("created_at", `${startDate}T00:00:00`)
      .lte("created_at", `${endDate}T23:59:59`)
      .order("created_at");

    if (ordersErr) {
      console.error("Reports orders error:", ordersErr);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    const allOrders = orders ?? [];

    // Summary metrics (completed orders only for revenue)
    const completedOrders = allOrders.filter((o) => o.status === "completed");
    const totalRevenue = completedOrders.reduce((s, o) => s + (o.total_amount || 0), 0);
    const totalOrders = allOrders.length;
    const uniquePhones = new Set(allOrders.map((o) => o.customer_phone).filter(Boolean));
    const totalCustomers = uniquePhones.size;
    const avgOrderValue = completedOrders.length > 0
      ? Math.round(totalRevenue / completedOrders.length)
      : 0;

    // Daily sales (completed orders)
    const dailyMap: Record<string, { orders: number; revenue: number }> = {};
    for (const order of completedOrders) {
      const day = new Date(order.created_at).toISOString().split("T")[0];
      if (!dailyMap[day]) dailyMap[day] = { orders: 0, revenue: 0 };
      dailyMap[day].orders += 1;
      dailyMap[day].revenue += order.total_amount || 0;
    }
    const dailySales = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({ date, ...data }));

    // Order status breakdown (all orders)
    const statusMap: Record<string, number> = {};
    for (const order of allOrders) {
      const s = order.status || "unknown";
      statusMap[s] = (statusMap[s] || 0) + 1;
    }
    const statusBreakdown = Object.entries(statusMap).map(([status, count]) => ({
      status,
      count,
      percentage: totalOrders > 0 ? Math.round((count / totalOrders) * 10000) / 100 : 0,
    }));

    // Payment method breakdown (completed orders)
    const paymentMap: Record<string, { count: number; revenue: number }> = {};
    for (const order of completedOrders) {
      const m = order.payment_method || "unknown";
      if (!paymentMap[m]) paymentMap[m] = { count: 0, revenue: 0 };
      paymentMap[m].count += 1;
      paymentMap[m].revenue += order.total_amount || 0;
    }
    const completedTotal = completedOrders.length;
    const paymentBreakdown = Object.entries(paymentMap).map(([method, data]) => ({
      method,
      count: data.count,
      revenue: data.revenue,
      percentage: completedTotal > 0 ? Math.round((data.count / completedTotal) * 10000) / 100 : 0,
    }));

    // Hourly sales pattern (completed orders)
    const hourlyMap: Record<number, { orders: number; revenue: number }> = {};
    for (let h = 0; h < 24; h++) hourlyMap[h] = { orders: 0, revenue: 0 };
    for (const order of completedOrders) {
      const hour = new Date(order.created_at).getHours();
      hourlyMap[hour].orders += 1;
      hourlyMap[hour].revenue += order.total_amount || 0;
    }
    const hourlySales = Object.entries(hourlyMap)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([hour, data]) => ({ hour: Number(hour), ...data }));

    // Top products (completed orders)
    const completedIds = completedOrders.map((o) => o.id);
    let topProducts: { name: string; units: number; revenue: number }[] = [];

    if (completedIds.length > 0) {
      const { data: items } = await supabase
        .from("order_items")
        .select("coffee_name, variant_size, quantity, subtotal")
        .in("order_id", completedIds);

      const productMap: Record<string, { name: string; units: number; revenue: number }> = {};
      for (const item of items ?? []) {
        const key = `${item.coffee_name} ${item.variant_size}`;
        if (!productMap[key]) productMap[key] = { name: key, units: 0, revenue: 0 };
        productMap[key].units += item.quantity;
        productMap[key].revenue += item.subtotal;
      }
      topProducts = Object.values(productMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
    }

    return NextResponse.json({
      summary: {
        totalRevenue,
        totalOrders,
        totalCustomers,
        avgOrderValue,
      },
      dailySales,
      statusBreakdown,
      paymentBreakdown,
      hourlySales,
      topProducts,
    });
  } catch (error) {
    console.error("Reports error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
