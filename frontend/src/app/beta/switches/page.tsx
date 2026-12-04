"use client";
import Link from "next/link";
import { byId, COMMUNITY_FIXTURE } from "../_lib/fixtures";
import { REASONS, STATUS_LABEL, useSwitches, type SwitchStatus } from "../_lib/switches";

const NEXT: Partial<Record<SwitchStatus, { label: string; to: SwitchStatus }[]>> = {
  considered: [{ label: "I bought it", to: "self-reported" }],
  "self-reported": [{ label: "I returned it", to: "returned" }],
  confirmed: [{ label: "I returned it", to: "returned" }],
};

export default function SwitchesPage() {
  const { items, update, remove, add } = useSwitches();
  const max = Math.max(...COMMUNITY_FIXTURE.byReason.map(r => r.n));

  return (
    <div className="space-y-10">
      <section>
        <h1 className="font-manrope text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1B2D]">My switches</h1>
        <p className="mt-1 text-[#4A5260]">Saved only in this browser. No account, nothing sent.</p>

        {items.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[#E7E2D6] bg-white p-5 text-sm text-[#4A5260] space-y-3">
            <p>Nothing saved yet. Compare a product and choose Save, I bought it, Ask the maker, or Keep what I own.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/beta/compare/harbor-bath-towel" className="rounded-lg bg-[#0E7490] px-4 py-2.5 font-semibold text-white">Try the towel example</Link>
              <button
                onClick={() => {
                  add({ fromId: "restwell-microfiber-queen", toId: "harvest-percale-queen", status: "returned", reason: "Lasts longer" });
                  add({ fromId: "harbor-bath-towel", toId: "prairie-cotton-towel", status: "confirmed", reason: "Family health" });
                }}
                className="rounded-lg border border-[#0E7490] px-4 py-2.5 font-semibold text-[#0E7490]">Load demo switches</button>
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {items.map(r => {
              const from = byId(r.fromId);
              const to = r.toId ? byId(r.toId) : null;
              return (
                <li key={r.id} className="rounded-xl border border-[#E7E2D6] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6270]">{STATUS_LABEL[r.status]}</p>
                      <p className="mt-0.5 font-semibold text-[#0F1B2D]">
                        {to ? <>{from?.brand} → {to.brand} {to.name}</> : <>{from?.brand} {from?.name}</>}
                      </p>
                      <p className="text-sm text-[#5B6270]">{new Date(r.at).toLocaleDateString()}{r.reason ? ` · ${r.reason}` : ""}</p>
                      {r.status === "confirmed" && <p className="mt-1 text-xs text-[#5B6270]">Demo of a confirmed order. In the live beta this would come from a receipt you choose to forward, never from tracking.</p>}
                      {r.status === "returned" && <p className="mt-1 text-xs text-[#5B6270]">Returns are counted too, so the totals stay honest.</p>}
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                      {(NEXT[r.status] ?? []).map(n => (
                        <button key={n.to} onClick={() => update(r.id, { status: n.to })} className="rounded-lg border border-[#0E7490] px-3 py-1.5 font-medium text-[#0E7490]">{n.label}</button>
                      ))}
                      <button onClick={() => remove(r.id)} className="rounded-lg px-3 py-1.5 text-[#5B6270] hover:text-[#1F2328]">Remove</button>
                    </div>
                  </div>
                  {r.status === "self-reported" && !r.reason && (
                    <div className="mt-3 flex flex-wrap gap-2 text-sm">
                      {REASONS.map(x => <button key={x} onClick={() => update(r.id, { reason: x })} className="rounded-full border border-[#CFC8B8] px-3 py-1">{x}</button>)}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-[#E7E2D6] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#0F1B2D]">Everyone&apos;s switches, counted together</h2>
          <span className="rounded-full bg-[#FFF1CC] px-2 py-0.5 text-[11px] font-semibold text-[#7A5200]">Illustrative numbers, not real</span>
        </div>
        <p className="mt-1 text-sm text-[#5B6270]">People switch for different reasons. Every reason counts toward the same goal.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 text-center">
          <div><p className="text-2xl font-bold text-[#0F1B2D]">{COMMUNITY_FIXTURE.confirmedOrders}</p><p className="text-xs text-[#5B6270]">confirmed orders</p></div>
          <div><p className="text-2xl font-bold text-[#0F1B2D]">{COMMUNITY_FIXTURE.selfReported}</p><p className="text-xs text-[#5B6270]">self-reported, not confirmed</p></div>
          <div><p className="text-2xl font-bold text-[#0F1B2D]">{COMMUNITY_FIXTURE.returned}</p><p className="text-xs text-[#5B6270]">returned</p></div>
        </div>
        <p className="mt-2 text-center text-xs text-[#5B6270]">Confirmed and self-reported are shown apart and never added into one number.</p>
        <div className="mt-5 space-y-2">
          {COMMUNITY_FIXTURE.byReason.map(r => (
            <div key={r.reason} className="grid grid-cols-[10rem_1fr_3rem] items-center gap-3 text-sm">
              <span className="text-[#33414F]">{r.reason}</span>
              <div className="h-2.5 rounded-full bg-[#EFEBE1]"><div className="h-2.5 rounded-full bg-[#0E7490]" style={{ width: `${(r.n / max) * 100}%` }} /></div>
              <span className="text-right tabular-nums text-[#5B6270]">{r.n}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#5B6270]">One person can pick a reason or none. Reasons are never linked to who you are.</p>
      </section>
    </div>
  );
}
