# Single-owner authentication

Set `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in the ignored `.env.local` file. Generate `BETTER_AUTH_SECRET` and `SETUP_TOKEN` as separate random values. Set `SETUP_ENABLED=true` only while enrolling the first owner. Run `pnpm db:migrate` before starting the app.

In Google Cloud Console, create an OAuth 2.0 Web application client. Add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Use the deployed origin and matching `/api/auth/callback/google` URI for a deployed installation. Put the client ID and client secret in the server environment.

Open `/setup`, enter `SETUP_TOKEN`, and continue with the Google account that will own the installation. The token is checked on the server and the setup grant is carried in Better Auth's signed OAuth state. A database claim admits one Google identity; the final owner row is created in the same transaction as Better Auth's user and account records. After setup, set `SETUP_ENABLED=false`. `/login` accepts only the registered Google identity. `/dashboard` checks the session and owner identity on the server.

No password sign-in or public registration is configured. Do not delete the owner row to switch accounts; that is a sensitive recovery operation that needs a deliberate procedure.
