import { cookies } from "next/headers";

export interface AdminSession {
  adminId: string;
}

export async function verifyAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("admin_session");

  if (!sessionCookie?.value) {
    return null;
  }

  try {
    const decoded = Buffer.from(sessionCookie.value, "base64").toString("utf-8");
    const [adminId, timestamp] = decoded.split(":");

    if (!adminId || !timestamp) {
      return null;
    }

    // Expire after 24 hours
    const sessionAge = Date.now() - parseInt(timestamp, 10);
    if (sessionAge > 24 * 60 * 60 * 1000) {
      return null;
    }

    return { adminId };
  } catch {
    return null;
  }
}
