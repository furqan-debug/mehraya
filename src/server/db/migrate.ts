import { sql } from "drizzle-orm";
import { db, getDbSingleton } from "./index";

/**
 * Idempotent PostgreSQL schema migration script.
 * Works identically on external PostgreSQL (DATABASE_URL) and embedded PGlite.
 */
const MIGRATION_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    phone_e164 TEXT,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_role_check CHECK (role IN ('customer', 'support_staff', 'operations_manager', 'store_admin', 'super_admin'))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uidx ON users (lower(email))`,
  `CREATE INDEX IF NOT EXISTS users_role_idx ON users (role)`,

  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id)`,
  `CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at)`,

  `CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs (actor_user_id)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs (entity_type, entity_id)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at DESC)`,

  `CREATE TABLE IF NOT EXISTS customer_addresses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT 'Home',
    recipient_name TEXT NOT NULL,
    phone_e164 TEXT NOT NULL,
    province TEXT NOT NULL,
    city TEXT NOT NULL,
    area TEXT NOT NULL,
    street_address TEXT NOT NULL,
    landmark TEXT,
    postal_code TEXT,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS customer_addresses_user_id_idx ON customer_addresses (user_id)`,

  `CREATE TABLE IF NOT EXISTS customer_notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_href TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS customer_notifications_user_id_idx ON customer_notifications (user_id)`,
  `CREATE INDEX IF NOT EXISTS customer_notifications_unread_idx ON customer_notifications (user_id, created_at DESC) WHERE is_read = FALSE`,

  `CREATE TABLE IF NOT EXISTS categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS categories_parent_id_idx ON categories (parent_id)`,

  `CREATE TABLE IF NOT EXISTS products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    subtitle TEXT,
    description TEXT NOT NULL DEFAULT '',
    specifications JSONB,
    status TEXT NOT NULL DEFAULT 'draft',
    base_price_paisas BIGINT NOT NULL DEFAULT 0,
    compare_at_price_paisas BIGINT,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
    is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
    tags TEXT[] NOT NULL DEFAULT '{}'::text[],
    seo_title TEXT,
    seo_description TEXT,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT products_status_check CHECK (status IN ('draft', 'active', 'archived')),
    CONSTRAINT products_base_price_nonneg CHECK (base_price_paisas >= 0)
  )`,
  `CREATE INDEX IF NOT EXISTS products_status_created_idx ON products (created_at DESC) WHERE status = 'active' AND deleted_at IS NULL`,
  `CREATE INDEX IF NOT EXISTS products_fts_idx ON products USING GIN (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(description, '')))`,

  `CREATE TABLE IF NOT EXISTS product_categories (
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS product_categories_pk_uidx ON product_categories (product_id, category_id)`,
  `CREATE INDEX IF NOT EXISTS product_categories_category_id_idx ON product_categories (category_id)`,

  `CREATE TABLE IF NOT EXISTS product_images (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    alt_text TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS product_images_product_id_idx ON product_images (product_id)`,

  `CREATE TABLE IF NOT EXISTS product_options (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    values TEXT[] NOT NULL DEFAULT '{}'::text[],
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS product_options_product_id_idx ON product_options (product_id)`,

  `CREATE TABLE IF NOT EXISTS product_variants (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku TEXT NOT NULL UNIQUE,
    barcode TEXT,
    title TEXT NOT NULL,
    option_values JSONB NOT NULL DEFAULT '{}'::jsonb,
    price_paisas BIGINT NOT NULL,
    compare_at_price_paisas BIGINT,
    cost_price_paisas BIGINT,
    weight_grams INTEGER NOT NULL DEFAULT 250,
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    reserved_quantity INTEGER NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT product_variants_price_nonneg CHECK (price_paisas >= 0),
    CONSTRAINT product_variants_stock_nonneg CHECK (stock_quantity >= 0),
    CONSTRAINT product_variants_reserved_nonneg CHECK (reserved_quantity >= 0)
  )`,
  `CREATE INDEX IF NOT EXISTS product_variants_product_id_idx ON product_variants (product_id)`,

  `CREATE TABLE IF NOT EXISTS wishlists (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wishlists_user_product_uidx ON wishlists (user_id, product_id)`,
  `CREATE INDEX IF NOT EXISTS wishlists_product_id_idx ON wishlists (product_id)`,

  `CREATE TABLE IF NOT EXISTS discounts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,
    value INTEGER NOT NULL,
    min_order_paisas BIGINT NOT NULL DEFAULT 0,
    max_discount_paisas BIGINT,
    usage_limit INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT discounts_type_check CHECK (type IN ('percentage', 'fixed_amount', 'free_shipping')),
    CONSTRAINT discounts_value_nonneg CHECK (value >= 0)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS discounts_code_upper_uidx ON discounts (upper(code))`,

  `CREATE TABLE IF NOT EXISTS carts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    public_id TEXT NOT NULL UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    discount_id BIGINT REFERENCES discounts(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS carts_user_id_idx ON carts (user_id)`,
  `CREATE INDEX IF NOT EXISTS carts_discount_id_idx ON carts (discount_id)`,

  `CREATE TABLE IF NOT EXISTS cart_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cart_id BIGINT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    variant_id BIGINT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT cart_items_qty_pos CHECK (quantity > 0)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cart_items_cart_variant_uidx ON cart_items (cart_id, variant_id)`,
  `CREATE INDEX IF NOT EXISTS cart_items_variant_id_idx ON cart_items (variant_id)`,

  `CREATE TABLE IF NOT EXISTS orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_number TEXT NOT NULL UNIQUE,
    tracking_token TEXT NOT NULL UNIQUE,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone_e164 TEXT NOT NULL,
    status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'unpaid',
    fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled',
    currency TEXT NOT NULL DEFAULT 'PKR',
    subtotal_paisas BIGINT NOT NULL,
    discount_paisas BIGINT NOT NULL DEFAULT 0,
    discount_code TEXT,
    discount_id BIGINT REFERENCES discounts(id) ON DELETE SET NULL,
    shipping_paisas BIGINT NOT NULL DEFAULT 0,
    shipping_method_name TEXT NOT NULL,
    cod_fee_paisas BIGINT NOT NULL DEFAULT 0,
    total_paisas BIGINT NOT NULL,
    shipping_address JSONB NOT NULL,
    customer_note TEXT,
    internal_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id)`,
  `CREATE INDEX IF NOT EXISTS orders_discount_id_idx ON orders (discount_id)`,
  `CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders (customer_phone_e164)`,
  `CREATE INDEX IF NOT EXISTS orders_pending_verification_idx ON orders (created_at ASC) WHERE payment_status = 'submitted_for_verification'`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
    variant_id BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
    product_title TEXT NOT NULL,
    variant_title TEXT NOT NULL,
    sku TEXT NOT NULL,
    image_url TEXT,
    quantity INTEGER NOT NULL,
    unit_price_paisas BIGINT NOT NULL,
    line_total_paisas BIGINT NOT NULL,
    weight_grams INTEGER NOT NULL DEFAULT 250
  )`,
  `CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id)`,
  `CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON order_items (product_id)`,
  `CREATE INDEX IF NOT EXISTS order_items_variant_id_idx ON order_items (variant_id)`,

  `CREATE TABLE IF NOT EXISTS order_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    from_status TEXT,
    to_status TEXT NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS order_status_history_order_id_idx ON order_status_history (order_id)`,
  `CREATE INDEX IF NOT EXISTS order_status_history_actor_idx ON order_status_history (actor_user_id)`,

  `CREATE TABLE IF NOT EXISTS inventory_movements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    variant_id BIGINT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    change_quantity INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    reason TEXT NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS inventory_movements_variant_id_idx ON inventory_movements (variant_id)`,
  `CREATE INDEX IF NOT EXISTS inventory_movements_order_id_idx ON inventory_movements (order_id)`,
  `CREATE INDEX IF NOT EXISTS inventory_movements_actor_idx ON inventory_movements (actor_user_id)`,

  `CREATE TABLE IF NOT EXISTS bank_accounts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    bank_name TEXT NOT NULL,
    account_title TEXT NOT NULL,
    account_number TEXT NOT NULL,
    iban TEXT NOT NULL,
    raast_id TEXT,
    instructions TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS payment_transactions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_reference TEXT,
    amount_paisas BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'PKR',
    status TEXT NOT NULL DEFAULT 'pending',
    raw_payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS payment_transactions_order_id_idx ON payment_transactions (order_id)`,

  `CREATE TABLE IF NOT EXISTS payment_proofs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    bank_account_id BIGINT REFERENCES bank_accounts(id) ON DELETE SET NULL,
    payer_name TEXT NOT NULL,
    transaction_reference TEXT NOT NULL,
    amount_paisas BIGINT NOT NULL,
    receipt_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewed_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    review_note TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT payment_proofs_status_check CHECK (status IN ('pending', 'verified', 'rejected'))
  )`,
  `CREATE INDEX IF NOT EXISTS payment_proofs_order_id_idx ON payment_proofs (order_id)`,
  `CREATE INDEX IF NOT EXISTS payment_proofs_bank_account_id_idx ON payment_proofs (bank_account_id)`,
  `CREATE INDEX IF NOT EXISTS payment_proofs_status_idx ON payment_proofs (status, created_at ASC)`,

  `CREATE TABLE IF NOT EXISTS shipments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    courier_code TEXT NOT NULL,
    courier_name TEXT NOT NULL,
    tracking_number TEXT NOT NULL,
    tracking_url TEXT,
    awb_label_url TEXT,
    status TEXT NOT NULL DEFAULT 'dispatched',
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS shipments_order_id_idx ON shipments (order_id)`,
  `CREATE INDEX IF NOT EXISTS shipments_tracking_number_idx ON shipments (tracking_number)`,

  `CREATE TABLE IF NOT EXISTS refunds (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    amount_paisas BIGINT NOT NULL,
    reason TEXT NOT NULL,
    method TEXT NOT NULL DEFAULT 'manual_bank_transfer',
    reference TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS refunds_order_id_idx ON refunds (order_id)`,

  `CREATE TABLE IF NOT EXISTS shipping_zones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    provinces TEXT[] NOT NULL DEFAULT '{}'::text[],
    cities TEXT[] NOT NULL DEFAULT '{}'::text[],
    priority INTEGER NOT NULL DEFAULT 10,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS shipping_rates (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    zone_id BIGINT NOT NULL REFERENCES shipping_zones(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    base_rate_paisas BIGINT NOT NULL,
    free_shipping_threshold_paisas BIGINT,
    base_weight_grams INTEGER NOT NULL DEFAULT 1000,
    per_kg_surcharge_paisas BIGINT NOT NULL DEFAULT 0,
    estimated_days_min INTEGER NOT NULL DEFAULT 2,
    estimated_days_max INTEGER NOT NULL DEFAULT 4,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE INDEX IF NOT EXISTS shipping_rates_zone_id_idx ON shipping_rates (zone_id)`,

  `CREATE TABLE IF NOT EXISTS store_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS integration_configs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_type TEXT NOT NULL,
    provider_key TEXT NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    public_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    encrypted_secrets TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS integration_configs_type_key_uidx ON integration_configs (provider_type, provider_key)`,

  `CREATE TABLE IF NOT EXISTS notification_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    channel TEXT NOT NULL,
    recipient TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message_preview TEXT NOT NULL,
    status TEXT NOT NULL,
    provider_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS notification_logs_order_id_idx ON notification_logs (order_id)`,
  `CREATE INDEX IF NOT EXISTS notification_logs_created_at_idx ON notification_logs (created_at DESC)`,
];

export async function runMigrations(): Promise<void> {
  for (const statement of MIGRATION_STATEMENTS) {
    await db.execute(sql.raw(statement));
  }
}

// Execute when invoked directly via `npm run db:migrate`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("migrate.ts");

if (isDirectRun) {
  runMigrations()
    .then(async () => {
      const { driver, pglite, sqlClient } = getDbSingleton();
      console.log(`Migrations applied successfully using driver: ${driver}`);
      if (pglite) await pglite.close();
      if (sqlClient) await sqlClient.end();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
