"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  ShoppingCart,
  Users,
  TrendingUp,
  RefreshCw,
  Download,
  Clock,
  CreditCard,
  BarChart3,
  Trophy,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface Summary {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  avgOrderValue: number;
}

interface DailySale {
  date: string;
  orders: number;
  revenue: number;
}

interface StatusItem {
  status: string;
  count: number;
  percentage: number;
}

interface PaymentItem {
  method: string;
  count: number;
  revenue: number;
  percentage: number;
}

interface HourlySale {
  hour: number;
  orders: number;
  revenue: number;
}

interface TopProduct {
  name: string;
  units: number;
  revenue: number;
}

interface ReportData {
  summary: Summary;
  dailySales: DailySale[];
  statusBreakdown: StatusItem[];
  paymentBreakdown: PaymentItem[];
  hourlySales: HourlySale[];
  topProducts: TopProduct[];
}

type Preset = "today" | "yesterday" | "7d" | "30d" | "this_month" | "last_month" | "custom";

function getPresetDates(preset: Preset): { start: string; end: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];

  switch (preset) {
    case "today":
      return { start: fmt(now), end: fmt(now) };
    case "yesterday": {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      return { start: fmt(y), end: fmt(y) };
    }
    case "7d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      return { start: fmt(d), end: fmt(now) };
    }
    case "30d": {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      return { start: fmt(d), end: fmt(now) };
    }
    case "this_month": {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: fmt(s), end: fmt(now) };
    }
    case "last_month": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: fmt(s), end: fmt(e) };
    }
    default:
      return { start: fmt(now), end: fmt(now) };
  }
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  preparing: "bg-orange-100 text-orange-800",
  ready: "bg-green-100 text-green-800",
  completed: "bg-gray-100 text-gray-800",
  cancelled: "bg-red-100 text-red-800",
  unknown: "bg-gray-100 text-gray-500",
};

export default function ReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState<ReportData | null>(null);

  const [preset, setPreset] = useState<Preset>("30d");
  const initial = getPresetDates("30d");
  const [startDate, setStartDate] = useState(initial.start);
  const [endDate, setEndDate] = useState(initial.end);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/reports?startDate=${startDate}&endDate=${endDate}`
      );
      if (res.status === 401) { router.push("/admin/login"); return; }
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error("Fetch reports error:", e);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, router]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handlePreset = (p: Preset) => {
    setPreset(p);
    if (p !== "custom") {
      const { start, end } = getPresetDates(p);
      setStartDate(start);
      setEndDate(end);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/reports/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, endDate }),
      });
      if (res.status === 401) { router.push("/admin/login"); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sales-report-${startDate}-to-${endDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Export error:", e);
    } finally {
      setExporting(false);
    }
  };

  const formatShortDate = (dateStr: string) => {
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(
      new Date(dateStr)
    );
  };

  const presets: { key: Preset; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "7d", label: "Last 7 days" },
    { key: "30d", label: "Last 30 days" },
    { key: "this_month", label: "This month" },
    { key: "last_month", label: "Last month" },
    { key: "custom", label: "Custom range" },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold">Sales Reports</h1>
        <div className="flex gap-2">
          <button
            onClick={fetchReport}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {/* Date filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 space-y-3">
        <div className="flex gap-1.5 flex-wrap">
          {presets.map((p) => (
            <button
              key={p.key}
              onClick={() => handlePreset(p.key)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                preset === p.key
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="flex gap-2 items-center flex-wrap">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-xs text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-20 mb-2" />
              <div className="h-6 bg-gray-200 rounded w-28" />
            </div>
          ))}
        </div>
      ) : data ? (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard icon={DollarSign} label="Total Revenue" value={formatPrice(data.summary.totalRevenue)} color="blue" />
            <SummaryCard icon={ShoppingCart} label="Total Orders" value={String(data.summary.totalOrders)} color="green" />
            <SummaryCard icon={Users} label="Total Customers" value={String(data.summary.totalCustomers)} color="purple" />
            <SummaryCard icon={TrendingUp} label="Avg. Order Value" value={formatPrice(data.summary.avgOrderValue)} color="orange" />
          </div>

          {/* Daily Sales */}
          {data.dailySales.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                Daily Sales
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-2 pr-4 font-medium text-gray-500">Date</th>
                      <th className="text-right py-2 px-4 font-medium text-gray-500">Orders</th>
                      <th className="text-right py-2 pl-4 font-medium text-gray-500">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dailySales.map((day) => (
                      <tr key={day.date} className="border-b border-gray-50">
                        <td className="py-2 pr-4 font-medium">{formatShortDate(day.date)}</td>
                        <td className="py-2 px-4 text-right text-gray-600">{day.orders}</td>
                        <td className="py-2 pl-4 text-right font-medium text-blue-600">{formatPrice(day.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Status & Payment side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Order Status Breakdown */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" />
                Order Status Breakdown
              </h2>
              <div className="space-y-2">
                {data.statusBreakdown.map((s) => (
                  <div key={s.status} className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-lg text-xs font-medium capitalize ${STATUS_COLORS[s.status] || STATUS_COLORS.unknown}`}>
                      {s.status}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-600">{s.count} orders</span>
                      <span className="text-xs font-medium w-12 text-right">{s.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Method Breakdown */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-green-600" />
                Payment Method Breakdown
              </h2>
              {data.paymentBreakdown.length === 0 ? (
                <p className="text-xs text-gray-400">No completed orders in this period.</p>
              ) : (
                <div className="space-y-2">
                  {data.paymentBreakdown.map((p) => (
                    <div key={p.method} className="flex items-center justify-between">
                      <span className="text-xs font-medium capitalize">{p.method}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-600">{p.count} orders</span>
                        <span className="text-xs text-blue-600 font-medium">{formatPrice(p.revenue)}</span>
                        <span className="text-xs font-medium w-12 text-right">{p.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Hourly Sales */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600" />
              Hourly Sales Pattern
            </h2>
            <div className="overflow-x-auto">
              <div className="flex gap-1 items-end min-w-[500px]" style={{ height: 120 }}>
                {data.hourlySales.map((h) => {
                  const maxOrders = Math.max(...data.hourlySales.map((x) => x.orders), 1);
                  const height = (h.orders / maxOrders) * 100;
                  return (
                    <div key={h.hour} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] text-gray-500">{h.orders > 0 ? h.orders : ""}</span>
                      <div
                        className="w-full bg-blue-500 rounded-t transition-all"
                        style={{ height: `${Math.max(height, 2)}%` }}
                        title={`${h.hour}:00 — ${h.orders} orders, ${formatPrice(h.revenue)}`}
                      />
                      <span className="text-[10px] text-gray-400">{h.hour}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Products */}
          {data.topProducts.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                Top Products
              </h2>
              <div className="space-y-2">
                {data.topProducts.map((p, i) => (
                  <div key={p.name} className="flex items-center gap-3">
                    <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold text-white ${
                      i === 0 ? "bg-yellow-500" : i === 1 ? "bg-gray-400" : i === 2 ? "bg-orange-400" : "bg-gray-300"
                    }`}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium truncate block">{p.name}</span>
                    </div>
                    <span className="text-xs text-gray-500">{p.units} units</span>
                    <span className="text-xs font-medium text-blue-600">{formatPrice(p.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">
          No data available.
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: "blue" | "green" | "purple" | "orange";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4">
      <div className="flex items-center gap-2 mb-1">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}
