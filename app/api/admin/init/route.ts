import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import bcrypt from "bcryptjs";

export async function POST() {
  try {
    const supabase = await createServiceClient();

    // Check if any admin already exists
    const { count, error: countError } = await supabase
      .from("admin_users")
      .select("id", { count: "exact", head: true });

    if (countError) {
      console.error("Error checking admins:", countError);
      return NextResponse.json(
        { error: "Database error" },
        { status: 500 }
      );
    }

    if (count && count > 0) {
      return NextResponse.json(
        { error: "Admin sudah ada. Endpoint ini hanya untuk inisialisasi pertama." },
        { status: 400 }
      );
    }

    const email = "admin@koiucoffee.com";
    const password = "admin123456";
    const passwordHash = await bcrypt.hash(password, 12);

    const { error: insertError } = await supabase
      .from("admin_users")
      .insert({
        email,
        password_hash: passwordHash,
      });

    if (insertError) {
      console.error("Error creating admin:", insertError);
      return NextResponse.json(
        { error: "Gagal membuat akun admin" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      credentials: { email, password },
    });
  } catch (error) {
    console.error("Init error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
