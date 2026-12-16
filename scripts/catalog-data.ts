import type { Category } from "@prisma/client";

/**
 * The demo catalog created by scripts/seed-catalog.ts.
 * Values are written like the admin form sends them (price "149.00"), so the seed
 * validates them with the same productSchema. All products are in EUR and active.
 *
 * Images: Unsplash photos, free to use under the Unsplash License (checked on each photo page).
 * The URL parameters make Unsplash deliver a 1200 px wide JPEG (well under the 2 MB limit).
 */
export type CatalogItem = {
  name: string;
  category: Category;
  price: string;
  stock: number;
  description: string;
  imageUrl: string;
  unsplashPageUrl: string;
  photographer: string;
};

const unsplashImage = (photo: string) => `https://images.unsplash.com/${photo}?w=1200&q=80&fm=jpg`;

export const catalog: CatalogItem[] = [
  // Electronics
  {
    name: "Fjord Wireless Headphones",
    category: "ELECTRONICS",
    price: "149.00",
    stock: 12,
    description:
      "Over-ear Bluetooth headphones with noise cancelling and up to 30 hours of battery. Soft memory-foam cushions for long listening.",
    imageUrl: unsplashImage("photo-1505740420928-5e560c06d30e"),
    unsplashPageUrl: "https://unsplash.com/photos/flatlay-photography-of-wireless-headphones-PDX_a_82obo",
    photographer: "C D-X",
  },
  {
    name: "Lumo Portable Speaker",
    category: "ELECTRONICS",
    price: "79.00",
    stock: 18,
    description:
      "Compact Bluetooth speaker with a fabric grille and a leather strap. Splash-resistant, with 12 hours of playback.",
    imageUrl: unsplashImage("photo-1582978571763-2d039e56f0c3"),
    unsplashPageUrl: "https://unsplash.com/photos/white-and-silver-portable-speaker-on-brown-wooden-table-gbG65gRAGx4",
    photographer: "Nicolas J Leclercq",
  },
  {
    name: "Blick Instant Camera",
    category: "ELECTRONICS",
    price: "99.00",
    stock: 8,
    description:
      "Point, shoot and print credit-card-sized photos in about a minute. Built-in flash and selfie mirror.",
    imageUrl: unsplashImage("photo-1588294566662-e2e7c54ded11"),
    unsplashPageUrl: "https://unsplash.com/photos/white-and-black-point-and-shoot-camera-x4BnjRAHa0s",
    photographer: "Yucel M",
  },
  {
    name: "Tyst Wireless Keyboard",
    category: "ELECTRONICS",
    price: "69.00",
    stock: 15,
    description: "Slim keyboard with quiet, low-profile keys. Pairs with up to three devices over Bluetooth.",
    imageUrl: unsplashImage("photo-1587829741301-dc798b83add3"),
    unsplashPageUrl: "https://unsplash.com/photos/silver-and-white-computer-keyboard-PXaQXThG1FY",
    photographer: "Clay Banks",
  },

  // Clothing
  {
    name: "Fjäll Merino Sweater",
    category: "CLOTHING",
    price: "95.00",
    stock: 20,
    description:
      "Cable-knit crew neck in soft merino wool. Warm without bulk, from autumn walks to winter evenings.",
    imageUrl: unsplashImage("photo-1643015862949-5c8d15a4242e"),
    unsplashPageUrl: "https://unsplash.com/photos/a-pile-of-sweaters-sitting-next-to-each-other-NPPlYOnhBuQ",
    photographer: "Ruta Gudeliene",
  },
  {
    name: "Vinter Wool Beanie",
    category: "CLOTHING",
    price: "29.00",
    stock: 35,
    description: "Chunky hand-knit beanie in undyed grey wool. One size, with a fold-up cuff.",
    imageUrl: unsplashImage("photo-1544967919-44c1ef2f9e7a"),
    unsplashPageUrl: "https://unsplash.com/photos/gray-knitted-beanie-hat-y7NBxZuL-_w",
    photographer: "la crafter",
  },
  {
    name: "Regn Rain Jacket",
    category: "CLOTHING",
    price: "129.00",
    stock: 10,
    description: "Lightweight waterproof jacket with taped seams and a roomy hood. Packs into its own pocket.",
    imageUrl: unsplashImage("photo-1760637627257-b5ae5598d486"),
    unsplashPageUrl: "https://unsplash.com/photos/person-in-raincoat-walks-through-misty-green-hills-go7CZKrjZ8I",
    photographer: "sayan Nath",
  },
  {
    name: "Mönster Wool Socks",
    category: "CLOTHING",
    price: "19.00",
    stock: 40,
    description: "Thick knitted socks with a traditional Nordic pattern. Reinforced heel and toe.",
    imageUrl: unsplashImage("photo-1730448111621-c0524e75b0e8"),
    unsplashPageUrl: "https://unsplash.com/photos/three-pairs-of-patterned-socks-laying-on-a-white-sheet-gDtnXXUrd9k",
    photographer: "Anna Evans",
  },

  // Home
  {
    name: "Lera Stoneware Mug",
    category: "HOME",
    price: "18.00",
    stock: 40,
    description: "Simple white stoneware mug, 350 ml. Dishwasher and microwave safe.",
    imageUrl: unsplashImage("photo-1570784332176-fdd73da66f03"),
    unsplashPageUrl: "https://unsplash.com/photos/white-ceramic-mug-Ha5_JcYArf0",
    photographer: "Samantha Ram",
  },
  {
    name: "Hygge Knit Throw",
    category: "HOME",
    price: "69.00",
    stock: 14,
    description: "Cream throw in a soft cotton-wool blend, 130 × 170 cm. Made for the sofa and long evenings.",
    imageUrl: unsplashImage("photo-1766727923658-ae4d4d837239"),
    unsplashPageUrl: "https://unsplash.com/photos/a-cream-colored-textured-towel-draped-over-a-basket-ftj5cJbA2UY",
    photographer: "Sohail Asim",
  },
  {
    name: "Glöd Candle Set",
    category: "HOME",
    price: "24.00",
    stock: 30,
    description: "Three unscented pillar candles in natural wax. About 40 hours of burn time each.",
    imageUrl: unsplashImage("photo-1605101600616-a8c6db5b98aa"),
    unsplashPageUrl: "https://unsplash.com/photos/white-pillar-candle-on-brown-wooden-table-7rGgIDEm6GM",
    photographer: "Sixteen Miles Out",
  },
  {
    name: "Ljus Table Lamp",
    category: "HOME",
    price: "89.00",
    stock: 9,
    description: "Oak tripod lamp with a linen shade and warm, dimmable light. Bulb included.",
    imageUrl: unsplashImage("photo-1517991104123-1d56a6e81ed9"),
    unsplashPageUrl: "https://unsplash.com/photos/brown-and-white-table-lamp-with-light-pdIwPL3HU2s",
    photographer: "Joel Henry",
  },

  // Sports
  {
    name: "Balans Yoga Set",
    category: "SPORTS",
    price: "59.00",
    stock: 16,
    description: "Natural rubber yoga mat with two cork blocks. Non-slip, 4 mm thick.",
    imageUrl: unsplashImage("photo-1646239646963-b0b9be56d6b5"),
    unsplashPageUrl: "https://unsplash.com/photos/a-yoga-mat-with-two-blocks-on-top-of-it-b8Q5fHBsyik",
    photographer: "Samantha Sheppard",
  },
  {
    name: "Källa Steel Bottle",
    category: "SPORTS",
    price: "29.00",
    stock: 35,
    description: "Insulated stainless-steel bottle, 750 ml. Keeps drinks cold for 24 hours and hot for 12.",
    imageUrl: unsplashImage("photo-1605608800690-9e496dfdac1c"),
    unsplashPageUrl:
      "https://unsplash.com/photos/person-in-blue-denim-jacket-holding-stainless-steel-bottle-4Kd3svPFuEI",
    photographer: "Bluewater Sweden",
  },
  {
    name: "Vandra Daypack 28 L",
    category: "SPORTS",
    price: "119.00",
    stock: 11,
    description: "Hiking backpack with a ventilated back panel and a hip belt. Fits a 15-inch laptop.",
    imageUrl: unsplashImage("photo-1509762774605-f07235a08f1f"),
    unsplashPageUrl:
      "https://unsplash.com/photos/grey-and-black-hiking-backpack-and-cyan-tumbler-on-grey-rock-during-sunset-8sjBzL1IyMo",
    photographer: "Josiah Weiss",
  },
  {
    name: "Fika Trail Flask",
    category: "SPORTS",
    price: "35.00",
    stock: 22,
    description: "Vacuum flask, 500 ml, with a cup lid for coffee on the trail. Keeps drinks hot for 12 hours.",
    imageUrl: unsplashImage("photo-1541346592492-55018cecdfe0"),
    unsplashPageUrl: "https://unsplash.com/photos/man-in-blue-jacket-pouring-coffee-in-cup-outdoors-2AgviBGD4eY",
    photographer: "Kamil Szumotalski",
  },

  // Other
  {
    name: "Anteckna Notebook",
    category: "OTHER",
    price: "16.00",
    stock: 30,
    description: "A5 spiral notebook with 120 lined pages. Lies flat when open.",
    imageUrl: unsplashImage("photo-1760720962384-e470ee773c1f"),
    unsplashPageUrl: "https://unsplash.com/photos/a-blank-notebook-with-a-pen-on-striped-fabric-lbUGjGg0cvM",
    photographer: "Kelly Sikkema",
  },
  {
    name: "Rost Coffee Beans 250 g",
    category: "OTHER",
    price: "14.00",
    stock: 25,
    description: "Light-roast whole beans from a small Nordic roastery. Notes of berries and dark chocolate.",
    imageUrl: unsplashImage("photo-1695245503558-5cdb37f49092"),
    unsplashPageUrl: "https://unsplash.com/photos/a-brown-paper-bag-sitting-on-top-of-a-white-table-wizWrRZJXSg",
    photographer: "With Mahdy",
  },
];

/** "Fjäll Merino Sweater" → "fjall-merino-sweater": used for the image file name and the Stripe idempotency key */
export function catalogSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // ä → a, ö → o
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
