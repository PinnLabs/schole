import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isOwner } from "@/lib/auth";

export async function requireOwner() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isOwner(session.user.id))) redirect("/login");
  return session.user;
}
