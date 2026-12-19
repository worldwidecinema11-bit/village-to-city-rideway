<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Architecture

- Money and ride state change only through Postgres `SECURITY DEFINER` functions (`request_ride`, `accept_ride`, `start_ride`, `complete_ride`, `admin_recharge_wallet`, …); tables `rides`, `drivers`, `wallet_transactions` grant only `SELECT` to the app. Why: fares, wallet balances and commission must not be writable from the browser.
- All stored amounts are in the base currency (INR); convert for display with `useCurrency().money()`. Why: one ledger currency keeps wallet and commission maths exact.
- `src/lib/fare.ts` mirrors the SQL fare and commission formulas for live estimates; change both together and keep `src/test/fare.test.ts` passing. Why: the estimate shown must equal what the database charges.
- The ride start OTP lives in `ride_otps`, readable only by the customer; drivers verify it through `start_ride`. Why: the driver must never be able to read the code.
- Admin access comes from `user_roles` via `has_role`; emails in `admin_emails` get the role at sign-up. Why: roles must not be client-editable.
- Leaflet is browser-only: render maps through `components/MapView.tsx` (lazy + `ClientOnly`), never import `RouteMap` directly. Why: SSR evaluates imports.
- Place search uses Photon and road distance uses OSRM (`src/lib/geo.ts`), both keyless public services. Why: worldwide coverage without API keys.
- Signed-in data is read in the browser with `useQuery` + the Supabase client under RLS; only public data (pricing, settings) loads in route loaders. Why: SSR has no user session.
- Driver documents are images only, locked by a trigger and storage policies once `drivers.submitted_at` is set or the driver is approved; drivers call `reopen_driver_application` to change them. Why: files must not be swapped after they were checked.
- A ride's commission is fixed in `complete_ride` and moves only when payment is confirmed (`confirm_cash_payment` for cash). Why: online payments split at the gateway, so the wallet is charged only for cash.
- Drivers send GPS only through `useDriverBroadcast` → `update_driver_location`, mounted once in `DriverDashboard`; rides are assigned by the `match_ride` trigger, not by the browser. Why: one location writer, and matching must not be client-controlled.
- Any extra Leaflet map (such as `admin/LiveMapCanvas.tsx`) is a default export loaded with `lazy` behind `ClientOnly` and shares `components/leaflet-kit.ts`. Why: SSR evaluates imports.
