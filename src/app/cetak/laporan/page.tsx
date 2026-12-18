import Image from "next/image";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parsePeriod } from "@/lib/reports";
import { fmtDate, fmtDateTime } from "@/lib/time";
import { BalanceSheetView, CashFlowView, DailyView, ProfitLoss, ReceivablesView } from "@/components/report-views";
import { PrintBar } from "./print-bar";

const TITLES: Record<string, string> = {
  "laba-rugi": "Laporan Laba Rugi",
  "arus-kas": "Laporan Arus Kas",
  neraca: "Neraca",
  piutang: "Daftar Piutang Pelanggan",
  harian: "Penjualan Harian",
};

type SP = { tab?: string; dari?: string; sampai?: string };

// Judul halaman = nama file bawaan saat disimpan sebagai PDF.
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { fromStr, toStr } = parsePeriod(sp.dari, sp.sampai);
  const outlet = await prisma.outletSetting.findUnique({ where: { id: 1 }, select: { name: true } });
  const name = sp.tab && sp.tab in TITLES ? TITLES[sp.tab] : "Laporan Keuangan";
  return { title: { absolute: `${name} ${outlet?.name ?? "FreshPol"} ${fromStr} sd ${toStr}` } };
}

// Versi cetak laporan (A4). Tombol "Simpan PDF" membuka dialog cetak browser; pilih "Simpan sebagai PDF".
export default async function PrintReport({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser(["OWNER"]);
  const sp = await searchParams;
  const { period } = parsePeriod(sp.dari, sp.sampai);
  const tabs = sp.tab && sp.tab in TITLES ? [sp.tab] : Object.keys(TITLES);
  const outlet = await prisma.outletSetting.findUnique({ where: { id: 1 } });
  const periodLabel = `${fmtDate(period.from)} – ${fmtDate(new Date(period.to.getTime() - 1))}`;
  const endLabel = fmtDate(new Date(period.to.getTime() - 1));

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <style>{`@page { size: A4; margin: 14mm 12mm; } @media print { body { background: #fff !important; } .card { box-shadow: none !important; border-color: #cbd5e1 !important; break-inside: avoid; } a { color: inherit !important; text-decoration: none !important; } }`}</style>
      <PrintBar />
      <div className="mx-auto max-w-[210mm] bg-white p-8 shadow print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-6 flex items-center gap-4 border-b-2 border-brand-500 pb-4">
          <Image src="/logo.png" alt="" width={64} height={64} className="rounded-full" />
          <div className="flex-1">
            <p className="text-xl font-extrabold text-brand-700">{outlet?.name ?? "FreshPol"}</p>
            <p className="text-sm text-slate-600">{[outlet?.address, outlet?.phone].filter(Boolean).join(" · ") || "Laundry Andalan Kamu"}</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>Dicetak {fmtDateTime(new Date())}</p>
            <p>oleh {user.name}</p>
          </div>
        </header>
        <div className="space-y-8">
          {tabs.map((t, i) => (
            <section key={t} className={i > 0 ? "break-before-page" : ""}>
              <h1 className="text-lg font-bold text-navy">{TITLES[t]}</h1>
              <p className="mb-3 text-sm text-slate-500">
                {t === "neraca" ? `Per ${endLabel}` : t === "piutang" ? `Per ${fmtDate(new Date())}` : `Periode ${periodLabel}`}
              </p>
              {t === "laba-rugi" && <ProfitLoss period={period} label={periodLabel} />}
              {t === "arus-kas" && <CashFlowView period={period} />}
              {t === "neraca" && <BalanceSheetView asOf={period.to} label={endLabel} />}
              {t === "piutang" && <ReceivablesView />}
              {t === "harian" && <DailyView period={period} />}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
