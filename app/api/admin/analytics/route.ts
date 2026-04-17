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
    const period = searchParams.get("period") || "daily";

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: "startDate and endDate required" },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();

    // Fetch completed orders in date range
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("id, total_amount, created_at")
      .eq("status", "completed")
      .gte("created_at", `${startDate}T00:00:00`)
      .lte("created_at", `${endDate}T23:59:59`)
      .order("created_at");

    if (ordersErr) {
      console.error("Analytics orders error:", ordersErr);
      return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
    }

    // Fetch order items for completed orders with variant cost_price
    const orderIds = (orders ?? []).map((o) => o.id);
    let orderItems: { order_id: string; variant_id: string; coffee_name: string; variant_size: string; price: number; quantity: number; subtotal: number }[] = [];

    if (orderIds.length > 0) {
      const { data: items, error: itemsErr } = await supabase
        .from("order_items")
        .select("order_id, variant_id, coffee_name, variant_size, price, quantity, subtotal")
        .in("order_id", orderIds);
      if (itemsErr) {
        console.error("Analytics items error:", itemsErr);
      } else {
        orderItems = items ?? [];
      }
    }

    // Fetch variant cost prices
    const variantIds = [...new Set(orderItems.map((i) => i.variant_id).filter(Boolean))];
    let variantCostMap: Record<string, number> = {};

    if (variantIds.length > 0) {
      const { data: variants } = await supabase
        .from("coffee_variants")
        .select("id, cost_price, profit_amount, profit_percentage")
        .in("id", variantIds);
      if (variants) {
        for (const v of variants) {
          variantCostMap[v.id] = Number(v.cost_price) || 0;
        }
      }
    }

    // Summary calculations
    const totalOrders = (orders ?? []).length;
    const totalRevenue = (orders ?? []).reduce((s, o) => s + (o.total_amount || 0), 0);

    let totalCost = 0;
    for (const item of orderItems) {
      const unitCost = variantCostMap[item.variant_id] || 0;
      totalCost += unitCost * item.quantity;
    }

    const totalProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Today's metrics
    const todayStr = new Date().toISOString().split("T")[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];

    const { data: todayOrders } = await supabase
      .from("orders")
      .select("total_amount")
      .eq("status", "completed")
      .gte("created_at", `${todayStr}T00:00:00`)
      .lte("created_at", `${todayStr}T23:59:59`);

    const { data: yesterdayOrders } = await supabase
      .from("orders")
      .select("total_amount")
      .eq("status", "completed")
      .gte("created_at", `${yesterdayStr}T00:00:00`)
      .lte("created_at", `${yesterdayStr}T23:59:59`);

    const todayOrderCount = todayOrders?.length ?? 0;
    const todayRevenue = (todayOrders ?? []).reduce((s, o) => s + (o.total_amount || 0), 0);
    const yesterdayRevenue = (yesterdayOrders ?? []).reduce((s, o) => s + (o.total_amount || 0), 0);
    const revenueGrowth = yesterdayRevenue > 0
      ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100
      : todayRevenue > 0 ? 100 : 0;

    // Chart data — group by period
    const chartMap: Record<string, { revenue: number; profit: number; orders: number }> = {};

    for (const order of orders ?? []) {
      const date = new Date(order.created_at);
      let key: string;

      if (period === "monthly") {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      } else if (period === "yearly") {
        key = `${date.getFullYear()}`;
      } else {
        key = date.toISOString().split("T")[0];
      }

      if (!chartMap[key]) {
        chartMap[key] = { revenue: 0, profit: 0, orders: 0 };
      }
      chartMap[key].revenue += order.total_amount || 0;
      chartMap[key].orders += 1;
    }

    // Calculate profit per period from order items
    for (const item of orderItems) {
      const order = (orders ?? []).find((o) => o.id === item.order_id);
      if (!order) continue;

      const date = new Date(order.created_at);
      let key: string;
      if (period === "monthly") {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      } else if (period === "yearly") {
        key = `${date.getFullYear()}`;
      } else {
        key = date.toISOString().split("T")[0];
      }

      const unitCost = variantCostMap[item.variant_id] || 0;
      if (chartMap[key]) {
        chartMap[key].profit =
          chartMap[key].revenue -
          orderItems
            .filter((i) => {
              const o = (orders ?? []).find((ord) => ord.id === i.order_id);
              if (!o) return false;
              const d = new Date(o.created_at);
              let k: string;
              if (period === "monthly") {
                k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
              } else if (period === "yearly") {
                k = `${d.getFullYear()}`;
              } else {
                k = d.toISOString().split("T")[0];
              }
              return k === key;
            })
            .reduce((s, i) => s + (variantCostMap[i.variant_id] || 0) * i.quantity, 0);
      }
    }

    const chartData = Object.entries(chartMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        profit: data.profit,
        orders: data.orders,
      }));

    // Product profitability — from coffee_variants
    const { data: allVariants } = await supabase
      .from("coffee_variants")
      .select("id, coffee_id, size, price, cost_price, profit_amount, profit_percentage, coffees(name)")
      .order("coffee_id");

    const productProfitability = (allVariants ?? []).map((v) => {
      const coffeeName = (v.coffees as unknown as { name: string })?.name ?? "Unknown";
      const margin = Number(v.profit_percentage) || 0;
      let badge: string;
      if (margin >= 60) badge = "Excellent";
      else if (margin >= 40) badge = "Good";
      else if (margin >= 20) badge = "Average";
      else if (margin > 0) badge = "Poor";
      else badge = "Loss";

      return {
        variantId: v.id,
        name: `${coffeeName} — ${v.size}`,
        price: v.price,
        costPrice: Number(v.cost_price) || 0,
        profitAmount: Number(v.profit_amount) || 0,
        profitPercentage: margin,
        badge,
      };
    });

    // Top selling products
    const productSales: Record<string, { name: string; units: number; revenue: number }> = {};
    for (const item of orderItems) {
      const key = `${item.coffee_name} ${item.variant_size}`;
      if (!productSales[key]) {
        productSales[key] = { name: key, units: 0, revenue: 0 };
      }
      productSales[key].units += item.quantity;
      productSales[key].revenue += item.subtotal;
    }

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return NextResponse.json({
      summary: {
        totalOrders,
        totalRevenue,
        totalProfit,
        totalCost,
        profitMargin: Math.round(profitMargin * 100) / 100,
        avgOrderValue: Math.round(avgOrderValue),
        todayOrders: todayOrderCount,
        todayRevenue,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100,
      },
      chartData,
      productProfitability,
      topProducts,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
