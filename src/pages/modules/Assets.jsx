import { useState } from "react";
import { Plus, Boxes, Car, Package, Wrench, ArrowRightLeft, Trash2, CheckCircle2, Pencil } from "lucide-react";
import { Panel } from "../../components/ui.jsx";
import { ModuleLayout, StatusPill, DetailGrid, Section, ActivityLog, logEntry, ConfirmDialog } from "../../components/kit/Bits.jsx";
import DataTable from "../../components/kit/DataTable.jsx";
import Drawer from "../../components/kit/Drawer.jsx";
import FormDrawer from "../../components/kit/EntityForm.jsx";
import { BarList } from "../../components/kit/Charts.jsx";
import { useCollection } from "../../context/DataContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { seedAssets, ASSET_CATEGORIES, ASSET_STATUS, ASSET_TONE } from "../../data/seed/operations.js";
import { STAFF } from "../../data/seed/common.js";
import { DISTRICTS } from "../../data/geo.js";
import { money, fmtDate, todayIso, sum } from "../../lib/format.js";

export default function Assets() {
  const toast = useToast();
  const { items: assets, add, update } = useCollection("assets", seedAssets, { prefix: "AST" });
  const [view, setView] = useState("register");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [transferFor, setTransferFor] = useState(null);
  const [ticketFor, setTicketFor] = useState(null);
  const [stockFor, setStockFor] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const live = assets.filter((a) => a.status !== "Disposed");
  const kpis = [
    { label: "Offices", value: live.filter((a) => a.category === "Office").length, sub: "leased premises" },
    { label: "Vehicles", value: live.filter((a) => a.category === "Vehicle").length, sub: `${live.filter((a) => a.category === "Vehicle" && a.status === "Under repair").length} in workshop` },
    { label: "Asset Value", value: money(sum(live, (a) => a.cost)), sub: `${live.length} items` },
    { label: "Under Repair", value: live.filter((a) => a.status === "Under repair").length, sub: `${sum(live.flatMap((a) => a.tickets.filter((t) => t.status === "Open")), (t) => t.cost) ? money(sum(live.flatMap((a) => a.tickets.filter((t) => t.status === "Open")), (t) => t.cost)) : "৳ 0"} estimated`, tone: "amber" },
  ];
  const current = open ? assets.find((a) => a.id === open) : null;
  const log = (id, text) => update(id, (a) => ({ ...a, log: [...(a.log || []), logEntry(text)] }));

  const fields = [
    { key: "name", label: "Asset name", type: "text", required: true, span: 2 },
    { key: "category", label: "Category", type: "select", options: ASSET_CATEGORIES, required: true },
    { key: "district", label: "District", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true },
    { key: "cost", label: "Cost", type: "money", min: 0, required: true },
    { key: "qty", label: "Quantity", type: "number", min: 1, default: 1 },
    { key: "purchaseDate", label: "Purchase date", type: "date", default: todayIso() },
    { key: "condition", label: "Condition", type: "select", options: ["Good", "Fair", "Poor"], default: "Good" },
    { key: "assignedTo", label: "Assigned to", type: "select", options: STAFF, allowCustom: true },
  ];
  const transferFields = [{ key: "district", label: "New location (district)", type: "select", options: Object.values(DISTRICTS).flat().sort(), required: true }, { key: "assignedTo", label: "Assign to", type: "select", options: STAFF, allowCustom: true }];
  const ticketFields = [{ key: "issue", label: "Issue", type: "text", required: true, span: 2 }, { key: "cost", label: "Estimated cost", type: "money", min: 0, default: 0 }];
  const stockFields = [{ key: "kind", label: "Movement", type: "select", options: ["Issue to campaign", "Receive stock"], required: true, default: "Issue to campaign" }, { key: "qty", label: "Quantity", type: "number", min: 1, required: true }, { key: "note", label: "Reference (campaign / supplier)", type: "text", required: true }];

  const columns = [
    { key: "name", label: "Asset", render: (a) => <><b>{a.name}</b><span className="cell-sub">{a.id} · {a.category}</span></> },
    { key: "location", label: "Location", render: (a) => <>{a.location}{a.assignedTo && <span className="cell-sub">{a.assignedTo}</span>}</> },
    { key: "qty", label: "Qty", align: "right" },
    { key: "cost", label: "Value", align: "right", render: (a) => <span className="num">{money(a.cost, { compact: false })}</span> },
    { key: "condition", label: "Condition" },
    { key: "purchaseDate", label: "Acquired", render: (a) => fmtDate(a.purchaseDate) },
    { key: "status", label: "Status", render: (a) => <StatusPill value={a.status} map={ASSET_TONE} /> },
  ];
  const tableFor = (rows) => <DataTable columns={columns} rows={rows} searchKeys={["name", "id", "location", "assignedTo"]} filters={[{ key: "category", label: "Category", options: ASSET_CATEGORIES }, { key: "status", label: "Status", options: ASSET_STATUS }, { key: "district", label: "District" }]} onRowClick={(a) => setOpen(a.id)} />;

  return (
    <ModuleLayout moduleKey="assets" kpis={kpis} actions={<button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Register asset</button>}>
      <nav className="seg-tabs" style={{ marginBottom: 18, display: "inline-flex" }}>
        {[["register", `Register (${assets.length})`], ["vehicles", `Vehicles (${assets.filter((a) => a.category === "Vehicle").length})`], ["inventory", "Campaign inventory"], ["maintenance", `Maintenance (${assets.filter((a) => a.tickets.some((t) => t.status === "Open")).length})`]].map(([k, l]) => <button key={k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{l}</button>)}
      </nav>
      {view === "register" && <section className="panel"><div className="panel-head"><h3><Boxes size={17} /> Asset Register</h3></div>{tableFor(assets)}</section>}
      {view === "vehicles" && <section className="panel"><div className="panel-head"><h3><Car size={17} /> Fleet</h3></div>{tableFor(assets.filter((a) => a.category === "Vehicle"))}</section>}
      {view === "inventory" && <div className="two-col"><Panel title="Stock levels" icon={Package}><BarList data={assets.filter((a) => a.category === "Campaign inventory" && a.status !== "Disposed").map((a) => ({ label: `${a.name} · ${a.location}`, value: a.qty }))} /></Panel><Panel title="Stock movements" icon={ArrowRightLeft}><div className="mini-list">{assets.filter((a) => a.category === "Campaign inventory").map((a) => <div key={a.id} className="mini-item"><Package size={15} style={{ color: "var(--primary)" }} /><div className="grow"><b>{a.name}</b><small>{a.qty.toLocaleString()} in stock · {a.location}</small></div><button className="btn btn-ghost" onClick={() => setStockFor(a)}><ArrowRightLeft size={13} /> Move</button></div>)}</div></Panel></div>}
      {view === "maintenance" && <Panel title="Open maintenance tickets" icon={Wrench}><div className="mini-list">{assets.flatMap((a) => a.tickets.filter((t) => t.status === "Open").map((t) => ({ ...t, asset: a }))).map((t) => <div key={t.id} className="mini-item"><Wrench size={15} style={{ color: "var(--tone-amber)" }} /><div className="grow"><b>{t.asset.name} — {t.issue}</b><small>{t.asset.id} · opened {fmtDate(t.at)} · est. {money(t.cost, { compact: false })}</small></div><button className="btn btn-primary" onClick={() => { update(t.asset.id, (a) => ({ ...a, status: "In use", tickets: a.tickets.map((x) => (x.id === t.id ? { ...x, status: "Closed" } : x)), log: [...(a.log || []), logEntry(`Repair completed: ${t.issue}`)] })); toast("Ticket closed — asset back in use"); }}><CheckCircle2 size={13} /> Close</button></div>)}{assets.every((a) => !a.tickets.some((t) => t.status === "Open")) && <p className="muted">No open tickets.</p>}</div></Panel>}

      {current && (
        <Drawer title={current.name} subtitle={`${current.id} · ${current.category} · ${current.location}`} badge={<StatusPill value={current.status} map={ASSET_TONE} />} onClose={() => setOpen(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setForm(current)}><Pencil size={15} /> Edit</button>
            {current.status !== "Disposed" && <button className="btn btn-ghost danger" onClick={() => setConfirm({ title: "Dispose asset", text: "Requires approval of the Finance Secretary. The asset stays in the register as disposed.", tone: "danger", withReason: true, onConfirm: (r) => { update(current.id, (a) => ({ ...a, status: "Disposed", assignedTo: "", log: [...(a.log || []), logEntry(`Disposed: ${r}`)] })); toast("Asset disposed", "rose"); } })}><Trash2 size={15} /> Dispose</button>}
            <span className="drawer-foot-spacer" />
            {current.status !== "Disposed" && <><button className="btn btn-ghost" onClick={() => setTicketFor(current)}><Wrench size={15} /> Report issue</button><button className="btn btn-primary" onClick={() => setTransferFor(current)}><ArrowRightLeft size={15} /> Transfer / assign</button></>}
          </>}
        >
          <DetailGrid rows={[["Assigned to", current.assignedTo], ["District", current.district], ["Quantity", current.qty], ["Value", money(current.cost, { compact: false })], ["Condition", current.condition], ["Acquired", fmtDate(current.purchaseDate)]]} />
          <Section title="Maintenance history" style={{ marginTop: 14 }}>{current.tickets.length ? <div className="mini-list">{current.tickets.map((t) => <div key={t.id} className="mini-item"><Wrench size={14} style={{ color: t.status === "Open" ? "var(--tone-amber)" : "var(--tone-green)" }} /><div className="grow"><b>{t.issue}</b><small>{fmtDate(t.at)} · {money(t.cost, { compact: false })} · {t.status}</small></div></div>)}</div> : <p className="muted">No tickets.</p>}</Section>
          <Section title="Activity" style={{ marginTop: 14 }}><ActivityLog items={current.log || []} compose onCompose={(t) => log(current.id, t)} /></Section>
        </Drawer>
      )}
      {form && <FormDrawer title={form.id ? `Edit ${form.name}` : "Register asset"} fields={fields} initial={form} onClose={() => setForm(null)} onSubmit={(v) => { const n = { ...v, cost: Number(v.cost), qty: Number(v.qty), location: `${v.district} office` }; if (form.id) update(form.id, n); else add({ ...n, status: v.assignedTo ? "In use" : "In store", tickets: [], log: [logEntry("Asset registered")] }); setForm(null); toast("Asset saved"); }} />}
      {transferFor && <FormDrawer title={`Transfer ${transferFor.name}`} fields={transferFields} initial={transferFor} onClose={() => setTransferFor(null)} onSubmit={(v) => { update(transferFor.id, (a) => ({ ...a, district: v.district, location: `${v.district} office`, assignedTo: v.assignedTo || "", status: v.assignedTo ? "In use" : "In store", log: [...(a.log || []), logEntry(`Transferred to ${v.district}${v.assignedTo ? `, assigned to ${v.assignedTo}` : ""}`)] })); setTransferFor(null); toast("Transfer recorded"); }} />}
      {ticketFor && <FormDrawer title={`Maintenance — ${ticketFor.name}`} fields={ticketFields} onClose={() => setTicketFor(null)} onSubmit={(v) => { update(ticketFor.id, (a) => ({ ...a, status: "Under repair", tickets: [...a.tickets, { id: `MT-${Date.now().toString(36)}`, at: todayIso(), issue: v.issue, cost: Number(v.cost), status: "Open" }], log: [...(a.log || []), logEntry(`Maintenance ticket: ${v.issue}`)] })); setTicketFor(null); toast("Ticket opened"); }} />}
      {stockFor && <FormDrawer title={`Stock — ${stockFor.name}`} fields={stockFields} onClose={() => setStockFor(null)} onSubmit={(v) => { const q = Number(v.qty); update(stockFor.id, (a) => ({ ...a, qty: v.kind === "Receive stock" ? a.qty + q : Math.max(0, a.qty - q), log: [...(a.log || []), logEntry(`${v.kind}: ${q.toLocaleString()} (${v.note})`)] })); setStockFor(null); toast("Stock updated"); }} />}
      <ConfirmDialog open={!!confirm} {...(confirm || {})} onConfirm={(r) => { confirm.onConfirm(r); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </ModuleLayout>
  );
}
