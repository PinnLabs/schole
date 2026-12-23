import { auth, isOwner } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

async function logout() {
  "use server";
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

export default async function Dashboard() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isOwner(session.user.id))) redirect("/login");
  return (
    <main>
      <h1>Dashboard</h1>
      <p>Signed in as {session.user.name}</p>
      <p>
        <Link href="/library">Library</Link>
      </p>
      <p>
        <Link href="/plans">Study plans</Link>
      </p>
      <p>
        <Link href="/study">Study</Link>
      </p>
      <form action={logout}>
        <button type="submit">Sign out</button>
      </form>
    </main>
  );
}
