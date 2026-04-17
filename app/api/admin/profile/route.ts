import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { verifyAdminSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createServiceClient();
    const { data, error } = await supabase
      .from("admin_users")
      .select("id, email, created_at, updated_at")
      .eq("id", Number(session.adminId))
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Profile GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, email, currentPassword, newPassword } = body;

    if (!action || !currentPassword) {
      return NextResponse.json({ error: "Action and current password are required" }, { status: 400 });
    }

    const supabase = await createServiceClient();

    // Fetch current admin with password hash
    const { data: admin, error: fetchErr } = await supabase
      .from("admin_users")
      .select("id, email, password_hash")
      .eq("id", Number(session.adminId))
      .single();

    if (fetchErr || !admin) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    // Verify current password
    const valid = await bcrypt.compare(currentPassword, admin.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 403 });
    }

    if (action === "update_email") {
      if (!email || !email.includes("@")) {
        return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
      }

      const { error } = await supabase
        .from("admin_users")
        .update({ email, updated_at: new Date().toISOString() })
        .eq("id", admin.id);

      if (error) {
        console.error("Email update error:", error);
        return NextResponse.json({ error: "Failed to update email" }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: "Email updated successfully" });
    }

    if (action === "update_password") {
      if (!newPassword || newPassword.length < 8) {
        return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      const { error } = await supabase
        .from("admin_users")
        .update({ password_hash: hash, updated_at: new Date().toISOString() })
        .eq("id", admin.id);

      if (error) {
        console.error("Password update error:", error);
        return NextResponse.json({ error: "Failed to update password" }, { status: 500 });
      }

      return NextResponse.json({ success: true, message: "Password updated successfully" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Profile PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
