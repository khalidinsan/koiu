import { formatPrice } from "@/lib/utils";

interface HPPCardsProps {
  costPrice: number;
  profitAmount: number;
  profitPercentage: number;
  ingredientCount: number;
}

export default function HPPCards({
  costPrice,
  profitAmount,
  profitPercentage,
  ingredientCount,
}: HPPCardsProps) {
  const cards = [
    {
      label: "HPP (Cost Price)",
      value: formatPrice(costPrice),
      color: "bg-orange-50 text-orange-700",
    },
    {
      label: "Profit Amount",
      value: formatPrice(profitAmount),
      color: profitAmount >= 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700",
    },
    {
      label: "Profit Margin",
      value: `${profitPercentage.toFixed(1)}%`,
      color: profitPercentage >= 40 ? "bg-green-50 text-green-700" : profitPercentage >= 20 ? "bg-yellow-50 text-yellow-700" : "bg-red-50 text-red-700",
    },
    {
      label: "Ingredients",
      value: String(ingredientCount),
      color: "bg-blue-50 text-blue-700",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-2xl p-4 ${card.color}`}
        >
          <p className="text-xs font-medium opacity-75">{card.label}</p>
          <p className="text-lg font-bold mt-1">{card.value}</p>
        </div>
      ))}
    </div>
  );
}
