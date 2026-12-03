# Supabase schema implementation plan

Target repository: `cherryherry786/Zafar-Medical-Store`
Implementation branch: `fix/production-readiness-audit`

## Current state

- The connected Supabase project's `public` schema has no application tables.
- The project has no recorded migrations.
- The application contract is currently defined in `src/types/database.ts`.
- The application expects the tables, views, and RPC functions listed below.
- The storefront catalogue schema and RLS migrations have now been applied to the connected Supabase project.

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

1. The storefront-specific migrations are committed in `supabase/migrations/` and applied to the connected Supabase project.
2. The public catalogue views and category list are created; product inventory is intentionally empty until real stock is supplied.
3. Security and health advisors report no lints for the applied catalogue setup.
4. Remaining application tables, order RPCs, private prescription storage, settings views, and chat views still require implementation and verification.
5. Do not treat this partial catalogue schema as authorization to accept live orders or prescriptions.

## Scope note

This is a staged storefront/catalogue migration, not the complete pharmacy backend. Real product inventory and verified store/payment details must be entered by the store owner before taking orders. The full orders, prescriptions, Storage, and admin workflows remain to be implemented.


## Production backend provisioning update — 2026-12-03

The connected production database was provisioned directly and verified after the initial staged storefront setup:

- Added the missing application tables: addresses, delivery_zones, orders, order_items, order_status_history, prescriptions, prescription_files, and contact_messages. RLS is enabled on all eight.
- Added v_public_store_settings and v_admin_customers read models. The public settings view is limited to public store information; payment destination identifiers are not exposed.
- Added transactional RPCs for order creation/cancellation, admin order/payment status changes, prescription review, and dashboard statistics. RPCs validate the signed-in user and/or admin role and use server-side prices and stock.
- Created the private prescriptions bucket and public product-images/banner-images buckets with owner/admin storage policies.
- Corrected the public store-settings read policy to expose only public settings keys.

Important reconciliation note: these production DDL changes were applied with the connected database SQL tool and are not yet represented by a matching checked-in migration file or migration-history entry. Do not run future schema changes until a replayable migration is committed and the migration history is reconciled. Product catalogue is still empty; real stock, prices, expiry dates, pharmacy licence information, and verified payment destinations must be entered by the owner. Live end-to-end order and prescription tests are still outstanding.


## Live storefront check — 2026-12-03 (follow-up)

- Production catalogue currently contains 1 active product: Panadol, stock 20, list price Rs 100, sale price Rs 60.
- Production orders table currently contains 0 records. The visible WhatsApp buttons create a prefilled WhatsApp message directly from the browser; they do not call `ordersService.createOrder` and therefore do not create a database order or decrement stock. Orders received manually in WhatsApp must not be assumed to appear in the Admin Orders screen. Automatic sync requires WhatsApp Business Platform credentials/webhook configuration; manual capture requires an admin-created order workflow.
- Production delivery_zones currently contains 0 rows. Checkout was adjusted to accept a customer-entered area until the owner configures delivery zones, and the city field no longer submits the fake default “Your city”.
- Latest Add to Cart fix is deployed. The latest checkout area/city changes are being deployed and CI is running.
- The WhatsApp order reported by the owner is a manually received message; no WhatsApp message contents were available to import or reconcile.
