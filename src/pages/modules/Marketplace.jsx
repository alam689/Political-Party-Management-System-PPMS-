import { useMemo, useState } from "react";
import { Plus, Store, ShoppingCart, Package, Truck, Wallet, ShieldCheck, Ban, Settings2, Star, Search, X, ArrowRight, AlertTriangle, CheckCircle2, HandCoins, Trash2 } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer, { Avatar } from "../../components/kit/Drawer.jsx";
import FormDrawer, { EntityForm, validateFields, defaultsFor } from "../../components/kit/EntityForm.jsx";
import FileUpload from "../../components/registration/FileUpload.jsx";
import { BarList, Donut } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedShops, seedProducts, seedOrders, CATEGORIES, SHOP_TONE, PRODUCT_TONE, ORDER_STAGES, ORDER_TONE, PAY_METHODS, COURIERS, DEFAULT_SETTINGS } from "../../data/seed/marketplace.js";
import { seedMembers } from "../../data/seed/members.js";
import { money, fmtDate, fmtDateTime, sum, pct, groupBy, todayIso } from "../../lib/format.js";

const ACCENT = "#d97b3a";

export default function Marketplace() {
  const toast = useToast();
  const { items: shops, add: addShop, update: updateShop } = useCollection("shops", seedShops, { prefix: "SHP" });
  const { items: products, add: addProduct, update: updateProduct, remove: removeProduct } = useCollection("products", seedProducts, { prefix: "PRD" });
  const { items: orders, add: addOrder, update: updateOrder } = useCollection("orders", seedOrders, { prefix: "ORD" });
  const { items: settingsList, update: updateSettings } = useCollection("marketSettings", () => [{ id: "SET-0001", ...DEFAULT_SETTINGS }], { prefix: "SET" });
  const { items: members } = useCollection("members", seedMembers, { prefix: "BD" });
  const { add: addPayment } = useCollection("payments", () => [], { prefix: "PAY" });
  const { add: addComplaint } = useCollection("complaints", () => [], { prefix: "CPL" });
  const settings = settingsList[0] || { id: "SET-0001", ...DEFAULT_SETTINGS };
  const [view, setView] = useState("storefront");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [cart, setCart] = useState([]);
  const [checkout, setCheckout] = useState(false);
  const [openProduct, setOpenProduct] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);
  const [openShop, setOpenShop] = useState(null);
  const [shopForm, setShopForm] = useState(false);
  const [productForm, setProductForm] = useState(null);
  const [productImage, setProductImage] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [settingsForm, setSettingsForm] = useState(false);

  const live = products.filter((p) => p.status === "Live");
  const gmv = sum(orders.filter((o) => o.status !== "Cancelled"), (o) => o.subtotal);
  const kpis = [
    { label: "Active Sellers", value: shops.filter((s) => s.status === "Active").length, sub: `${shops.filter((s) => s.status === "Pending").length} awaiting approval` },
    { label: "Live Products", value: live.length, sub: `${products.filter((p) => p.status === "Pending").length} in moderation` },
    { label: "Orders", value: orders.length, sub: `${orders.filter((o) => !["Completed", "Cancelled", "Disputed"].includes(o.status)).length} in progress`, tone: "blue" },
    { label: "Fund Contribution", value: money(sum(orders.filter((o) => o.status === "Completed"), (o) => o.fundShare)), sub: `${settings.fundPct}% of ${money(gmv)} GMV`, tone: "green" },
  ];

  const visible = useMemo(() => live.filter((p) => (cat === "All" || p.category === cat) && (!q || `${p.name} ${p.shop} ${p.district}`.toLowerCase().includes(q.toLowerCase()))), [live, cat, q]);
  const cartTotal = sum(cart, (c) => c.price * c.qty);
  const addToCart = (p) => { setCart((c) => (c.some((x) => x.id === p.id) ? c.map((x) => (x.id === p.id ? { ...x, qty: Math.min(p.stock, x.qty + 1) } : x)) : [...c, { ...p, qty: 1 }])); toast(`${p.name} added to cart`, "blue"); };
  const product = openProduct ? products.find((p) => p.id === openProduct) : null;
  const order = openOrder ? orders.find((o) => o.id === openOrder) : null;
  const shop = openShop ? shops.find((s) => s.id === openShop) : null;
  const prohibited = (name) => settings.prohibited.some((w) => name.toLowerCase().includes(w));

  const checkoutFields = [
    { key: "buyer", label: "Buyer (member)", type: "select", options: members.filter((m) => m.status === "Active").map((m) => `${m.name} (${m.id})`), required: true, span: 2 },
    { key: "address", label: "Delivery address", type: "textarea", required: true, span: 2, rows: 2 },
    { key: "method", label: "Payment", type: "select", options: PAY_METHODS, required: true, default: "bKash" },
    { key: "courier", label: "Delivery", type: "select", options: COURIERS, required: true, default: "Pathao" },
  ];
  const shopFields = [
    { key: "member", label: "Seller (verified member)", type: "select", options: members.filter((m) => m.status === "Active").map((m) => `${m.name} (${m.id})`), required: true, span: 2, hint: "Only active, fee-current members can sell", validate: (v) => { const m = members.find((x) => v.endsWith(`(${x.id})`)); return m && !m.feePaid ? "This member has unpaid fees — selling privilege is suspended" : undefined; } },
    { key: "name", label: "Shop name", type: "text", required: true },
    { key: "category", label: "Main category", type: "select", options: CATEGORIES, required: true },
    { key: "payout", label: "Payout method", type: "select", options: ["bKash", "Nagad", "Bank"], required: true, default: "bKash" },
    { key: "policies", label: "I accept the marketplace code of conduct and the party-fund contribution on every sale", type: "checkbox", span: 2, validate: (v) => (!v ? "Required" : undefined), required: true },
  ];
  const productFields = [
    { key: "name", label: "Product name", type: "text", required: true, span: 2, validate: (v) => (prohibited(v) ? "This item matches a prohibited category" : undefined) },
    { key: "shop", label: "Shop", type: "select", options: shops.filter((s) => s.status === "Active").map((s) => s.name), required: true },
    { key: "category", label: "Category", type: "select", options: CATEGORIES, required: true },
    { key: "price", label: "Price", type: "money", min: 1, required: true },
    { key: "stock", label: "Stock", type: "number", min: 0, required: true, default: 10 },
    { key: "description", label: "Description (Bangla or English)", type: "textarea", span: 2, rows: 3 },
  ];
  const settingsFields = [{ key: "commissionPct", label: "Platform commission %", type: "number", min: 0, max: 20, required: true }, { key: "fundPct", label: "Party fund contribution %", type: "number", min: 0, max: 20, required: true }, { key: "prohibitedText", label: "Prohibited keywords (comma separated)", type: "text", span: 2 }, { key: "autoApproveSellers", label: "Auto-approve sellers who pass membership checks", type: "checkbox", span: 2 }];

  const placeOrder = (v) => {
    const m = members.find((x) => v.buyer.endsWith(`(${x.id})`));
    const byShop = groupBy(cart, (c) => c.shopId);
    Object.entries(byShop).forEach(([shopId, items]) => {
      const subtotal = sum(items, (c) => c.price * c.qty);
      const s = shops.find((x) => x.id === shopId);
      const o = addOrder({ at: new Date().toISOString(), buyer: m?.name || v.buyer, buyerId: m?.id || "", address: v.address, items: items.map((c) => ({ productId: c.id, name: c.name, qty: c.qty, price: c.price })), shopId, shop: s?.name || "", subtotal, delivery: 80, fundShare: Math.round(subtotal * settings.fundPct / 100), commission: Math.round(subtotal * settings.commissionPct / 100), total: subtotal + 80, method: v.method, courier: v.courier, tracking: "", status: "Placed", settled: false, log: [logEntry(`Order placed · ${v.method}`, m?.name || "Buyer", "system")] });
      items.forEach((c) => updateProduct(c.id, (p) => ({ ...p, stock: Math.max(0, p.stock - c.qty), sold: p.sold + c.qty, status: p.stock - c.qty <= 0 ? "Out of stock" : p.status })));
      toast(`Order ${o.id} placed with ${s?.name}`);
    });
    setCart([]); setCheckout(false); setView("orders");
  };
  const advance = (o) => {
    const i = ORDER_STAGES.indexOf(o.status);
    const next = ORDER_STAGES[Math.min(i + 1, ORDER_STAGES.length - 1)];
    const patch = { status: next, log: [...(o.log || []), logEntry(`Status → ${next}`)] };
    if (next === "Shipped") patch.tracking = `TRK${Date.now().toString().slice(-6)}`;
    if (next === "Completed") { addPayment({ date: new Date().toISOString(), amount: o.fundShare, method: o.method, ref: o.id, purpose: "Marketplace fund share", member: o.shop, memberId: o.shopId, status: "Received" }); updateShop(o.shopId, (s) => ({ ...s, sales: s.sales + o.subtotal, fundContributed: s.fundContributed + o.fundShare })); }
    updateOrder(o.id, patch);
    toast(next === "Completed" ? `Completed — ${money(o.fundShare, { compact: false })} posted to the party fund` : `Order ${next.toLowerCase()}`);
  };
  const settle = () => { const due = orders.filter((o) => o.status === "Completed" && !o.settled); due.forEach((o) => updateOrder(o.id, { settled: true, log: [...(o.log || []), logEntry("Seller payout settled")] })); toast(`${due.length} orders settled — ${money(sum(due, (o) => o.subtotal - o.commission - o.fundShare))} paid out to sellers`); };

  const orderColumns = [
    { key: "id", label: "Order", render: (o) => <><b>{o.id}</b><span className="cell-sub">{fmtDateTime(o.at)} · {o.method}</span></> },
    { key: "buyer", label: "Buyer" },
    { key: "shop", label: "Shop", render: (o) => <>{o.shop}<span className="cell-sub">{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</span></> },
    { key: "total", label: "Total", align: "right", render: (o) => <b className="num">{money(o.total, { compact: false })}</b> },
    { key: "fundShare", label: "Fund share", align: "right", render: (o) => <span className="num" style={{ color: "var(--tone-green)" }}>{money(o.fundShare, { compact: false })}</span> },
    { key: "status", label: "Status", render: (o) => <StatusPill value={o.status} map={ORDER_TONE} /> },
  ];
  const productColumns = [
    { key: "name", label: "Product", render: (p) => <div className="cell-main">{p.image ? <img className="avatar avatar-img" src={p.image} alt="" style={{ borderRadius: 8 }} /> : <div className="avatar" style={{ borderRadius: 8, background: "var(--surface-2)", color: "var(--text-faint)" }}><Package size={16} /></div>}<div><b>{p.name}</b><small>{p.id} · {p.shop}</small></div></div> },
    { key: "category", label: "Category" },
    { key: "price", label: "Price", align: "right", render: (p) => money(p.price, { compact: false }) },
    { key: "stock", label: "Stock", align: "right" },
    { key: "sold", label: "Sold", align: "right" },
    { key: "status", label: "Status", render: (p) => <StatusPill value={p.status} map={PRODUCT_TONE} /> },
  ];
  const shopColumns = [
    { key: "name", label: "Shop", render: (s) => <div className="cell-main"><Avatar name={s.name} tone={ACCENT} size={32} /><div><b>{s.name}</b><small>{s.owner} · {s.memberId}</small></div></div> },
    { key: "district", label: "Location", render: (s) => <>{s.thana}<span className="cell-sub">{s.district}</span></> },
    { key: "category", label: "Category" },
    { key: "rating", label: "Rating", render: (s) => <span><Star size={11} style={{ color: "var(--tone-amber)" }} /> {s.rating}</span> },
    { key: "sales", label: "Sales", align: "right", render: (s) => money(s.sales + sum(orders.filter((o) => o.shopId === s.id && o.status === "Completed"), (o) => o.subtotal), { compact: false }) },
    { key: "status", label: "Status", render: (s) => <StatusPill value={s.status} map={SHOP_TONE} /> },
  ];

  return (
    <ModuleLayout moduleKey="marketplace" kpis={kpis} actions={<><button className="btn btn-ghost" onClick={() => setSettingsForm(true)}><Settings2 size={15} /> Settings</button><button className="btn btn-ghost" onClick={() => setShopForm(true)}><Store size={15} /> Open a shop</button><button className="btn btn-primary" onClick={() => { setProductImage(""); setProductForm({}); }}><Plus size={15} /> List product</button></>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["storefront", `Storefront (${live.length})`], ["orders", `Orders (${orders.length})`], ["shops", `Sellers (${shops.length})`], ["moderation", `Moderation (${products.filter((p) => p.status === "Pending" || p.status === "Held").length + shops.filter((s) => s.status === "Pending").length})`], ["payouts", "Payouts & fund"]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
        {cart.length > 0 && <button className="active" style={{ marginLeft: 8 }} onClick={() => setCheckout(true)}><ShoppingCart size={14} /> Cart ({cart.length}) · {money(cartTotal, { compact: false })}</button>}
      </nav>

      {view === "storefront" && <>
        <div className="toolbar" style={{ padding: "0 0 14px", border: "none" }}>
          <div className="toolbar-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, shops, districts…" />{q && <button className="toolbar-clear" onClick={() => setQ("")}><X size={15} /></button>}</div>
          <div className="chip-grid">{["All", ...CATEGORIES].map((c) => <button key={c} className={`chip ${cat === c ? "active" : ""}`} style={{ "--tc": ACCENT }} onClick={() => setCat(c)}>{c}</button>)}</div>
        </div>
        <div className="tiles">{visible.map((p) => <div key={p.id} className="tile" style={{ "--tc": ACCENT }}>{p.image ? <img src={p.image} alt="" style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 10, marginBottom: 10 }} /> : <div className="tile-ic"><Package size={20} /></div>}<h4>{p.name}</h4><p>{p.shop} · {p.district} · <Star size={11} style={{ color: "var(--tone-amber)" }} /> {p.rating}</p><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}><b style={{ fontSize: 16 }}>{money(p.price, { compact: false })}</b><div style={{ display: "flex", gap: 6 }}><button className="btn btn-ghost" style={{ padding: "5px 9px" }} onClick={() => setOpenProduct(p.id)}>Details</button><button className="btn btn-primary" style={{ padding: "5px 9px" }} onClick={() => addToCart(p)}><ShoppingCart size={13} /> Add</button></div></div></div>)}{visible.length === 0 && <p className="muted">No products match.</p>}</div>
      </>}

      {view === "orders" && <section className="panel"><div className="panel-head"><h3><Truck size={17} /> Orders & Delivery</h3></div><DataTable columns={orderColumns} rows={orders} searchKeys={["id", "buyer", "shop", (o) => o.items.map((i) => i.name).join(" ")]} filters={[{ key: "status", label: "Status", options: Object.keys(ORDER_TONE) }, { key: "method", label: "Payment", options: PAY_METHODS }, { key: "shop", label: "Shop" }]} onRowClick={(o) => setOpenOrder(o.id)} defaultSort={{ key: "at", dir: "desc" }} /></section>}

      {view === "shops" && <section className="panel"><div className="panel-head"><h3><Store size={17} /> Seller Storefronts</h3></div><DataTable columns={shopColumns} rows={shops} searchKeys={["name", "owner", "memberId", "district"]} filters={[{ key: "status", label: "Status", options: Object.keys(SHOP_TONE) }, { key: "category", label: "Category", options: CATEGORIES }, { key: "district", label: "District" }]} onRowClick={(s) => setOpenShop(s.id)} /></section>}

      {view === "moderation" && <div className="two-col">
        <Panel title="Seller applications" icon={Store} action={<span className="pill tone-amber">{shops.filter((s) => s.status === "Pending").length}</span>}><div className="mini-list">{shops.filter((s) => s.status === "Pending").map((s) => { const m = members.find((x) => x.id === s.memberId); const ok = m && m.status === "Active" && m.feePaid; return <div key={s.id} className="mini-item" style={{ alignItems: "flex-start" }}><Avatar name={s.name} tone={ACCENT} size={30} /><div className="grow"><b>{s.name}</b><small>{s.owner} · {s.memberId} · {s.category}</small><p style={{ fontSize: 12, marginTop: 4, color: ok ? "var(--tone-green)" : "var(--tone-rose)" }}>{ok ? "Membership active, fees current, no disciplinary block" : "Membership check failed (inactive or fee due)"}</p></div><button className="btn btn-primary" disabled={!ok} onClick={() => { updateShop(s.id, { status: "Active", log: [...(s.log || []), logEntry("Seller approved")] }); toast("Seller approved"); }}><CheckCircle2 size={13} /></button><button className="btn btn-ghost danger" onClick={() => { updateShop(s.id, { status: "Suspended" }); toast("Rejected", "rose"); }}><Ban size={13} /></button></div>; })}{shops.filter((s) => s.status === "Pending").length === 0 && <p className="muted">No pending sellers.</p>}</div></Panel>
        <Panel title="Listing moderation" icon={ShieldCheck} action={<span className="pill tone-amber">{products.filter((p) => p.status === "Pending" || p.status === "Held").length}</span>}><div className="mini-list">{products.filter((p) => p.status === "Pending" || p.status === "Held").map((p) => <div key={p.id} className="mini-item"><Package size={15} style={{ color: p.status === "Held" ? "var(--tone-rose)" : "var(--tone-amber)" }} /><div className="grow"><b>{p.name}</b><small>{p.shop} · {money(p.price, { compact: false })}{prohibited(p.name) ? " · matches prohibited keyword" : ""}</small></div><button className="btn btn-primary" onClick={() => { updateProduct(p.id, { status: "Live" }); toast("Listing published"); }}><CheckCircle2 size={13} /></button><button className="btn btn-ghost danger" onClick={() => { removeProduct(p.id); toast("Listing removed", "rose"); }}><Trash2 size={13} /></button></div>)}{products.filter((p) => p.status === "Pending" || p.status === "Held").length === 0 && <p className="muted">Queue is clear.</p>}</div></Panel>
      </div>}

      {view === "payouts" && <>
        <div className="stat-row" style={{ marginBottom: 20 }}>
          <div className="stat"><label>GMV</label><b>{money(gmv)}</b><small>all orders</small></div>
          <div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Party fund ({settings.fundPct}%)</label><b>{money(sum(orders.filter((o) => o.status === "Completed"), (o) => o.fundShare))}</b><small>from completed orders</small></div>
          <div className="stat" style={{ "--tc": "var(--tone-blue)" }}><label>Commission ({settings.commissionPct}%)</label><b>{money(sum(orders.filter((o) => o.status === "Completed"), (o) => o.commission))}</b></div>
          <div className="stat" style={{ "--tc": "var(--tone-amber)" }}><label>Awaiting payout</label><b>{money(sum(orders.filter((o) => o.status === "Completed" && !o.settled), (o) => o.subtotal - o.commission - o.fundShare))}</b><small>{orders.filter((o) => o.status === "Completed" && !o.settled).length} orders</small></div>
        </div>
        <div className="two-col">
          <Panel title="Weekly settlement" icon={Wallet} action={<button className="btn btn-primary" style={{ padding: "5px 10px" }} onClick={settle} disabled={!orders.some((o) => o.status === "Completed" && !o.settled)}><HandCoins size={13} /> Run settlement</button>}><BarList data={Object.entries(groupBy(orders.filter((o) => o.status === "Completed" && !o.settled), (o) => o.shop)).map(([label, os]) => ({ label, value: sum(os, (o) => o.subtotal - o.commission - o.fundShare) }))} format={(v) => money(v, { compact: false })} /><p className="muted" style={{ marginTop: 10 }}>Payout = order value − commission − party-fund share − gateway fee. Statements are sent to sellers by email and app.</p></Panel>
          <Panel title="Where the money goes" icon={HandCoins}><Donut data={[{ label: "To sellers", value: sum(orders.filter((o) => o.status === "Completed"), (o) => o.subtotal - o.commission - o.fundShare), color: ACCENT }, { label: "Party fund", value: sum(orders.filter((o) => o.status === "Completed"), (o) => o.fundShare), color: "var(--tone-green)" }, { label: "Platform commission", value: sum(orders.filter((o) => o.status === "Completed"), (o) => o.commission), color: "var(--tone-blue)" }]} format={(v) => money(v)} centerLabel="completed" /></Panel>
        </div>
      </>}

      {product && (
        <Drawer title={product.name} subtitle={`${product.id} · ${product.shop} · ${product.district}`} badge={<StatusPill value={product.status} map={PRODUCT_TONE} />} onClose={() => setOpenProduct(null)}
          footer={<><button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Remove listing", tone: "danger", withReason: true, onConfirm: () => { removeProduct(product.id); setOpenProduct(null); toast("Listing removed", "rose"); } })}><Trash2 size={15} /> Remove</button><span className="drawer-foot-spacer" />{product.status === "Live" && <button className="btn btn-primary" onClick={() => addToCart(product)}><ShoppingCart size={15} /> Add to cart</button>}</>}
        >
          {product.image && <img src={product.image} alt="" style={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 12, marginBottom: 14 }} />}
          <div className="stat-row"><div className="stat"><label>Price</label><b>{money(product.price, { compact: false })}</b></div><div className="stat"><label>Stock</label><b>{product.stock}</b></div><div className="stat"><label>Sold</label><b>{product.sold}</b></div><div className="stat"><label>Rating</label><b>{product.rating}</b></div></div>
          <Section title="Description" style={{ marginTop: 14 }}><p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{product.description}</p></Section>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Seller", product.seller], ["Category", product.category], ["Party-fund share on sale", `${settings.fundPct}% (${money(Math.round(product.price * settings.fundPct / 100), { compact: false })})`], ["Listed", fmtDate(product.createdAt)]]} /></div>
        </Drawer>
      )}
      {order && (
        <Drawer title={order.id} subtitle={`${fmtDateTime(order.at)} · ${order.buyer} · ${order.shop}`} badge={<StatusPill value={order.status} map={ORDER_TONE} />} onClose={() => setOpenOrder(null)}
          footer={<>
            {!["Completed", "Cancelled", "Disputed"].includes(order.status) && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Open dispute", text: "A case is created in Complaints and mediated by the marketplace desk.", tone: "danger", withReason: true, onConfirm: (r) => { updateOrder(order.id, (o) => ({ ...o, status: "Disputed", log: [...(o.log || []), logEntry(`Dispute opened: ${r}`)] })); addComplaint({ subject: `Marketplace dispute — ${order.id}`, category: "Complaint", area: order.address.split(",").slice(-2).join(",").trim(), district: order.address.split(",").pop().trim(), submittedBy: order.buyer, anonymous: false, priority: "Medium", status: "Submitted", assignee: "", desk: "Central grievance cell", at: new Date().toISOString(), sla: 7, outcome: "", detail: r, log: [logEntry("Dispute raised from marketplace order")] }); toast("Dispute opened — case created in Complaints", "amber"); } })}><AlertTriangle size={15} /> Dispute</button>}
            <span className="drawer-foot-spacer" />
            {!["Completed", "Cancelled", "Disputed"].includes(order.status) && <button className="btn btn-primary" onClick={() => advance(order)}><ArrowRight size={15} /> {ORDER_STAGES[ORDER_STAGES.indexOf(order.status) + 1]}</button>}
            {order.status === "Disputed" && <button className="btn btn-primary" onClick={() => { updateOrder(order.id, (o) => ({ ...o, status: "Completed", log: [...(o.log || []), logEntry("Dispute resolved in seller's favour")] })); toast("Dispute resolved"); }}><CheckCircle2 size={15} /> Resolve</button>}
          </>}
        >
          <div className="timeline">{ORDER_STAGES.map((s, i) => { const cur = ORDER_STAGES.indexOf(order.status); return <div key={s} className={`tl-item ${cur >= 0 && i < cur ? "done" : i === cur ? "current" : order.status === "Disputed" && i === 0 ? "fail" : "next"}`}><span className="tl-dot">{i + 1}</span><div className="tl-body"><b>{s}</b></div></div>; })}</div>
          <Section title="Items"><div className="mini-list">{order.items.map((i, k) => <div key={k} className="mini-item"><Package size={15} style={{ color: ACCENT }} /><div className="grow"><b>{i.name}</b><small>×{i.qty} @ {money(i.price, { compact: false })}</small></div><b>{money(i.price * i.qty, { compact: false })}</b></div>)}</div></Section>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Subtotal", money(order.subtotal, { compact: false })], ["Delivery", money(order.delivery, { compact: false })], ["Total charged", money(order.total, { compact: false })], ["Party fund share", money(order.fundShare, { compact: false })], ["Payment", order.method], ["Courier", order.courier || "—"], ["Tracking", order.tracking || "—"], ["Address", order.address], ["Seller payout", order.settled ? "Settled" : "Pending"]]} /></div>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={order.log || []} /></Section>
        </Drawer>
      )}
      {shop && (
        <Drawer title={shop.name} subtitle={`${shop.id} · ${shop.owner} (${shop.memberId}) · ${shop.thana}, ${shop.district}`} avatar={<Avatar name={shop.name} tone={ACCENT} />} badge={<StatusPill value={shop.status} map={SHOP_TONE} />} onClose={() => setOpenShop(null)}
          footer={<><span className="drawer-foot-spacer" />{shop.status === "Active" ? <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Suspend seller", tone: "danger", withReason: true, onConfirm: (r) => { updateShop(shop.id, (s) => ({ ...s, status: "Suspended", log: [...(s.log || []), logEntry(`Suspended: ${r}`)] })); products.filter((p) => p.shopId === shop.id).forEach((p) => updateProduct(p.id, { status: "Held" })); toast("Seller suspended; listings held", "rose"); } })}><Ban size={15} /> Suspend</button> : <button className="btn btn-primary" onClick={() => { updateShop(shop.id, { status: "Active" }); toast("Seller active"); }}><CheckCircle2 size={15} /> Activate</button>}</>}
        >
          <div className="stat-row"><div className="stat"><label>Products</label><b>{products.filter((p) => p.shopId === shop.id).length}</b></div><div className="stat"><label>Orders</label><b>{orders.filter((o) => o.shopId === shop.id).length}</b></div><div className="stat" style={{ "--tc": "var(--tone-green)" }}><label>Fund contributed</label><b>{money(shop.fundContributed + sum(orders.filter((o) => o.shopId === shop.id && o.status === "Completed"), (o) => o.fundShare), { compact: false })}</b></div><div className="stat"><label>Rating</label><b>{shop.rating}</b></div></div>
          <div style={{ marginTop: 14 }}><DetailGrid rows={[["Category", shop.category], ["Payout", shop.payout], ["Phone", shop.phone], ["Since", fmtDate(shop.createdAt)]]} /></div>
          <Section title="Listings" style={{ marginTop: 14 }}><div className="mini-list">{products.filter((p) => p.shopId === shop.id).map((p) => <div key={p.id} className="mini-item"><Package size={15} style={{ color: ACCENT }} /><div className="grow"><b>{p.name}</b><small>{money(p.price, { compact: false })} · stock {p.stock}</small></div><StatusPill value={p.status} map={PRODUCT_TONE} /></div>)}</div></Section>
        </Drawer>
      )}
      {checkout && <FormDrawer title="Checkout" subtitle={`${cart.length} item(s) · ${money(cartTotal, { compact: false })} + delivery`} fields={checkoutFields} onClose={() => setCheckout(false)} submitLabel="Place order" onSubmit={placeOrder}
        extra={<div><div className="mini-list">{cart.map((c) => <div key={c.id} className="mini-item"><Package size={15} style={{ color: ACCENT }} /><div className="grow"><b>{c.name}</b><small>{c.shop}</small></div><input type="number" min={1} max={c.stock} value={c.qty} onChange={(e) => setCart((x) => x.map((y) => (y.id === c.id ? { ...y, qty: Math.max(1, Math.min(c.stock, Number(e.target.value))) } : y)))} style={{ width: 56, height: 32, borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", padding: "0 8px" }} /><b>{money(c.price * c.qty, { compact: false })}</b><button className="btn btn-ghost danger" onClick={() => setCart((x) => x.filter((y) => y.id !== c.id))}><X size={13} /></button></div>)}</div><div className="note-box green" style={{ marginTop: 12, fontWeight: 500 }}><HandCoins size={15} /> {settings.fundPct}% of this order ({money(Math.round(cartTotal * settings.fundPct / 100), { compact: false })}) goes to the party fund. Shown on your invoice.</div></div>} />}
      {shopForm && <FormDrawer title="Open a member storefront" fields={shopFields} onClose={() => setShopForm(false)} submitLabel="Apply" onSubmit={(v) => { const m = members.find((x) => v.member.endsWith(`(${x.id})`)); const auto = settings.autoApproveSellers && m?.feePaid; addShop({ name: v.name, owner: m?.name || v.member, memberId: m?.id || "", district: m?.district || "", thana: m?.thana || "", category: v.category, phone: m?.phone || "", payout: v.payout, status: auto ? "Active" : "Pending", rating: "5.0", sales: 0, fundContributed: 0, log: [logEntry(auto ? "Seller auto-approved" : "Seller application submitted")] }); setShopForm(false); toast(auto ? "Shop is live" : "Application submitted for approval"); }} />}
      {productForm && <FormDrawer title="List a product" fields={productFields} initial={productForm} onClose={() => setProductForm(null)} submitLabel="Submit listing"
        extra={<FileUpload label="Product photo" value={productImage} onChange={setProductImage} hint="Up to 8 MB, resized on device" />}
        onSubmit={(v) => { const s = shops.find((x) => x.name === v.shop); addProduct({ ...v, price: Number(v.price), stock: Number(v.stock), shopId: s?.id || "", seller: s?.owner || "", district: s?.district || "", status: "Pending", sold: 0, rating: "5.0", image: productImage }); setProductForm(null); setProductImage(""); toast("Listing submitted for moderation", "amber"); }} />}
      {settingsForm && <FormDrawer title="Marketplace settings" fields={settingsFields} initial={{ ...settings, prohibitedText: settings.prohibited.join(", ") }} onClose={() => setSettingsForm(false)} onSubmit={(v) => { updateSettings(settings.id, { commissionPct: Number(v.commissionPct), fundPct: Number(v.fundPct), prohibited: v.prohibitedText.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean), autoApproveSellers: !!v.autoApproveSellers }); setSettingsForm(false); toast("Settings saved"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
