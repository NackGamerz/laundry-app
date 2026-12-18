import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { rupiah, accLabel } from "@/lib/format";
import { balanceSheet, cashFlow, dailySales, parsePeriod, profitAndLoss, receivables } from "@/lib/reports";
import { fmtDate } from "@/lib/time";

const TABS = [
  { key: "laba-rugi", label: "Laba rugi" },
  { key: "arus-kas", label: "Arus kas" },
  { key: "neraca", label: "Neraca" },
  { key: "piutang", label: "Piutang" },
  { key: "harian", label: "Penjualan harian" },
];

type SP = { tab?: string; dari?: string; sampai?: string };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser(["OWNER"]);
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "laba-rugi";
  const { period, fromStr, toStr } = parsePeriod(sp.dari, sp.sampai);
  const q = (t: string) => `/laporan?tab=${t}&dari=${fromStr}&sampai=${toStr}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Laporan</h1>
        <a href={`/laporan/jurnal.csv?dari=${fromStr}&sampai=${toStr}`} className="btn-secondary">Unduh jurnal (CSV/Excel)</a>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={q(t.key)} className={`rounded-full px-3 py-1 text-sm ${t.key === tab ? "bg-blue-700 text-white" : "border border-slate-300 bg-white"}`}>{t.label}</Link>
        ))}
      </div>
      {tab !== "piutang" && (
        <form className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="tab" value={tab} />
          {tab !== "neraca" && (
            <div><label className="label">Dari</label><input type="date" name="dari" defaultValue={fromStr} className="input" /></div>
          )}
          <div><label className="label">{tab === "neraca" ? "Per tanggal" : "Sampai"}</label><input type="date" name="sampai" defaultValue={toStr} className="input" /></div>
          <button className="btn-secondary">Tampilkan</button>
        </form>
      )}
      {tab === "laba-rugi" && <ProfitLoss period={period} label={`${fmtDate(period.from)} – ${fmtDate(new Date(period.to.getTime() - 1))}`} />}
      {tab === "arus-kas" && <CashFlowView period={period} />}
      {tab === "neraca" && <BalanceSheetView asOf={period.to} label={fmtDate(new Date(period.to.getTime() - 1))} />}
      {tab === "piutang" && <ReceivablesView />}
      {tab === "harian" && <DailyView period={period} />}
    </div>
  );
}

function Row({ name, amount, bold, indent, negative }: { name: string; amount: number; bold?: boolean; indent?: boolean; negative?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${bold ? "border-t border-slate-200 font-semibold" : ""} ${indent ? "pl-4" : ""}`}>
      <span>{name}</span>
      <span className={negative || amount < 0 ? "text-red-600" : ""}>{negative ? `(${rupiah(amount)})` : rupiah(amount)}</span>
    </div>
  );
}

async function ProfitLoss({ period, label }: { period: { from: Date; to: Date }; label: string }) {
  const r = await profitAndLoss(period);
  return (
    <div className="card max-w-xl text-sm">
      <p className="mb-2 text-slate-500">{label}</p>
      <p className="font-semibold">Pendapatan</p>
      {r.revenue.map((x) => <Row key={x.name} name={x.name} amount={x.amount} indent />)}
      <Row name="Total pendapatan" amount={r.totalRevenue} bold />
      <p className="mt-3 font-semibold">Beban</p>
      {r.expenses.length === 0 && <p className="pl-4 text-slate-500">Belum ada beban tercatat.</p>}
      {r.expenses.map((x) => <Row key={x.name} name={accLabel(x.name)} amount={x.amount} indent />)}
      <Row name="Total beban" amount={r.totalExpense} bold />
      <div className={`mt-3 flex justify-between rounded-md p-2 text-base font-semibold ${r.net >= 0 ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
        <span>{r.net >= 0 ? "Laba bersih" : "Rugi bersih"}</span><span>{rupiah(Math.abs(r.net))}</span>
      </div>
      <p className="mt-2 text-xs text-slate-500">Pendapatan diakui saat order diterima, termasuk yang belum dibayar.</p>
    </div>
  );
}

async function CashFlowView({ period }: { period: { from: Date; to: Date } }) {
  const r = await cashFlow(period);
  return (
    <div className="card max-w-xl text-sm">
      <Row name="Saldo awal kas dan bank" amount={r.opening} />
      <p className="mt-3 font-semibold">Uang masuk</p>
      {r.inflow.map((x) => <Row key={x.name} name={x.name} amount={x.amount} indent />)}
      <Row name="Total masuk" amount={r.totalIn} bold />
      <p className="mt-3 font-semibold">Uang keluar</p>
      {r.outflow.map((x) => <Row key={x.name} name={accLabel(x.name)} amount={x.amount} indent negative />)}
      <Row name="Total keluar" amount={r.totalOut} bold negative />
      <div className="mt-3 flex justify-between rounded-md bg-blue-50 p-2 text-base font-semibold text-blue-900">
        <span>Saldo akhir kas dan bank</span><span>{rupiah(r.closing)}</span>
      </div>
    </div>
  );
}

async function BalanceSheetView({ asOf, label }: { asOf: Date; label: string }) {
  const r = await balanceSheet(asOf);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="card text-sm">
        <p className="mb-2 text-slate-500">Per {label}</p>
        <p className="font-semibold">Aset</p>
        {r.assets.map((x) => <Row key={x.code} name={x.name} amount={x.amount} indent />)}
        <Row name="Total aset" amount={r.totalAssets} bold />
      </div>
      <div className="card text-sm">
        <p className="mb-2 text-slate-500">&nbsp;</p>
        <p className="font-semibold">Kewajiban</p>
        {r.liabilities.length === 0 && <p className="pl-4 text-slate-500">Tidak ada.</p>}
        {r.liabilities.map((x) => <Row key={x.code} name={x.name} amount={x.amount} indent />)}
        <p className="mt-3 font-semibold">Modal</p>
        {r.equity.map((x) => <Row key={x.code} name={x.name} amount={x.amount} indent />)}
        <Row name="Laba (rugi) sampai tanggal ini" amount={r.earnings} indent />
        <Row name="Total kewajiban dan modal" amount={r.totalLiabEq} bold />
        {!r.balanced && <p className="mt-2 text-red-600">Neraca tidak seimbang. Hubungi admin.</p>}
        {r.assets.some((a) => (a.code === "1-100" || a.code === "1-110") && a.amount < 0) && (
          <p className="mt-2 text-amber-700">Saldo kas atau bank minus. Biasanya karena uang awal di laci/rekening belum dicatat sebagai setoran modal (menu Pengeluaran).</p>
        )}
      </div>
    </div>
  );
}

async function ReceivablesView() {
  const rows = await receivables();
  const total = rows.reduce((a, r) => a + r.outstanding, 0);
  return (
    <div className="card overflow-x-auto text-sm">
      <p className="mb-2 font-semibold">Total piutang: {rupiah(total)} dari {rows.length} order</p>
      <table className="w-full">
        <thead className="text-left text-slate-500"><tr><th className="py-1">Nota</th><th>Pelanggan</th><th>Status</th><th className="text-right">Umur</th><th className="text-right">Sisa</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-slate-100">
              <td className="py-1"><Link className="text-blue-700" href={`/order/${r.id}`}>{r.number}</Link></td>
              <td>{r.customer.name}</td>
              <td>{r.status === "SIAP_DIAMBIL" ? "Siap diambil" : r.status === "DIAMBIL" ? "Sudah diambil" : "Diproses"}</td>
              <td className={`text-right ${r.ageDays > 14 ? "text-red-600" : ""}`}>{r.ageDays} hari</td>
              <td className="text-right">{rupiah(r.outstanding)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function DailyView({ period }: { period: { from: Date; to: Date } }) {
  const rows = await dailySales(period);
  const sum = rows.reduce((a, r) => ({ orders: a.orders + r.orders, sales: a.sales + r.sales, received: a.received + r.received }), { orders: 0, sales: 0, received: 0 });
  return (
    <div className="card overflow-x-auto text-sm">
      <table className="w-full">
        <thead className="text-left text-slate-500"><tr><th className="py-1">Tanggal</th><th className="text-right">Order</th><th className="text-right">Penjualan</th><th className="text-right">Uang diterima</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.day} className="border-t border-slate-100">
              <td className="py-1">{fmtDate(new Date(`${r.day}T12:00:00+07:00`))}</td>
              <td className="text-right">{r.orders}</td>
              <td className="text-right">{rupiah(r.sales)}</td>
              <td className="text-right">{rupiah(r.received)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-slate-300 font-semibold">
            <td className="py-1">Total</td><td className="text-right">{sum.orders}</td><td className="text-right">{rupiah(sum.sales)}</td><td className="text-right">{rupiah(sum.received)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
