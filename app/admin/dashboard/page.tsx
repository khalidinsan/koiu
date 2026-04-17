"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import {
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Percent,
  Calculator,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  Trophy,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface SummaryData {
  totalOrders: number;
  totalRevenue: number;
  totalProfit: number;
  totalCost: number;
  profitMargin: number;
  avgOrderValue: number;
  todayOrders: number;
  todayRevenue: number;
  revenueGrowth: number;
}

interface ChartDataPoint {
  date: string;
  revenue: number;
  profit: number;
  orders: number;
}

interface ProductProfit {
  variantId: string;
  name: string;
  price: number;
  costPrice: number;
  profitAmount: number;
  profitPercentage: number;
  badge: string;
}

interface TopProduct {
  name: string;
  units: number;
  revenue: number;
}

interface AnalyticsData {
  summary: SummaryData;
  chartData: ChartDataPoint[];
  productProfitability: ProductProfit[];
  topProducts: TopProduct[];
}

type Period = "daily" | "monthly" | "yearly";

const QUICK_RANGES = [
  { label: "Today", days: 0 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
] as const;

function getDateString(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split("T")[0];
}

const BADGE_COLORS: Record<string, string> = {
  Excellent: "bg-green-100 text-green-700",
  Good: "bg-blue-100 text-blue-700",
  Average: "bg-yellow-100 text-yellow-700",
  Poor: "bg-orange-100 text-orange-700",
  Loss: "bg-red-100 text-red-700",
};

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(() => getDateString(30));
  const [endDate, setEndDate] = useState(() => getDateString(0));
  const [period, setPeriod] = useState<Period>("daily");
  const [activeRange, setActiveRange] = useState<number | null>(30);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/analytics?startDate=${startDate}&endDate=${endDate}&period=${period}`
      );
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Analytics fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, period, router]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleQuickRange = (days: number) => {
    setActiveRange(days);
    if (days === 0) {
      const today = getDateString(0);
      setStartDate(today);
      setEndDate(today);
    } else {
      setStartDate(getDateString(days));
      setEndDate(getDateString(0));
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Dashboard</h1>

      {/* Date Controls */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_RANGES.map((r) => (
            <button
              key={r.label}
              onClick={() => handleQuickRange(r.days)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                activeRange === r.days
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setActiveRange(null);
            }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-xs text-gray-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setActiveRange(null);
            }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 animate-pulse"
            >
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="h-6 bg-gray-200 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard
              icon={<ShoppingCart className="w-4 h-4" />}
              label="Total Orders"
              value={String(summary?.totalOrders ?? 0)}
              color="blue"
            />
            <SummaryCard
              icon={<DollarSign className="w-4 h-4" />}
              label="Total Revenue"
              value={formatPrice(summary?.totalRevenue ?? 0)}
              color="green"
            />
            <SummaryCard
              icon={<TrendingUp className="w-4 h-4" />}
              label="Total Profit"
              value={formatPrice(summary?.totalProfit ?? 0)}
              color="emerald"
            />
            <SummaryCard
              icon={<Calculator className="w-4 h-4" />}
              label="Total Cost (HPP)"
              value={formatPrice(summary?.totalCost ?? 0)}
              color="orange"
            />
            <SummaryCard
              icon={<Percent className="w-4 h-4" />}
              label="Profit Margin"
              value={`${summary?.profitMargin ?? 0}%`}
              color="purple"
            />
            <SummaryCard
              icon={<DollarSign className="w-4 h-4" />}
              label="Avg Order Value"
              value={formatPrice(summary?.avgOrderValue ?? 0)}
              color="blue"
            />
            <SummaryCard
              icon={<CalendarDays className="w-4 h-4" />}
              label="Today's Orders"
              value={String(summary?.todayOrders ?? 0)}
              color="indigo"
            />
            <SummaryCard
              icon={<DollarSign className="w-4 h-4" />}
              label="Today's Revenue"
              value={formatPrice(summary?.todayRevenue ?? 0)}
              color="green"
              badge={
                summary?.revenueGrowth !== undefined ? (
                  <span
                    className={`inline-flex items-center text-[10px] font-medium ${
                      summary.revenueGrowth >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {summary.revenueGrowth >= 0 ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    {Math.abs(summary.revenueGrowth)}%
                  </span>
                ) : undefined
              }
            />
          </div>

          {/* Revenue & Profit Chart */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-sm mb-4">Revenue & Profit</h2>
            {(data?.chartData?.length ?? 0) > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data!.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `${(v / 1000000).toFixed(1)}M`
                        : v >= 1000
                          ? `${(v / 1000).toFixed(0)}K`
                          : String(v)
                    }
                  />
                  <Tooltip
                    formatter={(value) => formatPrice(Number(value ?? 0))}
                    labelStyle={{ fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    name="Revenue"
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                    name="Profit"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-gray-400 text-sm">
                No data for selected period
              </p>
            )}
          </div>

          {/* Order Volume Chart */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-sm mb-4">Order Volume</h2>
            {(data?.chartData?.length ?? 0) > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data!.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} />
                  <Tooltip labelStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="orders"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                    name="Orders"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center py-12 text-gray-400 text-sm">
                No data for selected period
              </p>
            )}
          </div>

          {/* Product Profitability */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-sm mb-4">
              Product Profitability
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500">
                    <th className="text-left pb-2 font-medium">Product</th>
                    <th className="text-right pb-2 font-medium">Price</th>
                    <th className="text-right pb-2 font-medium">HPP</th>
                    <th className="text-right pb-2 font-medium">Profit</th>
                    <th className="text-right pb-2 font-medium">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.productProfitability ?? []).map((p) => (
                    <tr
                      key={p.variantId}
                      className="border-b border-gray-50 hover:bg-gray-50"
                    >
                      <td className="py-2 font-medium">{p.name}</td>
                      <td className="py-2 text-right">
                        {formatPrice(p.price)}
                      </td>
                      <td className="py-2 text-right">
                        {formatPrice(p.costPrice)}
                      </td>
                      <td className="py-2 text-right">
                        {formatPrice(p.profitAmount)}
                      </td>
                      <td className="py-2 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            BADGE_COLORS[p.badge] ?? "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.profitPercentage}% — {p.badge}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(data?.productProfitability ?? []).length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 text-center text-gray-400"
                      >
                        No product data
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Selling Products */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-500" />
              Top Selling Products
            </h2>
            {(data?.topProducts?.length ?? 0) > 0 ? (
              <div className="space-y-3">
                {data!.topProducts.map((p, i) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-gray-400">
                          {p.units} units sold
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">
                      {formatPrice(p.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-6 text-gray-400 text-sm">
                No sales data in this period
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  color,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  badge?: React.ReactNode;
}) {
  const bgMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    emerald: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
    indigo: "bg-indigo-50 text-indigo-600",
  };

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <span
          className={`p-1.5 rounded-lg ${bgMap[color] ?? "bg-gray-50 text-gray-600"}`}
        >
          {icon}
        </span>
        {badge}
      </div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-bold mt-0.5">{value}</p>
    </div>
  );
}
