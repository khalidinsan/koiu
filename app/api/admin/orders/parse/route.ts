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

    // Fetch products + variants for context
    const { data: coffees } = await supabase
      .from("coffees")
      .select("id, name, coffee_variants(id, size, price, available, stock)");

    const productList = (coffees ?? [])
      .map((c) => {
        const variants = (c.coffee_variants ?? [])
          .map(
            (v: { id: string; size: string; price: number }) =>
              `  - ${v.size} (ID: ${v.id}, Rp${v.price})`
          )
          .join("\n");
        return `${c.name} (ID: ${c.id}):\n${variants}`;
      })
      .join("\n");

    const systemPrompt = `You are an order parser for KOIU Coffee (Indonesian coffee shop). Parse natural language order text into structured JSON.

Available products and variants:
${productList}

Size aliases — normalize to exact variant size above:
- "1L", "1 liter", "1liter", "liter", "1000ml", "besar", "literan" → "1 Liter"
- "250ml", "250", "cup", "gelas", "kecil", "small" → "250ml"

Product name matching — match fuzzy, case-insensitive:
- "latte", "cafe latte", "kopi latte" → Cafe Latte
- "palm sugar", "gula aren", "aren" → Palm Sugar
- "pandan" → Pandan
- "caramel", "karamel", "carame", "karame" → Caramel
- "hazelnut", "hazel", "hezelnut" → Hazelnut
- "butterscotch", "butter scotch", "buter scotch", "bs" → Butterscotch

Status keywords (optional, default "pending"):
- "pending", "belum" → "pending"
- "confirmed", "dikonfirmasi", "konfirmasi" → "confirmed"
- "preparing", "proses", "sedang dibuat" → "preparing"
- "ready", "siap", "sudah jadi" → "ready"
- "completed", "selesai", "done" → "completed"
- "cancelled", "batal", "cancel" → "cancelled"

Payment keywords (optional, default "cash"):
- "cash", "tunai", "bayar langsung" → "cash"
- "transfer", "tf", "bank" → "transfer"

Parsing rules:
1. Each line = one order entry. Flexible formats accepted:
   - "[product] [size], [customer]" → e.g. "palm sugar 1 liter, teh euis"
   - "[product] [size] [qty] ([customer1], [customer2])" → e.g. "hazelnut 1L 2 (Rifky, Bu Kiki)"
   - "[product] [size] [qty] [customer]" → e.g. "latte 250ml 3 Ahmad"
   - "[product] [size], [customer], [status]" → e.g. "pandan 1L, Bu Siti, ready"
   - "[product] [size], [customer], [status], [payment]" → e.g. "hazelnut 250ml, Rifky, confirmed, transfer"
   - "[customer]: [product] [size]" → e.g. "Ahmad: caramel 1 liter"
   - Any natural language variation of above
2. Quantity defaults to 1 if not specified.
3. CRITICAL — Multiple customer names in parentheses: "(Name1, Name2)" means create SEPARATE orders, one per customer, each with quantity 1.
   Example: "karamel 1L 2 (Bu Siti, Ahmad)" → TWO separate orders:
   - Bu Siti: 1× Caramel 1 Liter
   - Ahmad: 1× Caramel 1 Liter
   Do NOT give all items to one person. Split evenly. If qty > names, distribute extra to first name.
4. Comma after size usually separates customer name. Use context to distinguish customer name from status/payment keywords.
5. Lines without customer name → customerName = "Unassigned".
6. Multiple items for same customer across lines should be merged into one order (same status/payment).
7. Set "matched" to true ONLY if you found an exact product+variant match from the list above. Set false if unsure.
8. Always use the exact variantId, coffeeId, size, and price from the product list.

Return ONLY a valid JSON (no markdown, no explanation):
{
  "orders": [
    {
      "customerName": "string",
      "status": "pending|confirmed|preparing|ready|completed|cancelled",
      "paymentMethod": "cash|transfer",
      "items": [
        {
          "variantId": "string or null",
          "coffeeId": number or null,
          "productName": "string",
          "size": "string",
          "price": number or 0,
          "quantity": number,
          "matched": boolean
        }
      ]
    }
  ]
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

    // Extract JSON — response_format:json_object may wrap in { orders: [...] }
    let parsed;
    try {
      const raw = JSON.parse(content);
      parsed = Array.isArray(raw) ? raw : raw.orders ?? raw.data ?? [];
    } catch {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error("Could not extract JSON from AI response:", content);
        return NextResponse.json(
          { error: "AI returned invalid format" },
          { status: 502 }
        );
      }
      parsed = JSON.parse(jsonMatch[0]);
    }

    return NextResponse.json({ orders: parsed });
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
