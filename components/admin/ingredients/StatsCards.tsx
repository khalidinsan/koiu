interface StatsCardsProps {
  total: number;
  active: number;
  lowStock: number;
  outOfStock: number;
}

export default function StatsCards({ total, active, lowStock, outOfStock }: StatsCardsProps) {
  const cards = [
    { label: "Total Ingredients", value: total, color: "bg-blue-50 text-blue-700" },
    { label: "Active", value: active, color: "bg-green-50 text-green-700" },
    { label: "Low Stock", value: lowStock, color: "bg-yellow-50 text-yellow-700" },
    { label: "Out of Stock", value: outOfStock, color: "bg-red-50 text-red-700" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div key={card.label} className={`rounded-2xl p-4 ${card.color}`}>
          <p className="text-xs font-medium opacity-75">{card.label}</p>
          <p className="text-2xl font-bold mt-1">{card.value}</p>
        </div>
      ))}
    </div>
  );
}
