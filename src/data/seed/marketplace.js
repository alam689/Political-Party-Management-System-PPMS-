import { rng, pick, between, chance } from "../../lib/format.js";
import { person, place, phone, dateBack, dayOf } from "./common.js";
import { seedMembers } from "./members.js";

export const CATEGORIES = ["Agriculture & food", "Handicrafts", "Clothing & textiles", "Books & stationery", "Electronics", "Home & kitchen", "Services"];
export const SHOP_TONE = { Pending: "amber", Active: "green", Suspended: "rose" };
export const PRODUCT_TONE = { Pending: "amber", Live: "green", Held: "rose", "Out of stock": "teal" };
export const ORDER_STAGES = ["Placed", "Confirmed", "Packed", "Shipped", "Delivered", "Completed"];
export const ORDER_TONE = { Placed: "amber", Confirmed: "blue", Packed: "violet", Shipped: "teal", Delivered: "green", Completed: "green", Disputed: "rose", Cancelled: "rose" };
export const PAY_METHODS = ["bKash", "Nagad", "Card", "Cash on delivery"];
export const COURIERS = ["Pathao", "RedX", "Steadfast", "Sundarban", "Local pickup"];
export const DEFAULT_SETTINGS = { commissionPct: 3, fundPct: 2, prohibited: ["weapon", "alcohol", "tobacco", "medicine", "counterfeit"], autoApproveSellers: false };

const PRODUCTS = {
  "Agriculture & food": [["Aromatic Kalijira rice (5 kg)", 650], ["Sundarban honey (500 g)", 900], ["Mango — Himsagar (12 kg)", 1400], ["Mustard oil (1 L)", 320], ["Dried fish (Loitta, 500 g)", 550]],
  Handicrafts: [["Nakshi kantha (double)", 4800], ["Jute shopping bag", 350], ["Terracotta wall plate", 700], ["Bamboo lamp shade", 1200], ["Shital pati mat", 1800]],
  "Clothing & textiles": [["Jamdani saree", 6500], ["Tangail cotton saree", 1900], ["Panjabi (khadi)", 1450], ["Lungi (Sirajganj)", 480], ["Handloom gamcha", 180]],
  "Books & stationery": [["Party history (Bangla)", 420], ["Bangla dictionary", 780], ["Notebook set (3)", 260]],
  Electronics: [["Solar lantern", 1600], ["Power bank 10,000 mAh", 1350], ["Rechargeable fan", 2200]],
  "Home & kitchen": [["Clay water pot", 450], ["Brass kalai plate", 1100], ["Bamboo basket set", 620]],
  Services: [["Tailoring — panjabi", 700], ["Tutoring (per month)", 2500], ["Photography (event)", 6000]],
};

export function seedShops() {
  const r = rng(211);
  const members = seedMembers().filter((m) => m.status === "Active" && m.feePaid);
  return Array.from({ length: 18 }, (_, i) => {
    const m = members[(i * 5) % members.length];
    const cat = pick(r, CATEGORIES);
    return { id: `SHP-${String(i + 1).padStart(4, "0")}`, name: pick(r, ["Gram Bangla", "Sonar", "Nakshi", "Padma", "Meghna", "Surma", "Jamuna", "Bhorer"]) + " " + pick(r, ["Store", "Ghor", "Bazaar", "Crafts", "Agro", "Fashion"]), owner: m.name, memberId: m.id, district: m.district, thana: m.thana, category: cat, phone: m.phone, payout: pick(r, ["bKash", "Nagad", "Bank"]), status: i < 15 ? "Active" : "Pending", rating: (3.5 + r() * 1.5).toFixed(1), sales: 0, fundContributed: 0, createdAt: dateBack(r, 200), log: [] };
  });
}

export function seedProducts() {
  const r = rng(223);
  const shops = seedShops();
  const out = [];
  let n = 0;
  for (const s of shops.filter((x) => x.status === "Active")) {
    const list = PRODUCTS[s.category];
    for (const [name, price] of list.slice(0, between(r, 2, list.length))) {
      n += 1;
      const stock = between(r, 0, 80);
      out.push({ id: `PRD-${String(n).padStart(4, "0")}`, name, shopId: s.id, shop: s.name, seller: s.owner, district: s.district, category: s.category, price, stock, status: stock === 0 ? "Out of stock" : chance(r, 0.9) ? "Live" : "Pending", sold: between(r, 0, 120), rating: (3.5 + r() * 1.5).toFixed(1), description: `${name} from ${s.district}, sold by a verified party member. Delivery across Bangladesh.`, image: "", createdAt: dateBack(r, 150) });
    }
  }
  return out;
}

export function seedOrders() {
  const r = rng(227);
  const products = seedProducts().filter((p) => p.status === "Live");
  return Array.from({ length: 40 }, (_, i) => {
    const p = pick(r, products);
    const qty = between(r, 1, 3);
    const subtotal = p.price * qty;
    const stage = pick(r, [...ORDER_STAGES, "Completed", "Completed", "Disputed"]);
    const buyer = person(r);
    const pl = place(r);
    const at = dateBack(r, 40);
    return { id: `ORD-${String(i + 1).padStart(4, "0")}`, at, buyer: buyer.name, buyerId: `BD-${2026000 + between(r, 1, 120) * 137}`, address: `${pick(r, ["House", "Holding"])} ${between(r, 1, 120)}, ${pl.thana}, ${pl.district}`, items: [{ productId: p.id, name: p.name, qty, price: p.price }], shopId: p.shopId, shop: p.shop, subtotal, delivery: 80, fundShare: Math.round(subtotal * 0.02), commission: Math.round(subtotal * 0.03), total: subtotal + 80, method: pick(r, PAY_METHODS), courier: stage === "Placed" || stage === "Confirmed" ? "" : pick(r, COURIERS), tracking: stage === "Shipped" || stage === "Delivered" || stage === "Completed" ? `TRK${between(r, 100000, 999999)}` : "", status: stage, settled: stage === "Completed" && chance(r, 0.6), log: [{ at, by: "System", type: "system", text: "Order placed" }] };
  });
}
