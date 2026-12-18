import { eq, sql } from "drizzle-orm";
import { ulid } from "ulid";
import { db, getDbSingleton } from "./index";
import { runMigrations } from "./migrate";
import {
  bankAccounts,
  categories,
  discounts,
  inventoryMovements,
  productCategories,
  productImages,
  productOptions,
  products,
  productVariants,
  shippingRates,
  shippingZones,
  users,
} from "./schema";
import { hashPassword } from "@/server/auth/password";
import { pkrToPaisas } from "@/lib/pakistan";

export async function runSeed(): Promise<void> {
  await runMigrations();

  // 1. Seed Super Admin & Sample Customer (idempotent)
  const adminEmail = "admin@storefront.example.pk";
  const existingAdmin = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${adminEmail}`)
    .limit(1);

  let adminId = existingAdmin[0]?.id;
  if (!adminId) {
    const [created] = await db
      .insert(users)
      .values({
        publicId: ulid(),
        email: adminEmail,
        phoneE164: "+923001112233",
        passwordHash: await hashPassword("Admin@123456"),
        fullName: "Store Administrator",
        role: "super_admin",
        isActive: true,
      })
      .returning({ id: users.id });
    adminId = created.id;
  }

  const customerEmail = "customer@storefront.example.pk";
  const existingCustomer = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${customerEmail}`)
    .limit(1);

  if (existingCustomer.length === 0) {
    await db.insert(users).values({
      publicId: ulid(),
      email: customerEmail,
      phoneE164: "+923214445566",
      passwordHash: await hashPassword("Customer@123456"),
      fullName: "Ayesha Khan",
      role: "customer",
      isActive: true,
    });
  }

  // 2. Seed Pakistani Shipping Zones & Rates
  const existingZones = await db.select({ id: shippingZones.id }).from(shippingZones).limit(1);
  if (existingZones.length === 0) {
    const zoneSpecs = [
      {
        name: "Same-City Express (Lahore)",
        cities: ["Lahore"],
        provinces: [],
        priority: 1,
        isDefault: false,
        rate: {
          name: "Same-City Express Delivery",
          baseRatePaisas: pkrToPaisas(150),
          freeShippingThresholdPaisas: pkrToPaisas(5000),
          baseWeightGrams: 1000,
          perKgSurchargePaisas: pkrToPaisas(80),
          estimatedDaysMin: 1,
          estimatedDaysMax: 2,
        },
      },
      {
        name: "Major Metro Cities",
        cities: [
          "Karachi",
          "Islamabad",
          "Rawalpindi",
          "Faisalabad",
          "Multan",
          "Peshawar",
          "Gujranwala",
          "Sialkot",
          "Hyderabad",
        ],
        provinces: ["Islamabad Capital Territory"],
        priority: 2,
        isDefault: false,
        rate: {
          name: "Major Cities Courier",
          baseRatePaisas: pkrToPaisas(250),
          freeShippingThresholdPaisas: pkrToPaisas(5000),
          baseWeightGrams: 1000,
          perKgSurchargePaisas: pkrToPaisas(120),
          estimatedDaysMin: 2,
          estimatedDaysMax: 4,
        },
      },
      {
        name: "Northern & Remote Areas",
        cities: [],
        provinces: ["Gilgit-Baltistan", "Azad Jammu & Kashmir", "Balochistan"],
        priority: 3,
        isDefault: false,
        rate: {
          name: "Regional Overland Courier",
          baseRatePaisas: pkrToPaisas(400),
          freeShippingThresholdPaisas: pkrToPaisas(8000),
          baseWeightGrams: 1000,
          perKgSurchargePaisas: pkrToPaisas(180),
          estimatedDaysMin: 4,
          estimatedDaysMax: 7,
        },
      },
      {
        name: "Nationwide Standard (All Pakistan)",
        cities: [],
        provinces: [],
        priority: 10,
        isDefault: true,
        rate: {
          name: "Nationwide Standard Courier",
          baseRatePaisas: pkrToPaisas(300),
          freeShippingThresholdPaisas: pkrToPaisas(5000),
          baseWeightGrams: 1000,
          perKgSurchargePaisas: pkrToPaisas(150),
          estimatedDaysMin: 3,
          estimatedDaysMax: 5,
        },
      },
    ];

    for (const z of zoneSpecs) {
      const [createdZone] = await db
        .insert(shippingZones)
        .values({
          name: z.name,
          cities: z.cities,
          provinces: z.provinces,
          priority: z.priority,
          isDefault: z.isDefault,
          isActive: true,
        })
        .returning({ id: shippingZones.id });

      await db.insert(shippingRates).values({
        zoneId: createdZone.id,
        ...z.rate,
        isActive: true,
      });
    }
  }

  // 3. Seed Bank Accounts (Placeholder instructions replaceable in Admin -> Payments)
  const existingBanks = await db.select({ id: bankAccounts.id }).from(bankAccounts).limit(1);
  if (existingBanks.length === 0) {
    await db.insert(bankAccounts).values([
      {
        bankName: "Meezan Bank (Update in Admin)",
        accountTitle: "STOREFRONT COMMERCE PVT LTD",
        accountNumber: "0201-0109988776",
        iban: "PK36MEZN0002010109988776",
        raastId: "03000000000",
        instructions:
          "Use your Order Number in the transfer remarks and upload the screenshot below.",
        isActive: true,
        sortOrder: 1,
      },
      {
        bankName: "HBL — Habib Bank Limited (Update in Admin)",
        accountTitle: "STOREFRONT COMMERCE PVT LTD",
        accountNumber: "1455-7901234503",
        iban: "PK48HABB0014557901234503",
        raastId: null,
        instructions: "IBFT / Online transfer accepted 24/7.",
        isActive: true,
        sortOrder: 2,
      },
    ]);
  }

  // 4. Seed Sample Discounts
  const existingDiscounts = await db.select({ id: discounts.id }).from(discounts).limit(1);
  if (existingDiscounts.length === 0) {
    await db.insert(discounts).values([
      {
        code: "WELCOME10",
        description: "10% off orders above Rs. 2,500 (max Rs. 1,500)",
        type: "percentage",
        value: 10,
        minOrderPaisas: pkrToPaisas(2500),
        maxDiscountPaisas: pkrToPaisas(1500),
        isActive: true,
      },
      {
        code: "FLAT500",
        description: "Flat Rs. 500 off orders above Rs. 4,000",
        type: "fixed_amount",
        value: pkrToPaisas(500),
        minOrderPaisas: pkrToPaisas(4000),
        isActive: true,
      },
      {
        code: "FREESHIP",
        description: "Complimentary nationwide shipping above Rs. 3,000",
        type: "free_shipping",
        value: 0,
        minOrderPaisas: pkrToPaisas(3000),
        isActive: true,
      },
    ]);
  }

  // 5. Seed Categories & Neutral Commercial Catalog
  const existingCats = await db.select({ id: categories.id }).from(categories).limit(1);
  if (existingCats.length === 0) {
    const catDefs = [
      {
        slug: "apparel",
        name: "Apparel",
        description: "Tailored everyday garments crafted for all-season comfort.",
        isFeatured: true,
        sortOrder: 1,
      },
      {
        slug: "accessories",
        name: "Accessories",
        description: "Minimalist leather goods, everyday carry, and functional accents.",
        isFeatured: true,
        sortOrder: 2,
      },
      {
        slug: "home-living",
        name: "Home & Living",
        description: "Refined textiles, ceramics, and objects for modern interiors.",
        isFeatured: true,
        sortOrder: 3,
      },
      {
        slug: "footwear",
        name: "Footwear",
        description: "Handcrafted silhouettes built for daily wear.",
        isFeatured: true,
        sortOrder: 4,
      },
    ];

    const catMap = new Map<string, number>();
    for (const c of catDefs) {
      const [created] = await db
        .insert(categories)
        .values({ ...c, isActive: true })
        .returning({ id: categories.id });
      catMap.set(c.slug, created.id);
    }

    const catalogSpecs = [
      {
        slug: "heavyweight-cotton-overshirt",
        title: "Heavyweight Cotton Overshirt",
        subtitle: "320 GSM brushed organic twill — relaxed architectural cut",
        description:
          "Engineered from dense 320 GSM long-staple Pakistani cotton twill. Designed to layer cleanly over knitwear or tees, finished with tonal corozo buttons and reinforced French seams.",
        categorySlug: "apparel",
        isFeatured: true,
        isBestseller: true,
        isNewArrival: false,
        tags: ["cotton", "overshirt", "essentials"],
        specifications: {
          Fabric: "100% Pakistani Long-Staple Cotton (320 GSM)",
          Fit: "Relaxed Tailored",
          Care: "Cold gentle machine wash",
          Origin: "Crafted in Lahore, Pakistan",
        },
        options: [
          { name: "Size", values: ["S", "M", "L", "XL"] },
          { name: "Color", values: ["Charcoal", "Stone"] },
        ],
        variants: [
          { sku: "APP-OVR-CHR-M", title: "M / Charcoal", optionValues: { Size: "M", Color: "Charcoal" }, pricePkr: 6450, comparePkr: 7500, stock: 24, weight: 550 },
          { sku: "APP-OVR-CHR-L", title: "L / Charcoal", optionValues: { Size: "L", Color: "Charcoal" }, pricePkr: 6450, comparePkr: 7500, stock: 18, weight: 580 },
          { sku: "APP-OVR-STN-M", title: "M / Stone", optionValues: { Size: "M", Color: "Stone" }, pricePkr: 6450, comparePkr: 7500, stock: 14, weight: 550 },
          { sku: "APP-OVR-STN-XL", title: "XL / Stone", optionValues: { Size: "XL", Color: "Stone" }, pricePkr: 6450, comparePkr: 7500, stock: 4, weight: 620 },
        ],
      },
      {
        slug: "merino-blend-crewneck-knit",
        title: "Fine Merino-Blend Crewneck",
        subtitle: "Breathable 12-gauge knit for transitional weather",
        description:
          "A refined 12-gauge crewneck sweater knitted with a soft wool-cotton blend that regulates warmth without bulk. Ribbed collar, cuffs, and hem maintain structure season after season.",
        categorySlug: "apparel",
        isFeatured: true,
        isBestseller: false,
        isNewArrival: true,
        tags: ["knitwear", "merino", "new"],
        specifications: {
          Composition: "60% Fine Cotton, 40% Merino Wool",
          Gauge: "12-Gauge Fine Knit",
          Care: "Hand wash cold, dry flat",
        },
        options: [{ name: "Size", values: ["S", "M", "L"] }],
        variants: [
          { sku: "APP-KNT-ASH-S", title: "S / Heather Ash", optionValues: { Size: "S" }, pricePkr: 5800, comparePkr: null, stock: 12, weight: 420 },
          { sku: "APP-KNT-ASH-M", title: "M / Heather Ash", optionValues: { Size: "M" }, pricePkr: 5800, comparePkr: null, stock: 20, weight: 450 },
          { sku: "APP-KNT-ASH-L", title: "L / Heather Ash", optionValues: { Size: "L" }, pricePkr: 5800, comparePkr: null, stock: 9, weight: 480 },
        ],
      },
      {
        slug: "full-grain-leather-cardholder",
        title: "Full-Grain Leather Cardholder",
        subtitle: "Vegetable-tanned Sialkot leather with hand-burnished edges",
        description:
          "Slim five-slot cardholder crafted from vegetable-tanned full-grain cowhide. Accommodates cards and folded PKR currency notes cleanly without pocket bulk.",
        categorySlug: "accessories",
        isFeatured: true,
        isBestseller: true,
        isNewArrival: false,
        tags: ["leather", "wallet", "sialkot"],
        specifications: {
          Material: "100% Full-Grain Vegetable-Tanned Leather",
          Capacity: "4 Card Slots + Center Note Pocket",
          Dimensions: "10.2 cm x 7.4 cm",
        },
        options: [{ name: "Finish", values: ["Obsidian", "Espresso"] }],
        variants: [
          { sku: "ACC-CRD-OBS", title: "Obsidian Black", optionValues: { Finish: "Obsidian" }, pricePkr: 2950, comparePkr: 3500, stock: 40, weight: 120 },
          { sku: "ACC-CRD-ESP", title: "Espresso Brown", optionValues: { Finish: "Espresso" }, pricePkr: 2950, comparePkr: 3500, stock: 31, weight: 120 },
        ],
      },
      {
        slug: "structured-canvas-weekender",
        title: "Structured Canvas Weekender",
        subtitle: "Water-resistant 18oz waxed canvas & full-grain straps",
        description:
          "Built for 2–3 day domestic travel across Pakistan. Features a padded 16-inch laptop sleeve, interior zip pockets, solid brass hardware, and detachable shoulder strap.",
        categorySlug: "accessories",
        isFeatured: true,
        isBestseller: false,
        isNewArrival: true,
        tags: ["travel", "bag", "canvas"],
        specifications: {
          Body: "18oz Water-Resistant Waxed Canvas",
          Trim: "Full-Grain Leather Straps & Base",
          Volume: "38 Liters (Cabin Compliant)",
        },
        options: [{ name: "Color", values: ["Slate", "Olive"] }],
        variants: [
          { sku: "ACC-WKD-SLT", title: "Slate Grey", optionValues: { Color: "Slate" }, pricePkr: 11900, comparePkr: 13500, stock: 11, weight: 1350 },
          { sku: "ACC-WKD-OLV", title: "Muted Olive", optionValues: { Color: "Olive" }, pricePkr: 11900, comparePkr: 13500, stock: 3, weight: 1350 },
        ],
      },
      {
        slug: "handwoven-cotton-throw-blanket",
        title: "Handwoven Cotton Waffle Throw",
        subtitle: "Lofty honeycomb weave in undyed natural tones",
        description:
          "Woven on traditional looms using breathable combed cotton yarns. Generously sized for sofas or beds with knotted fringe detailing.",
        categorySlug: "home-living",
        isFeatured: false,
        isBestseller: true,
        isNewArrival: false,
        tags: ["home", "textile", "cotton"],
        specifications: {
          Material: "100% Combed Cotton",
          Dimensions: "150 cm x 210 cm",
          Weave: "Deep Waffle Honeycomb",
        },
        options: [{ name: "Shade", values: ["Oatmeal", "Warm Grey"] }],
        variants: [
          { sku: "HOM-THR-OAT", title: "Oatmeal", optionValues: { Shade: "Oatmeal" }, pricePkr: 4600, comparePkr: null, stock: 22, weight: 850 },
          { sku: "HOM-THR-GRY", title: "Warm Grey", optionValues: { Shade: "Warm Grey" }, pricePkr: 4600, comparePkr: null, stock: 15, weight: 850 },
        ],
      },
      {
        slug: "matte-stoneware-pour-over-set",
        title: "Matte Stoneware Pour-Over Set",
        subtitle: "Wheel-thrown ceramic dripper & 500ml server carafe",
        description:
          "Minimalist stoneware coffee brewing set finished in a satin matte mineral glaze. Retains heat evenly for clean, balanced extraction.",
        categorySlug: "home-living",
        isFeatured: false,
        isBestseller: false,
        isNewArrival: true,
        tags: ["ceramics", "coffee", "kitchen"],
        specifications: {
          Material: "High-Fired Stoneware",
          Capacity: "500 ml Carafe + V60-02 Dripper",
          Care: "Dishwasher safe",
        },
        options: [{ name: "Glaze", values: ["Chalk White", "Basalt"] }],
        variants: [
          { sku: "HOM-CRF-CHK", title: "Chalk White", optionValues: { Glaze: "Chalk White" }, pricePkr: 5400, comparePkr: 6200, stock: 16, weight: 950 },
          { sku: "HOM-CRF-BSL", title: "Basalt Black", optionValues: { Glaze: "Basalt" }, pricePkr: 5400, comparePkr: 6200, stock: 8, weight: 950 },
        ],
      },
      {
        slug: "minimalist-leather-court-sneaker",
        title: "Minimalist Leather Court Sneaker",
        subtitle: "Calfskin upper with stitched Margom-style cupsole",
        description:
          "Clean low-profile sneaker constructed with supple full-grain leather, breathable leather lining, and a cushioned anatomical footbed.",
        categorySlug: "footwear",
        isFeatured: true,
        isBestseller: true,
        isNewArrival: true,
        tags: ["sneaker", "leather", "footwear"],
        specifications: {
          Upper: "Full-Grain Calfskin Leather",
          Outsole: "Side-Stitched Natural Rubber Cupsole",
          Lining: "Full Leather Interior",
        },
        options: [{ name: "EU Size", values: ["41", "42", "43", "44"] }],
        variants: [
          { sku: "FTW-SNK-WHT-41", title: "EU 41 / Chalk", optionValues: { "EU Size": "41" }, pricePkr: 9800, comparePkr: 11500, stock: 10, weight: 900 },
          { sku: "FTW-SNK-WHT-42", title: "EU 42 / Chalk", optionValues: { "EU Size": "42" }, pricePkr: 9800, comparePkr: 11500, stock: 14, weight: 920 },
          { sku: "FTW-SNK-WHT-43", title: "EU 43 / Chalk", optionValues: { "EU Size": "43" }, pricePkr: 9800, comparePkr: 11500, stock: 7, weight: 950 },
          { sku: "FTW-SNK-WHT-44", title: "EU 44 / Chalk", optionValues: { "EU Size": "44" }, pricePkr: 9800, comparePkr: 11500, stock: 2, weight: 980 },
        ],
      },
      {
        slug: "tailored-relaxed-chino-trouser",
        title: "Tailored Relaxed Chino Trouser",
        subtitle: "Midweight stretch-cotton twill with clean tapered leg",
        description:
          "Versatile everyday trouser tailored from crisp Pakistani cotton-elastane twill. Designed to transition effortlessly between office and weekend wear.",
        categorySlug: "apparel",
        isFeatured: false,
        isBestseller: false,
        isNewArrival: true,
        tags: ["trousers", "chinos", "tailored"],
        specifications: {
          Fabric: "98% Cotton, 2% Elastane (275 GSM)",
          Cut: "Relaxed Thigh, Clean Taper",
          Hardware: "YKK Metal Zip Fly",
        },
        options: [{ name: "Waist", values: ["30", "32", "34", "36"] }],
        variants: [
          { sku: "APP-CHN-SND-30", title: "30 / Sand", optionValues: { Waist: "30" }, pricePkr: 4950, comparePkr: null, stock: 15, weight: 460 },
          { sku: "APP-CHN-SND-32", title: "32 / Sand", optionValues: { Waist: "32" }, pricePkr: 4950, comparePkr: null, stock: 21, weight: 480 },
          { sku: "APP-CHN-SND-34", title: "34 / Sand", optionValues: { Waist: "34" }, pricePkr: 4950, comparePkr: null, stock: 12, weight: 500 },
        ],
      },
    ];

    for (const spec of catalogSpecs) {
      const existingProd = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, spec.slug))
        .limit(1);
      if (existingProd.length > 0) continue;

      const minPrice = Math.min(...spec.variants.map((v) => v.pricePkr));
      const firstCompare = spec.variants.find((v) => v.comparePkr)?.comparePkr;

      const [createdProd] = await db
        .insert(products)
        .values({
          publicId: ulid(),
          slug: spec.slug,
          title: spec.title,
          subtitle: spec.subtitle,
          description: spec.description,
          specifications: Object.fromEntries(
            Object.entries(spec.specifications).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string"
            )
          ),
          status: "active",
          basePricePaisas: pkrToPaisas(minPrice),
          compareAtPricePaisas: firstCompare ? pkrToPaisas(firstCompare) : null,
          isFeatured: spec.isFeatured,
          isBestseller: spec.isBestseller,
          isNewArrival: spec.isNewArrival,
          tags: spec.tags,
          seoTitle: `${spec.title} | Buy Online in Pakistan`,
          seoDescription: spec.subtitle,
        })
        .returning({ id: products.id });

      const catId = catMap.get(spec.categorySlug);
      if (catId) {
        await db.insert(productCategories).values({
          productId: createdProd.id,
          categoryId: catId,
        });
      }

      // Neutral local studio placeholder visual (SVG generated via API route or static asset)
      await db.insert(productImages).values({
        productId: createdProd.id,
        url: `/api/placeholder/${encodeURIComponent(spec.slug)}?label=${encodeURIComponent(spec.title)}&category=${encodeURIComponent(spec.categorySlug)}`,
        altText: spec.title,
        sortOrder: 0,
        isPrimary: true,
      });

      for (let i = 0; i < spec.options.length; i++) {
        await db.insert(productOptions).values({
          productId: createdProd.id,
          name: spec.options[i].name,
          values: spec.options[i].values,
          sortOrder: i,
        });
      }

      for (const v of spec.variants) {
        const [createdVar] = await db
          .insert(productVariants)
          .values({
            productId: createdProd.id,
            sku: v.sku,
            title: v.title,
            optionValues: v.optionValues,
            pricePaisas: pkrToPaisas(v.pricePkr),
            compareAtPricePaisas: v.comparePkr ? pkrToPaisas(v.comparePkr) : null,
            weightGrams: v.weight,
            stockQuantity: v.stock,
            lowStockThreshold: 5,
            isActive: true,
          })
          .returning({ id: productVariants.id });

        await db.insert(inventoryMovements).values({
          variantId: createdVar.id,
          actorUserId: adminId,
          changeQuantity: v.stock,
          balanceAfter: v.stock,
          reason: "initial_stock",
          note: "Initial catalog seed stock",
        });
      }
    }
  }
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed.ts");

if (isDirectRun) {
  runSeed()
    .then(async () => {
      const { driver, pglite, sqlClient } = getDbSingleton();
      console.log(`Seed complete (driver: ${driver}).`);
      console.log("  Admin Login:    admin@storefront.example.pk / Admin@123456");
      console.log("  Customer Login: customer@storefront.example.pk / Customer@123456");
      if (pglite) await pglite.close();
      if (sqlClient) await sqlClient.end();
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
