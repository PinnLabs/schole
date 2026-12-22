import { redirect } from "next/navigation";
import { auth, ownerExists } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function startSetup(form: FormData) {
  "use server";
  if ((await ownerExists()) || process.env.SETUP_ENABLED !== "true")
    redirect("/login");
  const token = String(form.get("token") ?? "");
  let url: string | undefined;
  try {
    const result = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/setup",
      },
      headers: new Headers({ "x-schole-setup-token": token }),
    });
    url = result.url;
  } catch {
    redirect("/setup?error=invalid");
  }
  redirect(url || "/setup?error=invalid");
}

export default async function Setup({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if ((await ownerExists()) || process.env.SETUP_ENABLED !== "true")
    redirect("/login");
  const { error } = await searchParams;
  return (
    <main>
      <h1>Set up Scholē</h1>
      {error && <p>Setup could not continue. Check the token and try again.</p>}
      <form action={startSetup}>
        <label htmlFor="token">Setup token</label>{" "}
        <input id="token" name="token" type="password" required />
        <button type="submit">Continue with Google</button>
      </form>
    </main>
  );
}
