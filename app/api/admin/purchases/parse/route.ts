import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OpenAI API key not configured" },
      { status: 500 }
    );
  }

  try {
    const { text } = await request.json();

    if (!text?.trim()) {
      return NextResponse.json(
        { error: "Text input required" },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();

    const { data: ingredients } = await supabase
      .from("ingredients")
      .select("id, name, unit, cost_per_unit, package_size, package_price, current_stock")
      .eq("is_active", true)
      .order("name");

    const ingredientList = (ingredients ?? [])
      .map(
        (i) =>
          `${i.name} (ID: ${i.id}, unit: ${i.unit}, pkg_size: ${i.package_size ?? "N/A"}, pkg_price: Rp${i.package_price ?? 0}, stock: ${i.current_stock ?? 0})`
      )
      .join("\n");

    const systemPrompt = `You are a purchase parser for KOIU Coffee (Indonesian coffee shop). Parse natural language purchase/procurement text into structured JSON.

Available ingredients:
${ingredientList}

Name matching — match fuzzy, case-insensitive:
- "susu", "fresh milk", "susu segar" → Fresh Milk
- "kopi", "arabica", "biji kopi" → Biji Kopi Arabica
- "creamer" → Creamer
- "brown sugar", "gula aren", "brown sugar syrup" → Brown Sugar Syrup
- "hazelnut", "sirup hazelnut", "hazel" → Sirup Hazelnut
- "caramel", "karamel", "sirup caramel", "sirum caramel" → Sirum Caramel
- "butterscotch", "bs", "sirup butterscotch" → Sirup Butterscotch
- "pandan", "sirup pandan" → Sirup Pandan
- "botol 1l", "botol liter", "botol besar" → Botol 1 Liter
- "botol 250", "botol kecil", "cup" → Botol 250ml

Payment keywords (optional, default "cash"):
- "cash", "tunai" → "cash"
- "transfer", "tf", "bank" → "transfer"

Parsing rules:
1. Each line = one purchase item. Flexible formats:
   - "[ingredient] [qty], [price]" → e.g. "fresh milk 5, 16700"
   - "[ingredient] [qty] @ [price]" → e.g. "sirup hazelnut 2 @ 46000"
   - "[ingredient] [qty]x[price]" → e.g. "creamer 3x30000"
   - "[ingredient] [qty]" → use last known package_price
   - Natural language: "beli susu 5 pack harga 17000"
2. Quantity defaults to 1 if not specified.
3. Price is PER PACKAGE, not per unit.
4. If no price given, use the ingredient's current package_price from the list above.
5. Use the ingredient's package_size for stock calculation.
6. Set "matched" to true ONLY if you found an exact ingredient match. Set false if unsure.
7. Payment method applies to the whole purchase, not per item.
8. Supplier name: if mentioned (e.g. "dari Toko ABC" or "supplier: ABC"), extract it.

Return ONLY valid JSON (no markdown, no explanation):
{
  "items": [
    {
      "ingredientId": number or null,
      "ingredientName": "string",
      "quantity": number,
      "packageSize": number or null,
      "unitPrice": number,
      "subtotal": number,
      "matched": boolean
    }
  ],
  "supplierName": "string or null",
  "paymentMethod": "cash|transfer"
}`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text.trim() },
        ],
        temperature: 0,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      console.error("OpenAI error:", errData);
      return NextResponse.json(
        { error: "AI parsing failed" },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "";

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      console.error("Could not parse AI response:", content);
      return NextResponse.json(
        { error: "AI returned invalid format" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      items: parsed.items ?? [],
      supplierName: parsed.supplierName ?? null,
      paymentMethod: parsed.paymentMethod ?? "cash",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return NextResponse.json({ error: "AI request timed out" }, { status: 504 });
    }
    console.error("Parse error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
