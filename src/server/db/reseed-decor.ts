import { eq, inArray } from "drizzle-orm";
import { db, getDbSingleton } from "./index";
import { runMigrations } from "./migrate";
import {
  bankAccounts,
  categories,
  products,
  shippingRates,
  storeSettings,
  users,
} from "./schema";
import { seedMehrayaCatalogItems } from "./seed";
import { pkrToPaisas } from "@/lib/pakistan";

const LEGACY_PLACEHOLDER_PRODUCT_SLUGS = [
  "heavyweight-cotton-overshirt",
  "merino-blend-crewneck-knit",
  "full-grain-leather-cardholder",
  "structured-canvas-weekender",
  "handwoven-cotton-throw-blanket",
  "matte-stoneware-pour-over-set",
  "minimalist-leather-court-sneaker",
  "tailored-relaxed-chino-trouser",
];

const LEGACY_PLACEHOLDER_CATEGORY_SLUGS = [
  "apparel",
  "accessories",
  "home-living",
  "footwear",
];

export async function refreshToMehrayaHomeDecor(): Promise<void> {
  await runMigrations();

  // 1. Remove only temporary placeholder apparel/footwear products & categories
  await db
    .delete(products)
    .where(inArray(products.slug, LEGACY_PLACEHOLDER_PRODUCT_SLUGS));

  await db
    .delete(categories)
    .where(inArray(categories.slug, LEGACY_PLACEHOLDER_CATEGORY_SLUGS));

  // 2. Align free-shipping threshold to Slide 12 (PKR 7,000) for standard zones
  await db
    .update(shippingRates)
    .set({ freeShippingThresholdPaisas: pkrToPaisas(7000) })
    .where(eq(shippingRates.freeShippingThresholdPaisas, pkrToPaisas(5000)));

  // 3. Update placeholder bank account title to MEHRAYA HOME DECOR PVT LTD
  await db
    .update(bankAccounts)
    .set({ accountTitle: "MEHRAYA HOME DECOR PVT LTD" })
    .where(eq(bankAccounts.accountTitle, "STOREFRONT COMMERCE PVT LTD"));

  // 4. Clear stale temporary STOREFRONT brand override if saved earlier
  const brandRow = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.key, "brand_profile"))
    .limit(1);
  if (brandRow[0]) {
    const val = brandRow[0].value as { name?: string };
    if (val?.name === "STOREFRONT") {
      await db
        .delete(storeSettings)
        .where(eq(storeSettings.key, "brand_profile"));
    }
  }

  // 5. Insert official Mehraya Luxury Home Décor collections & pieces
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "super_admin"))
    .limit(1);

  await seedMehrayaCatalogItems(admin?.id ?? 1);
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("reseed-decor.ts");

if (isDirectRun) {
  refreshToMehrayaHomeDecor()
    .then(async () => {
      const { driver, pglite, sqlClient } = getDbSingleton();
      console.log(
        `Mehraya Luxury Home Décor catalogue refreshed successfully (driver: ${driver}).`
      );
      if (pglite) await pglite.close();
      if (sqlClient) await sqlClient.end();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Catalogue refresh failed:", err);
      process.exit(1);
    });
}
