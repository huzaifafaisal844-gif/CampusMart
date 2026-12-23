/* Seeds 50 vendors, 2,000 products, 500 users, 5,000 orders (plus items, reviews, wishlists).
   Deterministic: the same seed always yields the same data. Run: npm run db:seed */
import "dotenv/config";
import { Pool } from "pg";
import { rmSync } from "node:fs";
import bcrypt from "bcryptjs";
import { mulberry32 } from "../src/lib/rand";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const r = mulberry32(337);
const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

async function insert(table: string, cols: string[], rows: unknown[][], returning = "") {
  const out: Record<string, unknown>[] = [];
  for (let i = 0; i < rows.length; i += 1000) {
    const chunk = rows.slice(i, i + 1000);
    const params: unknown[] = [];
    const values = chunk.map((row) => `(${row.map((v) => { params.push(v); return `$${params.length}`; }).join(",")})`);
    const res = await pool.query(`insert into ${table} (${cols.join(",")}) values ${values.join(",")} ${returning}`, params);
    out.push(...res.rows);
  }
  return out;
}

const TREE: Record<string, Record<string, string[]>> = {
  books: { engineering: ["mechanics", "electrical", "software"], sciences: ["calculus", "physics", "chemistry"], humanities: [] },
  electronics: { calculators: [], laptops: [], accessories: [] },
  merch: { hoodies: [], tees: [], stickers: [] },
  services: { tutoring: [], printing: [], repairs: [] },
  stationery: { notebooks: [], "art-supplies": [] },
  food: { baked: [], snacks: [] },
};
const title = (s: string) => s.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

const ITEMS: Record<string, { names: string[]; price: [number, number] }> = {
  mechanics: { names: ["Engineering Mechanics: Statics", "Dynamics, 14th ed.", "Strength of Materials", "Fluid Mechanics notes bundle", "Thermodynamics workbook"], price: [800, 4500] },
  electrical: { names: ["Circuit Analysis (Hayt)", "Signals and Systems", "Electronic Devices (Floyd)", "Digital Logic Design", "Power Systems handbook"], price: [700, 4200] },
  software: { names: ["Clean Code", "Introduction to Algorithms (CLRS)", "Database System Concepts", "Operating System Concepts", "Computer Networks (Tanenbaum)"], price: [900, 5200] },
  calculus: { names: ["Calculus (Thomas), second-hand", "Calculus: Early Transcendentals", "Linear Algebra and Its Applications", "Differential Equations solved problems", "Calculus past papers 2019–2025"], price: [400, 3800] },
  physics: { names: ["Fundamentals of Physics (Halliday)", "University Physics", "Modern Physics lab manual", "Physics I solved assignments"], price: [500, 4000] },
  chemistry: { names: ["General Chemistry (Zumdahl)", "Organic Chemistry notes", "Organic Chemistry (Clayden)"], price: [450, 3500] },
  humanities: { names: ["Pakistan Studies notes", "Islamic Studies compendium", "Technical Writing guide", "Communication Skills workbook"], price: [250, 1500] },
  calculators: { names: ["Casio fx-991ES Plus", "Casio fx-570ES", "Casio fx-82MS", "Graphing calculator"], price: [1500, 9000] },
  laptops: { names: ["Refurbished ThinkPad T480", "Dell Latitude 7490", "HP EliteBook 840 G5"], price: [45000, 95000] },
  accessories: { names: ["USB-C hub 7-in-1", "Wireless mouse", "Laptop sleeve 14-inch", "Arduino Uno starter kit", "Breadboard + jumper set"], price: [600, 6500] },
  hoodies: { names: ["Society hoodie, black", "Batch '27 hoodie", "Club zip hoodie", "Sports gala hoodie"], price: [2200, 4800] },
  tees: { names: ["Hackathon tee", "Orientation week tee", "Society logo tee", "Logo tee, white"], price: [900, 1900] },
  stickers: { names: ["Laptop sticker pack", "Holographic logo sticker", "Code-joke sticker sheet"], price: [100, 450] },
  tutoring: { names: ["Calculus tutoring, 1 hour", "OOP lab help session", "Physics exam prep, 4 sessions", "DSA crash course"], price: [800, 6000] },
  printing: { names: ["A4 printing, 100 pages", "Spiral binding", "Poster print A2", "Thesis hardbinding"], price: [150, 2500] },
  repairs: { names: ["Laptop screen replacement", "Phone battery swap", "Keyboard cleaning + repair", "OS reinstall and setup"], price: [500, 12000] },
  notebooks: { names: ["Grid notebook A5", "Lab journal hardbound", "Engineering pad (pack of 3)"], price: [150, 900] },
  "art-supplies": { names: ["Colour pencil set (24)", "Graphite pencils, 2H to 8B", "Drafting pencil tin", "Sketching pencils (12)"], price: [300, 3500] },
  baked: { names: ["Brownie box (6)", "Banana bread loaf", "Cinnamon rolls (4)", "Chocolate chip cookies (10)"], price: [250, 1400] },
  snacks: { names: ["Samosa platter", "Chai + rusk combo", "Fruit chaat cup", "Popcorn tub"], price: [100, 600] },
};
const BOOK_LEAVES = ["mechanics", "electrical", "software", "calculus", "physics", "chemistry", "humanities"];
// Condition suffixes that make sense for each kind of item; food, services and stationery get none.
const CONDITIONS: Record<string, string[]> = {
  ...Object.fromEntries(BOOK_LEAVES.map((l) => [l, ["", " (like new)", " (good condition)", " (some highlighting)"]])),
  calculators: ["", " (like new)", " (boxed)", " (used)"], laptops: ["", " (boxed)", " (used)"], accessories: ["", " (like new)", " (boxed)"],
  hoodies: [" (S)", " (M)", " (L)", " (XL)"], tees: [" (S)", " (M)", " (L)", " (XL)"],
};
// What each named vendor sells, by leaf slug. Vendors not listed are students clearing out second-hand kit.
const SELLS: Record<string, string[]> = {
  "IEEE Student Branch": ["electrical", "accessories", "tees"], "ACM Chapter": ["software", "tutoring", "stickers", "tees"],
  "Robotics Club": ["accessories", "hoodies"], "Debating Society": ["humanities", "tees"], "Dramatics Club": ["tees", "hoodies"],
  "Photography Society": ["printing", "tees"], "Sports Society": ["hoodies", "tees"], "Literary Circle": ["humanities", "notebooks"],
  "Entrepreneurship Society": ["stickers", "tees", "baked"], "Google Developer Group": ["software", "stickers", "tees"],
  "Media Club": ["printing", "stickers"], "Music Society": ["tees", "hoodies"], "Blood Donors Society": ["baked", "tees"],
  "Environment Club": ["notebooks", "tees"], "Character Building Society": ["humanities", "tutoring"],
  "Bookworm Exchange": BOOK_LEAVES, "Chai Corner": ["snacks"], "Quick Print": ["printing"], "Byte Repairs": ["repairs"],
  "Notes Hub": ["calculus", "physics", "mechanics", "humanities"], "Second Shelf": BOOK_LEAVES, "Campus Bakes": ["baked"],
  "Calc Kings": ["calculators"], "Thread & Ink": ["hoodies", "tees"], "Sticker Lab": ["stickers"], "Lab Coat Co.": ["chemistry", "physics"],
  "Grid & Graph": ["notebooks", "art-supplies"], "Late Night Snacks": ["snacks", "baked"], "Tutor Desk": ["tutoring"],
  "Cable Drawer": ["accessories", "laptops"], "Draft Room": ["art-supplies", "notebooks"], "Hostel Market": ["snacks", "accessories", "notebooks"],
  "Gate 2 Books": BOOK_LEAVES, "Byte Size Tutors": ["tutoring"], "Paper Plane Prints": ["printing"],
};
const SECOND_HAND = [...BOOK_LEAVES, "calculators", "laptops", "accessories", "notebooks"];
const SOCIETIES = ["IEEE Student Branch", "ACM Chapter", "Robotics Club", "Debating Society", "Dramatics Club", "Photography Society", "Sports Society", "Literary Circle", "Entrepreneurship Society", "Google Developer Group", "Media Club", "Music Society", "Blood Donors Society", "Environment Club", "Character Building Society"];
const SHOPS = ["Bookworm Exchange", "Chai Corner", "Quick Print", "Byte Repairs", "Notes Hub", "Second Shelf", "Campus Bakes", "Calc Kings", "Thread & Ink", "Sticker Lab", "Lab Coat Co.", "Grid & Graph", "Late Night Snacks", "Tutor Desk", "Cable Drawer", "Draft Room", "Hostel Market", "Gate 2 Books", "Byte Size Tutors", "Paper Plane Prints"];
const FIRST = ["Ali", "Ayesha", "Hamza", "Fatima", "Usman", "Zainab", "Bilal", "Hira", "Ahmed", "Maryam", "Saad", "Iqra", "Hassan", "Noor", "Omar", "Sana", "Talha", "Amna", "Fahad", "Mahnoor", "Danish", "Areeba", "Haris", "Laiba"];
const LAST = ["Khan", "Malik", "Ahmed", "Raza", "Qureshi", "Siddiqui", "Butt", "Chaudhry", "Sheikh", "Iqbal", "Mirza", "Hussain", "Javed", "Aslam"];
const REVIEWS = ["Exactly as described, picked it up at the library gate.", "Good condition, seller was on time.", "A few pencil marks but fine for the price.", "Saved me a lot compared to the bookshop.", "Quick and friendly, would buy again.", "Took a while to reply but the item is great.", "Not quite as pictured, still usable.", "Brilliant, helped me pass the mid-term."];
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function main() {
  console.time("seed");
  await pool.query(`truncate wishlist_items, reviews, order_items, orders, product_images, products, categories, vendors, sessions, users restart identity cascade`);

  // Categories (path = materialised path for /categories/[...path])
  const leafIds: { id: number; slug: string }[] = [];
  for (const [top, subs] of Object.entries(TREE)) {
    const [t] = await insert("categories", ["parent_id", "slug", "name", "path"], [[null, top, title(top), top]], "returning id");
    for (const [sub, leaves] of Object.entries(subs)) {
      const [s] = await insert("categories", ["parent_id", "slug", "name", "path"], [[t.id, sub, title(sub), `${top}/${sub}`]], "returning id");
      if (!leaves.length) leafIds.push({ id: s.id as number, slug: sub });
      for (const leaf of leaves) {
        const [l] = await insert("categories", ["parent_id", "slug", "name", "path"], [[s.id, leaf, title(leaf), `${top}/${sub}/${leaf}`]], "returning id");
        leafIds.push({ id: l.id as number, slug: leaf });
      }
    }
  }

  // Users: 1 admin, 50 vendor owners, 449 buyers = 500. Same demo password for all.
  const hash = await bcrypt.hash("password123", 10);
  const userRows: unknown[][] = [["admin@campusmart.test", hash, "Admin Office", "admin"]];
  for (let i = 0; i < 50; i++) userRows.push([i === 0 ? "vendor@campusmart.test" : `vendor${i}@campusmart.test`, hash, `${pick(FIRST)} ${pick(LAST)}`, "vendor"]);
  for (let i = 0; i < 449; i++) userRows.push([i === 0 ? "buyer@campusmart.test" : `student${i}@campusmart.test`, hash, `${pick(FIRST)} ${pick(LAST)}`, "buyer"]);
  const users = await insert("users", ["email", "password_hash", "name", "role"], userRows, "returning id, role");
  const vendorOwners = users.filter((u) => u.role === "vendor").map((u) => u.id as number);
  const buyers = users.filter((u) => u.role === "buyer").map((u) => u.id as number);

  // Vendors
  const names = [...SOCIETIES, ...SHOPS];
  const vendorRows = vendorOwners.map((owner, i) => {
    const name = i < names.length ? names[i] : `${pick(FIRST)}'s ${pick(["Stall", "Corner", "Shelf", "Desk"])}`;
    const status = i >= 47 ? "suspended" : i >= 44 ? "pending" : "approved";
    return [owner, `${slugify(name)}${i < names.length ? "" : `-${i}`}`, name, `${name} sells to students on campus. Pick-up at the main library gate or the cafeteria, weekdays 10:00–16:00.`, status];
  });
  const vendors = await insert("vendors", ["owner_id", "slug", "name", "description", "status"], vendorRows, "returning id");

  // Products: 2,000 by default (SEED_PRODUCTS), spread over leaf categories, ~90% published
  const now = Date.now();
  const productRows: unknown[][] = [];
  const productLeaf: string[] = [];
  const N = Number(process.env.SEED_PRODUCTS ?? 2000); // raise (e.g. 100000) for performance work
  for (let i = 0; i < N; i++) {
    const v = pick(vendors);
    const slug = pick(SELLS[vendorRows[vendors.indexOf(v)][2] as string] ?? SECOND_HAND);
    const leaf = leafIds.find((l) => l.slug === slug);
    if (!leaf) throw new Error(`SELLS names unknown leaf ${slug}`);
    productLeaf.push(leaf.slug);
    const spec = ITEMS[leaf.slug];
    const name = pick(spec.names) + pick(CONDITIONS[leaf.slug] ?? [""]);
    const price = int(spec.price[0], spec.price[1]) * 100; // stored in paisa
    const created = new Date(now - int(0, 400) * 86400_000 - int(0, 86400_000));
    productRows.push([v.id, leaf.id, name, `${name}. Listed by a student seller on CampusMart; reserve online and collect on campus.`, price, int(0, 12), r() < 0.9 ? "published" : "draft", created, created]);
  }
  const products = await insert("products", ["vendor_id", "category_id", "title", "description", "price_cents", "stock", "status", "created_at", "updated_at"], productRows, "returning id, price_cents");

  // Every product gets its category's riso picture (public/catalog, drawn by scripts/catalog-art); 4 variants per category.
  await insert("product_images", ["product_id", "url", "position"], products.map((p, i) => [p.id, `/catalog/${productLeaf[i]}-${(p.id as number) % 4}.jpg`, 0]));

  // Orders: 5,000 by default (SEED_ORDERS) with 1-3 items each
  const statuses = ["reserved", "confirmed", "completed", "completed", "completed", "cancelled"];
  const orderRows: unknown[][] = [];
  const itemsPerOrder: { productId: number; qty: number; price: number }[][] = [];
  const ORDERS = Number(process.env.SEED_ORDERS ?? 5000);
  for (let i = 0; i < ORDERS; i++) {
    const items = Array.from({ length: int(1, 3) }, () => { const p = pick(products); return { productId: p.id as number, qty: int(1, 2), price: p.price_cents as number }; });
    itemsPerOrder.push(items);
    orderRows.push([pick(buyers), pick(statuses), items.reduce((s, it) => s + it.qty * it.price, 0), new Date(now - int(0, 300) * 86400_000)]);
  }
  const orders = await insert("orders", ["buyer_id", "status", "total_cents", "created_at"], orderRows, "returning id, buyer_id, status");
  const itemRows: unknown[][] = [];
  const reviewRows: unknown[][] = [];
  const reviewed = new Set<string>();
  orders.forEach((o, i) => itemsPerOrder[i].forEach((it) => {
    itemRows.push([o.id, it.productId, it.qty, it.price]);
    const key = `${it.productId}:${o.buyer_id}`;
    if (o.status === "completed" && r() < 0.6 && !reviewed.has(key)) {
      reviewed.add(key);
      reviewRows.push([it.productId, o.buyer_id, int(3, 5) - (r() < 0.15 ? 2 : 0), pick(REVIEWS)]);
    }
  }));
  await insert("order_items", ["order_id", "product_id", "quantity", "unit_price_cents"], itemRows);
  await insert("reviews", ["product_id", "user_id", "rating", "body"], reviewRows);

  const wish = new Set<string>();
  const wishRows: unknown[][] = [];
  for (let i = 0; i < 1500; i++) { const k = `${pick(buyers)}:${pick(products).id}`; if (!wish.has(k)) { wish.add(k); wishRows.push(k.split(":").map(Number)); } }
  await insert("wishlist_items", ["user_id", "product_id"], wishRows);

  await pool.query("analyze");
  console.timeEnd("seed");
  console.log({ users: users.length, vendors: vendors.length, products: products.length, orders: orders.length, orderItems: itemRows.length, reviews: reviewRows.length });
  await pool.end();
  // Cached query results from the old data would outlive the reseed (unstable_cache lives in .next/cache).
  rmSync(".next/cache/fetch-cache", { recursive: true, force: true });
}
main().catch((e) => { console.error(e); process.exit(1); });
