# Supabase schema implementation plan

Target repository: `cherryherry786/Zafar-Medical-Store`
Implementation branch: `fix/production-readiness-audit`

## Current state

- The connected Supabase project's `public` schema has no application tables.
- The project has no recorded migrations.
- The application contract is currently defined in `src/types/database.ts`.
- The application expects the tables, views, and RPC functions listed below.
- No production database changes have been made.

## Application tables

Create these tables to match the checked-in TypeScript contract:

- `profiles` — one row per `auth.users` user; role defaults to `customer`; only a trusted administrator can change role or blocked status.
- `addresses` — customer-owned delivery addresses.
- `categories` — bilingual catalogue categories.
- `products` — product catalogue, stock, pricing, expiry and prescription flags.
- `product_images` — product image metadata.
- `orders` — immutable customer/order snapshot, payment and fulfilment state.
- `order_items` — order line snapshots; product reference may be null if a product is later removed.
- `order_status_history` — append-only order and payment audit trail.
- `prescriptions` — private customer prescription submissions and pharmacist review metadata.
- `prescription_files` — private Storage object metadata.
- `store_settings` — single row (id = 1), including private payment destination details.
- `delivery_zones` — configurable delivery areas.
- `banners` — storefront banners.
- `contact_messages` — public contact form submissions.

## Required read models

Create these views with `security_invoker = true` and explicit grants:

- `v_public_store_settings` — only public store details; must not expose JazzCash/Easypaisa account identifiers, IBAN, or internal settings.
- `v_shop_products` — active storefront products, category names, effective price, primary image, and 30-day units sold.
- `v_admin_products` — admin inventory view with low-stock and near-expiry flags.
- `v_category_counts` — active categories with active product counts.
- `v_admin_customers` — customer summary for admins only.
- `v_chat_products`, `v_chat_categories`, `v_chat_store_info` — narrowly scoped read-only chatbot views; do not expose customer, order, or prescription data.

## Required database functions

Implement transactional, server-verified RPCs used by the app:

- `create_order` — derive the customer from `auth.uid()`; ignore any client-supplied price/total/user id; lock and validate product rows; verify stock, quantity limits, payment option, prescription requirements and uploaded object ownership; calculate totals from database settings; decrement stock atomically; write order/items/history and prescription/file metadata in one transaction.
- `cancel_my_order` — customer can cancel only their own pending order; restore stock exactly once and append history.
- `admin_update_order_status` — admin-only; enforce allowed transitions and prescription approval gate; restore stock on cancellation and append history.
- `admin_set_payment_status` — admin-only; append history.
- `admin_review_prescription` — admin-only; record reviewer from `auth.uid()`; update linked order prescription state and history.
- `admin_dashboard_stats` — admin-only aggregate dashboard response.

## Security requirements

- Enable RLS on every application table in the exposed `public` schema.
- Profiles are created from `auth.users` by a trigger. Public sign-up cannot choose `role`, `is_blocked`, or another user's id.
- Customers can read/update only their own profile's non-privileged fields, addresses, orders, and prescriptions.
- Customers cannot directly insert or mutate order totals, order items, stock, payment status, order status, prescription review fields, or audit history; order creation/cancellation/review/status changes go through validated RPCs.
- Admin access is determined from a protected database role field, never editable `user_metadata`. Admin role assignment requires an out-of-band trusted bootstrap step.
- Prescription files live in a private `prescriptions` bucket; object paths are scoped to the authenticated user's UUID. Only the owner and verified admins may access them.
- `product-images` and `banner-images` are public-read buckets; writes are admin-only and constrained to the corresponding object path.
- Contact form writes are anonymous inserts with strict field validation; anonymous users cannot read or update messages.
- Explicitly grant Data API table/view/function privileges as required. New public tables are not automatically exposed by default in current Supabase projects.

## Implementation / verification sequence

1. Generate the migration using the Supabase CLI in the repository's local workspace.
2. Review SQL against the service call signatures and TypeScript row types.
3. Apply only to a disposable/local database first; verify all views, RPCs, RLS cases, and Storage policies.
4. Run security/performance/health advisors.
5. Commit the reviewed migration to this branch.
6. Do not apply to the connected production Supabase project or deploy the site without separate explicit approval.

## Current blocker

The Supabase CLI is not installed in the available workspace, and fetching it with `npx` timed out. The migration file has therefore **not** been fabricated with a hand-written timestamp. The schema implementation is intentionally paused before creating a migration until the CLI-generated migration path is available.
