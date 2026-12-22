import { auth, ownerExists } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function login() {
  "use server";
  if (!(await ownerExists())) redirect("/setup");
  let url: string | undefined;
  try {
    const result = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login",
      },
    });
    url = result.url;
  } catch {
    redirect("/login?error=invalid");
  }
  redirect(url || "/login?error=invalid");
}

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const hasOwner = await ownerExists();
  const { error } = await searchParams;
  return (
    <main>
      <h1>Sign in</h1>
      {error && <p>Sign in could not continue.</p>}
      {hasOwner ? (
        <form action={login}>
          <button type="submit">Continue with Google</button>
        </form>
      ) : (
        <p>Setup has not been completed.</p>
      )}
    </main>
  );
}
