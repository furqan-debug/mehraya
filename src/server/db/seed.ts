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

export const MEHRAYA_DECOR_CATEGORIES = [
  {
    slug: "candles",
    name: "Candles",
    description:
      "Hand-poured soy-beeswax aroma candles in smoked amber glass and sculptural pillar silhouettes.",
    imageUrl: "/brand/cat-candles.webp",
    isFeatured: true,
    sortOrder: 1,
  },
  {
    slug: "vases",
    name: "Vases",
    description:
      "Artisanal travertine-textured ceramic vessels and organic stoneware silhouettes.",
    imageUrl: "/brand/cat-vases.webp",
    isFeatured: true,
    sortOrder: 2,
  },
  {
    slug: "textiles",
    name: "Textiles",
    description:
      "Handwoven linen throws, chunky cable-knit blankets, and tactile bouclé accent cushions.",
    imageUrl: "/brand/cat-textiles.webp",
    isFeatured: true,
    sortOrder: 3,
  },
  {
    slug: "decor",
    name: "Decor",
    description:
      "Classical and contemporary sculptural busts, carved marble bowls, and framed botanical studies.",
    imageUrl: "/brand/cat-decor.webp",
    isFeatured: true,
    sortOrder: 4,
  },
  {
    slug: "lighting",
    name: "Lighting",
    description:
      "Sculpted alabaster and veined marble table lamps designed for warm, atmospheric illumination.",
    imageUrl: "/brand/cat-lighting.webp",
    isFeatured: true,
    sortOrder: 5,
  },
] as const;

export const MEHRAYA_DECOR_PRODUCTS = [
  {
    slug: "amber-glass-aroma-candle",
    title: "Aroma Candle",
    subtitle: "Hand-poured sandalwood, warm amber & white cedar in smoked apothecary glass",
    description:
      "Hand-poured in small batches using a clean-burning natural soy and beeswax blend with braided cotton wicks. Housed in a heavy smoked-amber glass vessel finished with Mehraya's textured linen label—casting a warm, intimate glow across living spaces.",
    categorySlug: "candles",
    imageUrl: "/brand/prod-amber-candle.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
    tags: ["candle", "aroma", "fragrance", "bestseller"],
    specifications: {
      "Fragrance Notes": "Warm Sandalwood, Smoked Amber, White Cedar & Fig",
      "Wax Blend": "100% Natural Soy & Beeswax, Lead-Free Cotton Wick",
      "Burn Time": "Approx. 55 Hours (280g) / 85 Hours (450g)",
      Vessel: "Reusable Smoked Amber Apothecary Glass",
    },
    options: [{ name: "Size", values: ["280g Single Wick", "450g Double Wick"] }],
    variants: [
      {
        sku: "CND-AMB-280",
        title: "280g Single Wick",
        optionValues: { Size: "280g Single Wick" },
        pricePkr: 1490,
        comparePkr: 1850,
        stock: 38,
        weight: 520,
      },
      {
        sku: "CND-AMB-450",
        title: "450g Double Wick",
        optionValues: { Size: "450g Double Wick" },
        pricePkr: 2490,
        comparePkr: 2950,
        stock: 22,
        weight: 820,
      },
    ],
  },
  {
    slug: "travertine-ceramic-vase",
    title: "Ceramic Vase",
    subtitle: "Hand-textured raw stone glaze amphora vessel for dried botanicals",
    description:
      "Wheel-thrown stoneware vessel finished in Mehraya's signature porous travertine mineral glaze. Its organic rounded shoulder and narrow collar hold dried meadow stems, olive branches, or stand alone as a quiet architectural focal point.",
    categorySlug: "vases",
    imageUrl: "/brand/prod-travertine-vase.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
    tags: ["vase", "ceramic", "travertine", "stoneware"],
    specifications: {
      Material: "High-Fired Stoneware with Tactile Travertine Glaze",
      Dimensions: "Height 28 cm × Diameter 21 cm",
      Interior: "Waterproof Sealed Glaze Interior",
      Care: "Wipe gently with a soft dry or damp cloth",
    },
    options: [{ name: "Edition", values: ["Medium (28 cm)", "Grand (36 cm)"] }],
    variants: [
      {
        sku: "VAS-TRV-STD",
        title: "Medium (28 cm)",
        optionValues: { Edition: "Medium (28 cm)" },
        pricePkr: 2790,
        comparePkr: 3400,
        stock: 26,
        weight: 1450,
      },
      {
        sku: "VAS-TRV-GRD",
        title: "Grand (36 cm)",
        optionValues: { Edition: "Grand (36 cm)" },
        pricePkr: 3990,
        comparePkr: 4600,
        stock: 14,
        weight: 2100,
      },
    ],
  },
  {
    slug: "handwoven-linen-throw",
    title: "Linen Throw",
    subtitle: "Heirloom-weight stonewashed flax & combed cotton throw with tassel trim",
    description:
      "Woven on traditional shuttle looms for an airy yet substantial drape. Pre-washed for effortless softness in Mehraya's signature Soft Stone hue, finished with hand-knotted corner tassels to layer across sofas, armchairs, or the foot of a bed.",
    categorySlug: "textiles",
    imageUrl: "/brand/prod-linen-throw.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
    tags: ["throw", "linen", "textiles", "blanket"],
    specifications: {
      Composition: "65% European Flax Linen, 35% Combed Pakistani Cotton",
      Dimensions: "145 cm × 215 cm",
      Finish: "Stonewashed with Hand-Knotted Tassels",
      Care: "Cold gentle wash, line dry in shade",
    },
    options: [{ name: "Shade", values: ["Soft Stone", "Warm Taupe"] }],
    variants: [
      {
        sku: "TXT-LNN-STN",
        title: "Soft Stone",
        optionValues: { Shade: "Soft Stone" },
        pricePkr: 4990,
        comparePkr: 5800,
        stock: 19,
        weight: 920,
      },
      {
        sku: "TXT-LNN-TPE",
        title: "Warm Taupe",
        optionValues: { Shade: "Warm Taupe" },
        pricePkr: 4990,
        comparePkr: 5800,
        stock: 15,
        weight: 920,
      },
    ],
  },
  {
    slug: "boucle-decorative-cushion",
    title: "Decorative Cushion",
    subtitle: "Textured oatmeal slub-linen & bouclé accent cushion with concealed zip",
    description:
      "Tailored with knife-edge precision from richly textured natural slub weave that brings immediate tactile depth to neutral seating. Supplied complete with a plush hypoallergenic micro-down inner pad.",
    categorySlug: "textiles",
    imageUrl: "/brand/prod-boucle-cushion.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
    tags: ["cushion", "pillow", "boucle", "textiles"],
    specifications: {
      Cover: "Heavyweight Textured Linen-Bouclé Blend (420 GSM)",
      Insert: "Included — Plush Micro-Down Feather Alternative",
      Dimensions: "50 cm × 50 cm",
      Closure: "Concealed Brass-Pull Bottom Zipper",
    },
    options: [{ name: "Tone", values: ["Muted Beige", "Dark Mocha"] }],
    variants: [
      {
        sku: "TXT-CSH-BGE",
        title: "Muted Beige (50×50 cm)",
        optionValues: { Tone: "Muted Beige" },
        pricePkr: 1290,
        comparePkr: 1650,
        stock: 42,
        weight: 680,
      },
      {
        sku: "TXT-CSH-MCH",
        title: "Dark Mocha (50×50 cm)",
        optionValues: { Tone: "Dark Mocha" },
        pricePkr: 1490,
        comparePkr: 1850,
        stock: 28,
        weight: 680,
      },
    ],
  },
  {
    slug: "minimalist-botanical-art-frame",
    title: "Art Frame",
    subtitle: "Archival warm-stone organic botanical study in solid oak gallery frame",
    description:
      "Giclée archival print on heavyweight 310 GSM cotton rag paper featuring serene tonal leaf silhouettes in Warm Taupe and Soft Stone. Mounted behind anti-reflective gallery glass in a hand-finished natural ash-oak frame.",
    categorySlug: "decor",
    imageUrl: "/brand/prod-botanical-frame.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["art", "frame", "wall decor", "botanical"],
    specifications: {
      Paper: "310 GSM Museum-Grade Archival Cotton Rag",
      Frame: "Solid Natural Oak with Mat Board & Hanging Hardware",
      Dimensions: "40 cm × 50 cm (Portrait)",
      Glazing: "Clear Shatter-Safe Acrylic Gallery Glazing",
    },
    options: [{ name: "Size", values: ["40 × 50 cm", "50 × 70 cm"] }],
    variants: [
      {
        sku: "DCR-FRM-4050",
        title: "40 × 50 cm",
        optionValues: { Size: "40 × 50 cm" },
        pricePkr: 2190,
        comparePkr: null,
        stock: 24,
        weight: 1300,
      },
      {
        sku: "DCR-FRM-5070",
        title: "50 × 70 cm",
        optionValues: { Size: "50 × 70 cm" },
        pricePkr: 3490,
        comparePkr: null,
        stock: 12,
        weight: 2100,
      },
    ],
  },
  {
    slug: "alabaster-marble-dome-lamp",
    title: "Alabaster Marble Dome Lamp",
    subtitle: "Veined white marble column with brushed champagne-brass collar & dome shade",
    description:
      "Architectural table lamp carved from natural veined marble and crowned with an opal-matte dome diffuser that casts a warm, glare-free ambient pool across consoles, bedside tables, and reading studies.",
    categorySlug: "lighting",
    imageUrl: "/brand/prod-alabaster-lamp.webp",
    isFeatured: true,
    isBestseller: false,
    isNewArrival: true,
    tags: ["lamp", "lighting", "marble", "alabaster"],
    specifications: {
      Base: "Hand-Turned Natural Veined White Marble & Brushed Brass",
      Dimensions: "Height 42 cm × Shade Diameter 30 cm",
      "Light Source": "Warm 2700K LED E27 Bulb Included (220–240V PK Plug)",
      Switch: "Inline Braided Silk-Cord Dimmer Switch",
    },
    options: [{ name: "Finish", values: ["Veined Alabaster & Brass"] }],
    variants: [
      {
        sku: "LGT-DME-ALB",
        title: "Veined Alabaster & Brass",
        optionValues: { Finish: "Veined Alabaster & Brass" },
        pricePkr: 12900,
        comparePkr: 14800,
        stock: 11,
        weight: 3400,
      },
    ],
  },
  {
    slug: "classical-roman-marble-bust",
    title: "Classical Roman Marble Bust",
    subtitle: "Museum-cast composite marble bust mounted on turned espresso plinth",
    description:
      "Inspired by classical atelier studies, this finely detailed sculptural bust brings timeless architectural gravitas to bookshelves, consoles, and mantelpieces. Hand-patinated in aged stone over a weighted dark espresso pedestal.",
    categorySlug: "decor",
    imageUrl: "/brand/prod-marble-bust.webp",
    isFeatured: true,
    isBestseller: false,
    isNewArrival: true,
    tags: ["sculpture", "bust", "marble", "classic"],
    specifications: {
      Material: "Crushed Marble-Stone Composite on Turned Ebonized Base",
      Dimensions: "Height 38 cm × Width 24 cm",
      Weight: "2.8 kg (Weighted Felt-Lined Base)",
      Care: "Dust with a soft dry brush or microfiber cloth",
    },
    options: [{ name: "Finish", values: ["Aged Travertine Stone"] }],
    variants: [
      {
        sku: "DCR-BST-RMN",
        title: "Aged Travertine Stone (38 cm)",
        optionValues: { Finish: "Aged Travertine Stone" },
        pricePkr: 8490,
        comparePkr: 9800,
        stock: 9,
        weight: 2800,
      },
    ],
  },
  {
    slug: "gilded-muse-sculptural-bust",
    title: "Serene Muse Sculpture",
    subtitle: "Contemporary figurative sculpture in matte bisque & antique champagne leaf",
    description:
      "A poetic modern silhouette contrasting smooth matte bisque porcelain-resin against flowing textured waves finished in muted antique bronze-gold, set atop a polished obsidian plinth.",
    categorySlug: "decor",
    imageUrl: "/brand/prod-muse-sculpture.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["sculpture", "modern", "art", "gold"],
    specifications: {
      Material: "Cast Bisque Stone-Resin with Antique Champagne Patina",
      Dimensions: "Height 34 cm × Width 16 cm",
      Base: "Solid Black Marble Plinth with Protective Velvet Pad",
    },
    options: [{ name: "Edition", values: ["Ivory & Antique Gold"] }],
    variants: [
      {
        sku: "DCR-MSE-GLD",
        title: "Ivory & Antique Gold",
        optionValues: { Edition: "Ivory & Antique Gold" },
        pricePkr: 7890,
        comparePkr: null,
        stock: 14,
        weight: 1950,
      },
    ],
  },
  {
    slug: "chunky-cable-knit-cotton-throw",
    title: "Artisanal Cable-Knit Throw",
    subtitle: "Plush diamond-cable knit blanket with generous hand-knotted fringe",
    description:
      "Richly dimensional diamond-cable knit throw crafted from breathable combed cotton yarns in warm oatmeal stone. Adds inviting architectural texture across lounge seating and bedrooms.",
    categorySlug: "textiles",
    imageUrl: "/brand/prod-cable-knit-throw.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["throw", "knit", "blanket", "oatmeal"],
    specifications: {
      Material: "100% Heavyweight Combed Cotton Knit",
      Dimensions: "150 cm × 200 cm",
      Edge: "Long Hand-Knotted Fringe",
      Care: "Gentle cold wash inside laundry bag, dry flat",
    },
    options: [{ name: "Shade", values: ["Oatmeal Stone"] }],
    variants: [
      {
        sku: "TXT-KNT-OAT",
        title: "Oatmeal Stone",
        optionValues: { Shade: "Oatmeal Stone" },
        pricePkr: 6490,
        comparePkr: 7400,
        stock: 17,
        weight: 1400,
      },
    ],
  },
  // ── Expanded Mehraya Curated Luxury Home Décor Collection ──
  {
    slug: "oud-vetiver-reed-diffuser",
    title: "Oud & Vetiver Reed Diffuser",
    subtitle: "Fluted smoked-amber apothecary vessel with 8 charcoal rattan reeds",
    description:
      "Alcohol-free botanical diffuser oil layered with warm Pakistani agarwood, earthy vetiver root, and crushed cardamom. Housed in a custom fluted smoked-amber glass decanter that perfumes living spaces continuously for up to 14 weeks.",
    categorySlug: "candles",
    imageUrl: "/brand/prod-reed-diffuser.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["diffuser", "oud", "fragrance", "home scent"],
    specifications: {
      "Scent Profile": "Smoked Oud, Haitian Vetiver, Cardamom & Warm Amber",
      Volume: "200 ml / 6.7 fl oz (Lasts 12–14 Weeks)",
      Includes: "Fluted Amber Vessel + 8 Matte Charcoal Rattan Reeds",
      Formulation: "Phthalate-Free, Alcohol-Free Botanical Carrier Oil",
    },
    options: [{ name: "Volume", values: ["200ml Decanter", "200ml + 200ml Refill"] }],
    variants: [
      {
        sku: "CND-DIF-200",
        title: "200ml Decanter",
        optionValues: { Volume: "200ml Decanter" },
        pricePkr: 3250,
        comparePkr: 3800,
        stock: 28,
        weight: 640,
      },
      {
        sku: "CND-DIF-SET",
        title: "200ml + 200ml Refill",
        optionValues: { Volume: "200ml + 200ml Refill" },
        pricePkr: 5150,
        comparePkr: 5900,
        stock: 14,
        weight: 980,
      },
    ],
  },
  {
    slug: "fluted-beeswax-pillar-trio",
    title: "Fluted Beeswax Pillar Trio",
    subtitle: "Sculptural ribbed pillar candles in warm ivory, oat, and natural sand",
    description:
      "Hand-poured architectural pillar trio molded in fine vertical fluting from pure filtered beeswax and soy blend. Designed to anchor dining tablescapes, fireplace mantels, and stone consoles with a clean, drip-resistant honeyed glow.",
    categorySlug: "candles",
    imageUrl: "/brand/prod-beeswax-pillars.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["candles", "beeswax", "pillars", "tablescape"],
    specifications: {
      Composition: "Pure Filtered Beeswax & Natural Soy Blend",
      "Set Heights": "12 cm, 16 cm & 20 cm (Ø 6.5 cm each)",
      "Burn Time": "35 to 60 Hours per Pillar (Unscented)",
      Presentation: "Ribbon-Tied Mehraya Signature Gift Box",
    },
    options: [{ name: "Palette", values: ["Warm Stone Trio (Set of 3)"] }],
    variants: [
      {
        sku: "CND-PLR-TR3",
        title: "Warm Stone Trio (Set of 3)",
        optionValues: { Palette: "Warm Stone Trio (Set of 3)" },
        pricePkr: 2650,
        comparePkr: null,
        stock: 32,
        weight: 920,
      },
    ],
  },
  {
    slug: "carved-travertine-vessel-candle",
    title: "Carved Travertine Vessel Candle",
    subtitle: "Hand-turned solid beige travertine jar with matching stone lid",
    description:
      "Turned from a single block of porous natural travertine stone and hand-filled with our signature white fig, cedarwood, and cashmere musk wax blend. Once burned through, the lidded stone vessel lives on as a timeless bedside keepsake box.",
    categorySlug: "candles",
    imageUrl: "/brand/prod-travertine-candle.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
    tags: ["candle", "travertine", "stone", "luxury gift"],
    specifications: {
      Vessel: "100% Solid Natural Honed Travertine with Fitted Lid",
      "Fragrance Notes": "Wild Fig Leaf, Atlas Cedarwood & Soft Musk",
      "Wax Weight": "320g Double-Wick Soy & Beeswax (Approx. 65 hrs)",
      Reuse: "Food-Safe Sealed Interior for Keepsakes or Cotton Rounds",
    },
    options: [{ name: "Scent", values: ["White Fig & Cedar", "Smoked Sandalwood"] }],
    variants: [
      {
        sku: "CND-TRV-FIG",
        title: "White Fig & Cedar",
        optionValues: { Scent: "White Fig & Cedar" },
        pricePkr: 4450,
        comparePkr: 4950,
        stock: 19,
        weight: 1250,
      },
      {
        sku: "CND-TRV-SND",
        title: "Smoked Sandalwood",
        optionValues: { Scent: "Smoked Sandalwood" },
        pricePkr: 4450,
        comparePkr: 4950,
        stock: 15,
        weight: 1250,
      },
    ],
  },
  {
    slug: "fluted-matte-stoneware-urn",
    title: "Fluted Matte Stoneware Urn",
    subtitle: "Architectural dual-handle amphora in chalky warm bone mineral glaze",
    description:
      "Inspired by classical Mediterranean vessels, this generously proportioned stoneware urn features hand-carved vertical fluting and twin curved handles. Equally commanding styled with dried olive branches or standing solo on a foyer plinth.",
    categorySlug: "vases",
    imageUrl: "/brand/prod-stoneware-urn.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["vase", "urn", "stoneware", "centerpiece"],
    specifications: {
      Material: "High-Fired Matte Stoneware with Mineral Chalk Glaze",
      Dimensions: "Height 32 cm × Width 24 cm (Waterproof Interior)",
      Finish: "Hand-Textured Warm Bone Beige",
      Care: "Wipe exterior with dry microfiber cloth; rinse interior gently",
    },
    options: [{ name: "Size", values: ["Medium (26 cm)", "Grand (32 cm)"] }],
    variants: [
      {
        sku: "VAS-URN-MD",
        title: "Medium (26 cm)",
        optionValues: { Size: "Medium (26 cm)" },
        pricePkr: 4850,
        comparePkr: null,
        stock: 16,
        weight: 1650,
      },
      {
        sku: "VAS-URN-LG",
        title: "Grand (32 cm)",
        optionValues: { Size: "Grand (32 cm)" },
        pricePkr: 5850,
        comparePkr: 6600,
        stock: 11,
        weight: 2250,
      },
    ],
  },
  {
    slug: "smoked-amber-branch-vase",
    title: "Smoked Amber Branch Vase",
    subtitle: "Mouth-blown heavy bronze-amber glass vessel for long botanical stems",
    description:
      "Artisan mouth-blown glass vase with a weighted solid base and gently tapered neck in deep smoked amber. Filters afternoon sunlight into warm golden caustics across wooden consoles and dining sideboards.",
    categorySlug: "vases",
    imageUrl: "/brand/prod-smoked-glass-vase.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["vase", "glass", "amber", "modern"],
    specifications: {
      Material: "Mouth-Blown Solid-Tinted Borosilicate Glass",
      Dimensions: "Height 29 cm × Ø 15 cm (Weighted Base)",
      Tone: "Smoked Bronze Amber",
      Care: "Hand wash in lukewarm water; polish with lint-free linen",
    },
    options: [{ name: "Height", values: ["29 cm Tall Cylinder"] }],
    variants: [
      {
        sku: "VAS-SMK-29",
        title: "29 cm Tall Cylinder",
        optionValues: { Height: "29 cm Tall Cylinder" },
        pricePkr: 4150,
        comparePkr: 4700,
        stock: 21,
        weight: 1450,
      },
    ],
  },
  {
    slug: "sandstone-bud-vase-trio",
    title: "Sandstone Bud Vase Trio",
    subtitle: "Curated set of three organic unglazed stoneware bud vases in Mehraya tones",
    description:
      "Three asymmetric wheel-thrown miniature vessels finished in raw unglazed stoneware across Mehraya's signature palette: Soft Bone, Warm Taupe, and Deep Espresso. Effortlessly elevates dining runners, bedside trays, and bookshelves.",
    categorySlug: "vases",
    imageUrl: "/brand/prod-bud-vase-trio.webp",
    isFeatured: false,
    isBestseller: true,
    isNewArrival: false,
    tags: ["vase", "bud vase", "ceramic", "set"],
    specifications: {
      Material: "Raw Unglazed Matte Stoneware (Water-Sealed Interior)",
      "Set Includes": "3 Assorted Silhouettes (Heights 11 cm, 14 cm & 17 cm)",
      Colors: "Warm Bone, Warm Taupe & Deep Espresso",
      Packaging: "Molded Protective Gift Box",
    },
    options: [{ name: "Edition", values: ["Earth Tones (Set of 3)"] }],
    variants: [
      {
        sku: "VAS-BUD-TR3",
        title: "Earth Tones (Set of 3)",
        optionValues: { Edition: "Earth Tones (Set of 3)" },
        pricePkr: 3450,
        comparePkr: null,
        stock: 27,
        weight: 1050,
      },
    ],
  },
  {
    slug: "belgian-washed-linen-table-runner",
    title: "Belgian Washed Linen Runner",
    subtitle: "Heirloom stone-washed oatmeal flax linen with hand-knotted fringe",
    description:
      "Woven from heavyweight 240 GSM long-staple flax linen and tumbled with natural river stones for an effortless, softly rumpled drape. Finished with artisanal hand-knotted tassels to frame formal dinners and everyday marble tablescapes.",
    categorySlug: "textiles",
    imageUrl: "/brand/prod-linen-runner.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["linen", "table runner", "dining", "textiles"],
    specifications: {
      Material: "100% European Flax Linen (240 GSM Stone-Washed)",
      Dimensions: "40 cm × 240 cm (6–8 Seater) / 40 cm × 300 cm (10 Seater)",
      Finish: "Hand-Knotted Fringe Ends",
      Care: "Machine wash cold gentle cycle; tumble dry low or line dry",
    },
    options: [{ name: "Length", values: ["240 cm (6–8 Seater)", "300 cm (10–12 Seater)"] }],
    variants: [
      {
        sku: "TXT-RNR-240",
        title: "240 cm (6–8 Seater)",
        optionValues: { Length: "240 cm (6–8 Seater)" },
        pricePkr: 4650,
        comparePkr: 5200,
        stock: 24,
        weight: 560,
      },
      {
        sku: "TXT-RNR-300",
        title: "300 cm (10–12 Seater)",
        optionValues: { Length: "300 cm (10–12 Seater)" },
        pricePkr: 5650,
        comparePkr: 6300,
        stock: 13,
        weight: 700,
      },
    ],
  },
  {
    slug: "carved-travertine-pedestal-bowl",
    title: "Carved Travertine Pedestal Bowl",
    subtitle: "Solid footed stone centerpiece bowl with fluted architectural base",
    description:
      "Hand-carved from solid honed Pakistani travertine, celebrating organic mineral veining and tactile natural pitting. Designed as a sculptural coffee-table centerpiece, entryway key catchall, or elevated dining fruit bowl.",
    categorySlug: "decor",
    imageUrl: "/brand/prod-travertine-bowl.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["travertine", "bowl", "marble", "centerpiece"],
    specifications: {
      Material: "100% Solid Honed Natural Travertine Marble",
      Dimensions: "Diameter 28 cm × Height 13 cm (Fluted Pedestal Foot)",
      Weight: "Approx. 3.1 kg (Felt-Padded Base to Protect Surfaces)",
      Origin: "Hand-Turned in Pakistan — Each Veining Pattern is Unique",
    },
    options: [{ name: "Diameter", values: ["24 cm Console", "28 cm Centerpiece"] }],
    variants: [
      {
        sku: "DCR-TRB-24",
        title: "24 cm Console",
        optionValues: { Diameter: "24 cm Console" },
        pricePkr: 5950,
        comparePkr: null,
        stock: 15,
        weight: 2400,
      },
      {
        sku: "DCR-TRB-28",
        title: "28 cm Centerpiece",
        optionValues: { Diameter: "28 cm Centerpiece" },
        pricePkr: 6950,
        comparePkr: 7850,
        stock: 12,
        weight: 3100,
      },
    ],
  },
  {
    slug: "pleated-linen-ceramic-table-lamp",
    title: "Pleated Linen & Stoneware Lamp",
    subtitle: "Hand-thrown sand ceramic lamp base paired with tailored pleated linen shade",
    description:
      "A study in quiet warmth: a matte wheel-thrown stoneware body in textured warm sand topped with a crisp knife-pleated natural ivory linen shade. Includes a braided fabric cord, antique brass harp, and warm 2700K LED bulb.",
    categorySlug: "lighting",
    imageUrl: "/brand/prod-pleated-lamp.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["lamp", "lighting", "linen", "ceramic"],
    specifications: {
      Materials: "Textured Matte Stoneware Base + Natural Pleated Linen Shade",
      Dimensions: "Total Height 48 cm × Shade Ø 32 cm",
      Electrical: "220V–240V Pakistan Standard, E27 Socket (Warm 2700K LED Included)",
      Cord: "1.8 m Braided Linen Fabric Cord with In-Line Switch",
    },
    options: [{ name: "Finish", values: ["Warm Sand & Ivory Linen"] }],
    variants: [
      {
        sku: "LGT-PLT-SND",
        title: "Warm Sand & Ivory Linen",
        optionValues: { Finish: "Warm Sand & Ivory Linen" },
        pricePkr: 11450,
        comparePkr: 13200,
        stock: 11,
        weight: 2650,
      },
    ],
  },
  {
    slug: "brushed-bronze-alabaster-sconce",
    title: "Bronze & Alabaster Wall Sconce",
    subtitle: "Translucent carved alabaster cylinder framed in antique espresso bronze",
    description:
      "Architectural wall lighting sculpted from natural veined white alabaster and mounted on a slender solid brushed dark-bronze backplate. Diffuses a serene, hotel-suite ambient glow beside beds, vanity mirrors, and gallery corridors.",
    categorySlug: "lighting",
    imageUrl: "/brand/prod-alabaster-sconce.webp",
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
    tags: ["sconce", "wall light", "alabaster", "bronze"],
    specifications: {
      Materials: "Natural Translucent Alabaster Stone + Brushed Espresso-Bronze Brass",
      Dimensions: "Height 34 cm × Width 11 cm × Projection 10 cm",
      Electrical: "220V Hardwired Integrated Warm 2700K LED (CRI 90+)",
      Installation: "Includes Concealed Mounting Plate & Hardware",
    },
    options: [{ name: "Pack", values: ["Single Sconce", "Matched Pair (Set of 2)"] }],
    variants: [
      {
        sku: "LGT-SCN-01",
        title: "Single Sconce",
        optionValues: { Pack: "Single Sconce" },
        pricePkr: 9850,
        comparePkr: null,
        stock: 14,
        weight: 1850,
      },
      {
        sku: "LGT-SCN-02",
        title: "Matched Pair (Set of 2)",
        optionValues: { Pack: "Matched Pair (Set of 2)" },
        pricePkr: 18500,
        comparePkr: 19700,
        stock: 8,
        weight: 3600,
      },
    ],
  },
  {
    slug: "travertine-dome-accent-lamp",
    title: "Travertine Dome Accent Lamp",
    subtitle: "Sculptural monolithic mushroom lamp carved from solid veined limestone",
    description:
      "A contemporary heirloom carved entirely from honed natural travertine and limestone. Its monolithic dome silhouette casts a soft, intimate downward halo across bedside tables, libraries, and architectural niches.",
    categorySlug: "lighting",
    imageUrl: "/brand/prod-travertine-lamp.webp",
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
    tags: ["lamp", "travertine", "dome", "accent lighting"],
    specifications: {
      Material: "100% Solid Carved Honed Travertine & Limestone",
      Dimensions: "Height 31 cm × Dome Ø 24 cm",
      Electrical: "220V–240V Dimmer-Ready Warm 2700K G9 LED (Included)",
      Weight: "Approx. 4.2 kg (Protective Soft-Suede Base)",
    },
    options: [{ name: "Stone", values: ["Honed Warm Travertine"] }],
    variants: [
      {
        sku: "LGT-DOM-TRV",
        title: "Honed Warm Travertine",
        optionValues: { Stone: "Honed Warm Travertine" },
        pricePkr: 13500,
        comparePkr: 15200,
        stock: 9,
        weight: 4200,
      },
    ],
  },
] as const;

export async function seedMehrayaCatalogItems(adminId: number): Promise<void> {
  const catMap = new Map<string, number>();

  for (const c of MEHRAYA_DECOR_CATEGORIES) {
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, c.slug))
      .limit(1);

    if (existing[0]) {
      await db
        .update(categories)
        .set({
          name: c.name,
          description: c.description,
          imageUrl: c.imageUrl,
          isFeatured: c.isFeatured,
          sortOrder: c.sortOrder,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(categories.id, existing[0].id));
      catMap.set(c.slug, existing[0].id);
    } else {
      const [created] = await db
        .insert(categories)
        .values({ ...c, isActive: true })
        .returning({ id: categories.id });
      catMap.set(c.slug, created.id);
    }
  }

  for (const spec of MEHRAYA_DECOR_PRODUCTS) {
    const existingProd = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, spec.slug))
      .limit(1);
    if (existingProd.length > 0) continue;

    const minPrice = Math.min(...spec.variants.map((v) => v.pricePkr));
    const firstCompare = spec.variants.find((v) => v.comparePkr)?.comparePkr;
    const cleanSpecs: Record<string, string> = {};
    for (const [k, val] of Object.entries(spec.specifications)) {
      if (typeof val === "string") {
        cleanSpecs[k] = val;
      }
    }

    const [createdProd] = await db
      .insert(products)
      .values({
        publicId: ulid(),
        slug: spec.slug,
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        specifications: cleanSpecs,
        status: "active",
        basePricePaisas: pkrToPaisas(minPrice),
        compareAtPricePaisas: firstCompare ? pkrToPaisas(firstCompare) : null,
        isFeatured: spec.isFeatured,
        isBestseller: spec.isBestseller,
        isNewArrival: spec.isNewArrival,
        tags: [...spec.tags],
        seoTitle: `${spec.title} | Mehraya Luxury Home Décor Pakistan`,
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

    await db.insert(productImages).values({
      productId: createdProd.id,
      url: spec.imageUrl,
      altText: `${spec.title} — Mehraya Luxury Home Décor`,
      sortOrder: 0,
      isPrimary: true,
    });

    for (let i = 0; i < spec.options.length; i++) {
      await db.insert(productOptions).values({
        productId: createdProd.id,
        name: spec.options[i].name,
        values: [...spec.options[i].values],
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
          optionValues: { ...v.optionValues } as Record<string, string>,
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
        note: "Initial Mehraya Home Décor catalogue stock",
      });
    }
  }
}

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
        fullName: "Mehraya Administrator",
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

  // 2. Seed Pakistani Shipping Zones & Rates (PKR 7,000 Free Shipping Threshold per Slide 12)
  const existingZones = await db
    .select({ id: shippingZones.id })
    .from(shippingZones)
    .limit(1);
  if (existingZones.length === 0) {
    const zoneSpecs = [
      {
        name: "Same-City Express (Lahore)",
        cities: ["Lahore"],
        provinces: [],
        priority: 1,
        isDefault: false,
        rate: {
          name: "Same-City White-Glove Express",
          baseRatePaisas: pkrToPaisas(200),
          freeShippingThresholdPaisas: pkrToPaisas(7000),
          baseWeightGrams: 1500,
          perKgSurchargePaisas: pkrToPaisas(100),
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
          name: "Major Cities Protected Courier",
          baseRatePaisas: pkrToPaisas(300),
          freeShippingThresholdPaisas: pkrToPaisas(7000),
          baseWeightGrams: 1500,
          perKgSurchargePaisas: pkrToPaisas(130),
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
          baseRatePaisas: pkrToPaisas(450),
          freeShippingThresholdPaisas: pkrToPaisas(10000),
          baseWeightGrams: 1500,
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
          name: "Nationwide Protected Courier",
          baseRatePaisas: pkrToPaisas(350),
          freeShippingThresholdPaisas: pkrToPaisas(7000),
          baseWeightGrams: 1500,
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

  // 3. Seed Bank Accounts
  const existingBanks = await db
    .select({ id: bankAccounts.id })
    .from(bankAccounts)
    .limit(1);
  if (existingBanks.length === 0) {
    await db.insert(bankAccounts).values([
      {
        bankName: "Meezan Bank (Update in Admin)",
        accountTitle: "MEHRAYA HOME DECOR PVT LTD",
        accountNumber: "0201-0109988776",
        iban: "PK36MEZN0002010109988776",
        raastId: "03000000000",
        instructions:
          "Include your Mehraya Order Number in transfer remarks and upload the receipt below.",
        isActive: true,
        sortOrder: 1,
      },
      {
        bankName: "HBL — Habib Bank Limited (Update in Admin)",
        accountTitle: "MEHRAYA HOME DECOR PVT LTD",
        accountNumber: "1455-7901234503",
        iban: "PK48HABB0014557901234503",
        raastId: null,
        instructions: "IBFT / Online transfer accepted 24/7.",
        isActive: true,
        sortOrder: 2,
      },
    ]);
  }

  // 4. Seed Sample Privilege Discounts
  const existingDiscounts = await db
    .select({ id: discounts.id })
    .from(discounts)
    .limit(1);
  if (existingDiscounts.length === 0) {
    await db.insert(discounts).values([
      {
        code: "WELCOME10",
        description: "10% privilege on orders above PKR 2,500 (max PKR 1,500)",
        type: "percentage",
        value: 10,
        minOrderPaisas: pkrToPaisas(2500),
        maxDiscountPaisas: pkrToPaisas(1500),
        isActive: true,
      },
      {
        code: "FLAT500",
        description: "PKR 500 off orders above PKR 4,000",
        type: "fixed_amount",
        value: pkrToPaisas(500),
        minOrderPaisas: pkrToPaisas(4000),
        isActive: true,
      },
      {
        code: "FREESHIP",
        description: "Complimentary nationwide delivery above PKR 3,000",
        type: "free_shipping",
        value: 0,
        minOrderPaisas: pkrToPaisas(3000),
        isActive: true,
      },
    ]);
  }

  // 5. Seed Mehraya Luxury Home Décor Collections & Pieces
  const existingCats = await db
    .select({ id: categories.id })
    .from(categories)
    .limit(1);
  if (existingCats.length === 0) {
    await seedMehrayaCatalogItems(adminId);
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
      console.log(`Mehraya seed complete (driver: ${driver}).`);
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
