import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { FileDown } from "lucide-react";
import { parsePeriod } from "@/lib/reports";
import { fmtDate } from "@/lib/time";
import { BalanceSheetView, CashFlowView, DailyView, ProfitLoss, ReceivablesView } from "@/components/report-views";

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
        <h1 className="page-title">Laporan</h1>
        <div className="flex flex-wrap gap-2">
          <a href={`/cetak/laporan?tab=${tab}&dari=${fromStr}&sampai=${toStr}`} target="_blank" className="btn"><FileDown size={16} /> PDF laporan ini</a>
          <a href={`/cetak/laporan?tab=semua&dari=${fromStr}&sampai=${toStr}`} target="_blank" className="btn-secondary"><FileDown size={16} /> PDF semua laporan</a>
          <a href={`/laporan/jurnal.csv?dari=${fromStr}&sampai=${toStr}`} className="btn-secondary">Jurnal (Excel)</a>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={q(t.key)} className={t.key === tab ? "chip-active" : "chip"}>{t.label}</Link>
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
