import {
  pgTable,
  bigint,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ---------------------------------------------------------------------------
// Shared TypeScript Union Types
// ---------------------------------------------------------------------------

export type UserRole =
  | "customer"
  | "support_staff"
  | "operations_manager"
  | "store_admin"
  | "super_admin";

export type ProductStatus = "draft" | "active" | "archived";

export type InventoryReason =
  | "initial_stock"
  | "manual_adjustment"
  | "order_reserved"
  | "order_cancelled"
  | "order_refunded";

export type CartStatus = "active" | "converted" | "abandoned";

export type DiscountType = "percentage" | "fixed_amount" | "free_shipping";

export type OrderStatus =
  | "pending_confirmation"
  | "awaiting_payment"
  | "awaiting_payment_verification"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentMethod = "cod" | "bank_transfer" | "safepay" | "payfast";

export type PaymentStatus =
  | "unpaid"
  | "submitted_for_verification"
  | "paid"
  | "failed"
  | "partially_refunded"
  | "refunded";

export type FulfillmentStatus =
  | "unfulfilled"
  | "partially_fulfilled"
  | "fulfilled"
  | "returned";

export type CourierCode = "manual" | "postex" | "leopards" | "tcs";

export type PaymentProofStatus = "pending" | "verified" | "rejected";

export type NotificationChannel = "in_app" | "whatsapp" | "sms";

export type NotificationDeliveryStatus =
  | "sent"
  | "skipped_unconfigured"
  | "failed";

export interface ShippingAddressSnapshot {
  recipientName: string;
  phoneE164: string;
  province: string;
  city: string;
  area: string;
  streetAddress: string;
  landmark?: string | null;
  postalCode?: string | null;
}

// ---------------------------------------------------------------------------
// 1. Identity, Sessions & Audit Logging
// ---------------------------------------------------------------------------

export const users = pgTable(
  "users",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    publicId: text("public_id").notNull().unique(),
    email: text("email").notNull(),
    phoneE164: text("phone_e164"),
    passwordHash: text("password_hash").notNull(),
    fullName: text("full_name").notNull(),
    role: text("role").$type<UserRole>().notNull().default("customer"),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("users_email_lower_uidx").on(sql`lower(${t.email})`),
    index("users_role_idx").on(t.role),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("sessions_user_id_idx").on(t.userId),
    index("sessions_expires_at_idx").on(t.expiresAt),
  ]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    actorUserId: bigint("actor_user_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" }
    ),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("audit_logs_actor_idx").on(t.actorUserId),
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_created_at_idx").on(t.createdAt),
  ]
);

// ---------------------------------------------------------------------------
// 2. Customer Addresses, Wishlists & In-App Notifications
// ---------------------------------------------------------------------------

export const customerAddresses = pgTable(
  "customer_addresses",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Home"),
    recipientName: text("recipient_name").notNull(),
    phoneE164: text("phone_e164").notNull(),
    province: text("province").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull(),
    streetAddress: text("street_address").notNull(),
    landmark: text("landmark"),
    postalCode: text("postal_code"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("customer_addresses_user_id_idx").on(t.userId)]
);

export const customerNotifications = pgTable(
  "customer_notifications",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    linkHref: text("link_href"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("customer_notifications_user_id_idx").on(t.userId),
    index("customer_notifications_unread_idx")
      .on(t.userId, t.createdAt)
      .where(sql`${t.isRead} = false`),
  ]
);

// ---------------------------------------------------------------------------
// 3. Catalog: Categories, Products, Media, Options, Variants & Stock Ledger
// ---------------------------------------------------------------------------

export const categories = pgTable(
  "categories",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    parentId: bigint("parent_id", { mode: "number" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    imageUrl: text("image_url"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("categories_parent_id_idx").on(t.parentId)]
);

export const products = pgTable(
  "products",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    publicId: text("public_id").notNull().unique(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    description: text("description").notNull().default(""),
    specifications: jsonb("specifications").$type<Record<string, string>>(),
    status: text("status").$type<ProductStatus>().notNull().default("draft"),
    basePricePaisas: bigint("base_price_paisas", { mode: "number" })
      .notNull()
      .default(0),
    compareAtPricePaisas: bigint("compare_at_price_paisas", { mode: "number" }),
    isFeatured: boolean("is_featured").notNull().default(false),
    isBestseller: boolean("is_bestseller").notNull().default(false),
    isNewArrival: boolean("is_new_arrival").notNull().default(false),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("products_status_created_idx")
      .on(t.createdAt)
      .where(sql`${t.status} = 'active' AND ${t.deletedAt} IS NULL`),
  ]
);

export const productCategories = pgTable(
  "product_categories",
  {
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: bigint("category_id", { mode: "number" })
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("product_categories_pk_uidx").on(t.productId, t.categoryId),
    index("product_categories_category_id_idx").on(t.categoryId),
  ]
);

export const productImages = pgTable(
  "product_images",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    altText: text("alt_text").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("product_images_product_id_idx").on(t.productId)]
);

export const productOptions = pgTable(
  "product_options",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    values: text("values").array().notNull().default(sql`'{}'::text[]`),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_options_product_id_idx").on(t.productId)]
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    barcode: text("barcode"),
    title: text("title").notNull(),
    optionValues: jsonb("option_values")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    pricePaisas: bigint("price_paisas", { mode: "number" }).notNull(),
    compareAtPricePaisas: bigint("compare_at_price_paisas", { mode: "number" }),
    costPricePaisas: bigint("cost_price_paisas", { mode: "number" }),
    weightGrams: integer("weight_grams").notNull().default(250),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    reservedQuantity: integer("reserved_quantity").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("product_variants_product_id_idx").on(t.productId)]
);

export const wishlists = pgTable(
  "wishlists",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("wishlists_user_product_uidx").on(t.userId, t.productId),
    index("wishlists_product_id_idx").on(t.productId),
  ]
);

// ---------------------------------------------------------------------------
// 4. Discounts & Promotions
// ---------------------------------------------------------------------------

export const discounts = pgTable(
  "discounts",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    code: text("code").notNull(),
    description: text("description"),
    type: text("type").$type<DiscountType>().notNull(),
    /** For percentage: whole/decimal percent e.g. 15 = 15%. For fixed_amount: paisas. */
    value: integer("value").notNull(),
    minOrderPaisas: bigint("min_order_paisas", { mode: "number" })
      .notNull()
      .default(0),
    maxDiscountPaisas: bigint("max_discount_paisas", { mode: "number" }),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("discounts_code_upper_uidx").on(sql`upper(${t.code})`)]
);

// ---------------------------------------------------------------------------
// 5. Shopping Carts
// ---------------------------------------------------------------------------

export const carts = pgTable(
  "carts",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    publicId: text("public_id").notNull().unique(),
    userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
      onDelete: "set null",
    }),
    discountId: bigint("discount_id", { mode: "number" }).references(
      () => discounts.id,
      { onDelete: "set null" }
    ),
    status: text("status").$type<CartStatus>().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("carts_user_id_idx").on(t.userId),
    index("carts_discount_id_idx").on(t.discountId),
  ]
);

export const cartItems = pgTable(
  "cart_items",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    cartId: bigint("cart_id", { mode: "number" })
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: bigint("variant_id", { mode: "number" })
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("cart_items_cart_variant_uidx").on(t.cartId, t.variantId),
    index("cart_items_variant_id_idx").on(t.variantId),
  ]
);

// ---------------------------------------------------------------------------
// 6. Orders, Line Items, Payments, Bank Proofs, Shipments & Refunds
// ---------------------------------------------------------------------------

export const orders = pgTable(
  "orders",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderNumber: text("order_number").notNull().unique(),
    trackingToken: text("tracking_token").notNull().unique(),
    userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
      onDelete: "set null",
    }),
    customerEmail: text("customer_email").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhoneE164: text("customer_phone_e164").notNull(),
    status: text("status").$type<OrderStatus>().notNull(),
    paymentMethod: text("payment_method").$type<PaymentMethod>().notNull(),
    paymentStatus: text("payment_status")
      .$type<PaymentStatus>()
      .notNull()
      .default("unpaid"),
    fulfillmentStatus: text("fulfillment_status")
      .$type<FulfillmentStatus>()
      .notNull()
      .default("unfulfilled"),
    currency: text("currency").notNull().default("PKR"),
    subtotalPaisas: bigint("subtotal_paisas", { mode: "number" }).notNull(),
    discountPaisas: bigint("discount_paisas", { mode: "number" })
      .notNull()
      .default(0),
    discountCode: text("discount_code"),
    discountId: bigint("discount_id", { mode: "number" }).references(
      () => discounts.id,
      { onDelete: "set null" }
    ),
    shippingPaisas: bigint("shipping_paisas", { mode: "number" })
      .notNull()
      .default(0),
    shippingMethodName: text("shipping_method_name").notNull(),
    codFeePaisas: bigint("cod_fee_paisas", { mode: "number" })
      .notNull()
      .default(0),
    totalPaisas: bigint("total_paisas", { mode: "number" }).notNull(),
    shippingAddress: jsonb("shipping_address")
      .$type<ShippingAddressSnapshot>()
      .notNull(),
    customerNote: text("customer_note"),
    internalNote: text("internal_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("orders_user_id_idx").on(t.userId),
    index("orders_discount_id_idx").on(t.discountId),
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_phone_idx").on(t.customerPhoneE164),
    index("orders_pending_verification_idx")
      .on(t.createdAt)
      .where(sql`${t.paymentStatus} = 'submitted_for_verification'`),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: bigint("product_id", { mode: "number" }).references(
      () => products.id,
      { onDelete: "set null" }
    ),
    variantId: bigint("variant_id", { mode: "number" }).references(
      () => productVariants.id,
      { onDelete: "set null" }
    ),
    productTitle: text("product_title").notNull(),
    variantTitle: text("variant_title").notNull(),
    sku: text("sku").notNull(),
    imageUrl: text("image_url"),
    quantity: integer("quantity").notNull(),
    unitPricePaisas: bigint("unit_price_paisas", { mode: "number" }).notNull(),
    lineTotalPaisas: bigint("line_total_paisas", { mode: "number" }).notNull(),
    weightGrams: integer("weight_grams").notNull().default(250),
  },
  (t) => [
    index("order_items_order_id_idx").on(t.orderId),
    index("order_items_product_id_idx").on(t.productId),
    index("order_items_variant_id_idx").on(t.variantId),
  ]
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    actorUserId: bigint("actor_user_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" }
    ),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("order_status_history_order_id_idx").on(t.orderId),
    index("order_status_history_actor_idx").on(t.actorUserId),
  ]
);

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    variantId: bigint("variant_id", { mode: "number" })
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    actorUserId: bigint("actor_user_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" }
    ),
    orderId: bigint("order_id", { mode: "number" }).references(() => orders.id, {
      onDelete: "set null",
    }),
    changeQuantity: integer("change_quantity").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    reason: text("reason").$type<InventoryReason>().notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("inventory_movements_variant_id_idx").on(t.variantId),
    index("inventory_movements_order_id_idx").on(t.orderId),
    index("inventory_movements_actor_idx").on(t.actorUserId),
  ]
);

export const bankAccounts = pgTable("bank_accounts", {
  id: bigint("id", { mode: "number" })
    .primaryKey()
    .generatedAlwaysAsIdentity(),
  bankName: text("bank_name").notNull(),
  accountTitle: text("account_title").notNull(),
  accountNumber: text("account_number").notNull(),
  iban: text("iban").notNull(),
  raastId: text("raast_id"),
  instructions: text("instructions"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const paymentTransactions = pgTable(
  "payment_transactions",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").$type<PaymentMethod>().notNull(),
    providerReference: text("provider_reference"),
    amountPaisas: bigint("amount_paisas", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("PKR"),
    status: text("status").notNull().default("pending"),
    rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("payment_transactions_order_id_idx").on(t.orderId)]
);

export const paymentProofs = pgTable(
  "payment_proofs",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    bankAccountId: bigint("bank_account_id", { mode: "number" }).references(
      () => bankAccounts.id,
      { onDelete: "set null" }
    ),
    payerName: text("payer_name").notNull(),
    transactionReference: text("transaction_reference").notNull(),
    amountPaisas: bigint("amount_paisas", { mode: "number" }).notNull(),
    receiptUrl: text("receipt_url").notNull(),
    status: text("status")
      .$type<PaymentProofStatus>()
      .notNull()
      .default("pending"),
    reviewedByUserId: bigint("reviewed_by_user_id", {
      mode: "number",
    }).references(() => users.id, { onDelete: "set null" }),
    reviewNote: text("review_note"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("payment_proofs_order_id_idx").on(t.orderId),
    index("payment_proofs_bank_account_id_idx").on(t.bankAccountId),
    index("payment_proofs_status_idx").on(t.status, t.createdAt),
  ]
);

export const shipments = pgTable(
  "shipments",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    courierCode: text("courier_code").$type<CourierCode>().notNull(),
    courierName: text("courier_name").notNull(),
    trackingNumber: text("tracking_number").notNull(),
    trackingUrl: text("tracking_url"),
    awbLabelUrl: text("awb_label_url"),
    status: text("status").notNull().default("dispatched"),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("shipments_order_id_idx").on(t.orderId),
    index("shipments_tracking_number_idx").on(t.trackingNumber),
  ]
);

export const refunds = pgTable(
  "refunds",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" })
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    actorUserId: bigint("actor_user_id", { mode: "number" }).references(
      () => users.id,
      { onDelete: "set null" }
    ),
    amountPaisas: bigint("amount_paisas", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    method: text("method").notNull().default("manual_bank_transfer"),
    reference: text("reference"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("refunds_order_id_idx").on(t.orderId)]
);

// ---------------------------------------------------------------------------
// 7. Shipping Zones, Store Settings, Integration Configs & Notification Logs
// ---------------------------------------------------------------------------

export const shippingZones = pgTable("shipping_zones", {
  id: bigint("id", { mode: "number" })
    .primaryKey()
    .generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  provinces: text("provinces").array().notNull().default(sql`'{}'::text[]`),
  cities: text("cities").array().notNull().default(sql`'{}'::text[]`),
  priority: integer("priority").notNull().default(10),
  isDefault: boolean("is_default").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const shippingRates = pgTable(
  "shipping_rates",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    zoneId: bigint("zone_id", { mode: "number" })
      .notNull()
      .references(() => shippingZones.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    baseRatePaisas: bigint("base_rate_paisas", { mode: "number" }).notNull(),
    freeShippingThresholdPaisas: bigint("free_shipping_threshold_paisas", {
      mode: "number",
    }),
    baseWeightGrams: integer("base_weight_grams").notNull().default(1000),
    perKgSurchargePaisas: bigint("per_kg_surcharge_paisas", { mode: "number" })
      .notNull()
      .default(0),
    estimatedDaysMin: integer("estimated_days_min").notNull().default(2),
    estimatedDaysMax: integer("estimated_days_max").notNull().default(4),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [index("shipping_rates_zone_id_idx").on(t.zoneId)]
);

export const storeSettings = pgTable("store_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const integrationConfigs = pgTable(
  "integration_configs",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    providerType: text("provider_type").notNull(), // payment | courier | storage | notification
    providerKey: text("provider_key").notNull(), // safepay | payfast | postex | leopards | tcs | s3 | cloudinary | whatsapp | sms
    isEnabled: boolean("is_enabled").notNull().default(false),
    publicConfig: jsonb("public_config")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    encryptedSecrets: text("encrypted_secrets"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("integration_configs_type_key_uidx").on(
      t.providerType,
      t.providerKey
    ),
  ]
);

export const notificationLogs = pgTable(
  "notification_logs",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    orderId: bigint("order_id", { mode: "number" }).references(() => orders.id, {
      onDelete: "set null",
    }),
    userId: bigint("user_id", { mode: "number" }).references(() => users.id, {
      onDelete: "set null",
    }),
    channel: text("channel").$type<NotificationChannel>().notNull(),
    recipient: text("recipient").notNull(),
    eventType: text("event_type").notNull(),
    messagePreview: text("message_preview").notNull(),
    status: text("status").$type<NotificationDeliveryStatus>().notNull(),
    providerResponse: text("provider_response"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("notification_logs_order_id_idx").on(t.orderId),
    index("notification_logs_created_at_idx").on(t.createdAt),
  ]
);
