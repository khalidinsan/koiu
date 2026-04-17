"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Settings2,
  ArrowUpRight,
  ArrowDownRight,
  RotateCcw,
} from "lucide-react";
import BalanceOverrideModal from "@/components/admin/cashflow/BalanceOverrideModal";

interface Transaction {
  id: string;
  type: "income" | "expense" | "override";
  label: string;
  description: string;
  amount: number;
  paymentMethod: string | null;
  date: string | null;
}

interface CashFlowData {
  startingBalance: number;
  totalIncome: number;
  totalExpenses: number;
  endingBalance: number;
  transactions: Transaction[];
}

export default function CashFlowPage() {
  const router = useRouter();
  const [data, setData] = useState<CashFlowData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOverride, setShowOverride] = useState(false);

  // Period: this month by default
  const now = new Date();
  const [startDate, setStartDate] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState(
    now.toISOString().split("T")[0]
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate + "T23:59:59").toISOString(),
      });

      const res = await fetch(`/api/admin/cashflow?${params}`);
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const d = await res.json();
      setData(d);
    } catch (e) {
      console.error("Fetch cash flow error:", e);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatCurrency = (n: number) =>
    `Rp ${Math.abs(n).toLocaleString("id-ID")}`;

  const formatDate = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold">Cash Flow</h1>
        <button
          onClick={() => setShowOverride(true)}
          className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-sm rounded-xl hover:bg-gray-50 transition-colors"
        >
          <Settings2 className="w-4 h-4" />
          Override Saldo
        </button>
      </div>

      {/* Period Filter */}
      <div className="flex items-center gap-2 mb-4">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="text-gray-400 text-sm">—</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                <Wallet className="w-3.5 h-3.5" />
                Saldo Awal
              </div>
              <p className="text-lg font-semibold">
                {formatCurrency(data.startingBalance)}
              </p>
            </div>
            <div className="bg-white border border-green-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-green-600 mb-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Pemasukan
              </div>
              <p className="text-lg font-semibold text-green-700">
                +{formatCurrency(data.totalIncome)}
              </p>
            </div>
            <div className="bg-white border border-red-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-xs text-red-600 mb-1">
                <TrendingDown className="w-3.5 h-3.5" />
                Pengeluaran
              </div>
              <p className="text-lg font-semibold text-red-700">
                -{formatCurrency(data.totalExpenses)}
              </p>
            </div>
            <div className={`bg-white border rounded-xl p-4 ${
              data.endingBalance >= 0 ? "border-blue-200" : "border-red-200"
            }`}>
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                <Wallet className="w-3.5 h-3.5" />
                Saldo Akhir
              </div>
              <p className={`text-lg font-bold ${
                data.endingBalance >= 0 ? "text-blue-700" : "text-red-700"
              }`}>
                {data.endingBalance < 0 ? "-" : ""}{formatCurrency(data.endingBalance)}
              </p>
            </div>
          </div>

          {/* Transaction List */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-medium text-gray-700">Riwayat Transaksi</h2>
            </div>
            {data.transactions.length === 0 ? (
              <div className="px-4 py-12 text-center text-gray-400 text-sm">
                Belum ada transaksi dalam periode ini
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {data.transactions.map((tx) => (
                  <div
                    key={`${tx.type}-${tx.id}`}
                    className="flex items-center px-4 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        tx.type === "income"
                          ? "bg-green-100"
                          : tx.type === "expense"
                          ? "bg-red-100"
                          : "bg-blue-100"
                      }`}
                    >
                      {tx.type === "income" ? (
                        <ArrowUpRight className="w-4 h-4 text-green-600" />
                      ) : tx.type === "expense" ? (
                        <ArrowDownRight className="w-4 h-4 text-red-600" />
                      ) : (
                        <RotateCcw className="w-4 h-4 text-blue-600" />
                      )}
                    </div>
                    <div className="ml-3 flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {tx.label}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {tx.description}
                      </p>
                    </div>
                    <div className="ml-3 text-right flex-shrink-0">
                      <p
                        className={`text-sm font-medium ${
                          tx.type === "income"
                            ? "text-green-700"
                            : tx.type === "expense"
                            ? "text-red-700"
                            : "text-blue-700"
                        }`}
                      >
                        {tx.type === "income"
                          ? "+"
                          : tx.type === "expense"
                          ? "-"
                          : ""}
                        {formatCurrency(tx.amount)}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {formatDate(tx.date)}
                        {tx.paymentMethod && (
                          <span className="ml-1 capitalize">{tx.paymentMethod}</span>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}

      {showOverride && data && (
        <BalanceOverrideModal
          currentBalance={data.endingBalance}
          onClose={() => setShowOverride(false)}
          onSuccess={() => {
            setShowOverride(false);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
