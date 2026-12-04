"use client";
import Link from "next/link";
import { useState } from "react";
import { byId } from "../../_lib/fixtures";
import { REASONS, useSwitches } from "../../_lib/switches";

type Panel = null | "retailer" | "ask" | "bought" | "saved" | "kept";

export default function Decide({ startId, winnerId }: { startId: string; winnerId: string | null }) {
  const start = byId(startId)!;
  const target = winnerId ? byId(winnerId) : null;
  const { add } = useSwitches();
  const [panel, setPanel] = useState<Panel>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const missing = start.parts.filter(x => x.evidence === "missing" || x.pct === null).map(x => x.part.toLowerCase());
  const noOrigin = Object.values(start.origin).every(o => o === null);
  const askText =
    `Hello ${start.brand},\n\nI own or am looking at your ${start.name} (${start.variant}${start.gtin ? `, ${start.gtin}` : ""}). ` +
    (missing.length ? `The label does not say what the ${Array.from(new Set(missing)).join(" and ")} is made of, or in what share. ` : "") +
    (noOrigin ? "It also does not say where the fiber was grown or where the product was made. " : "") +
    (!start.finishing ? "Could you also tell me whether any softener, wrinkle or stain finish is applied? " : "") +
    "\n\nThank you.";

  const btn = "rounded-lg px-4 py-2.5 text-sm font-semibold transition";
  const primary = `${btn} bg-[#0E7490] text-white hover:bg-[#0B5E75]`;
  const secondary = `${btn} border border-[#0E7490] text-[#0E7490] hover:bg-[#E6F3F6]`;

  return (
    <section id="decide" className="rounded-xl border border-[#E7E2D6] bg-white p-4 sm:p-5 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-[#0F1B2D]">Decide</h2>
        <p className="text-sm text-[#5B6270]">Every choice here is fine, including keeping what you have. Nothing is sent anywhere unless you send it.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {target && <button className={primary} onClick={() => setPanel("retailer")}>Where to buy {target.brand}</button>}
        {target && <button className={secondary} onClick={() => { add({ fromId: start.id, toId: target.id, status: "considered", reason: null }); setPanel("saved"); }}>Save to consider</button>}
        {target && <button className={secondary} onClick={() => setPanel("bought")}>I bought it</button>}
        <button className={secondary} onClick={() => setPanel("ask")}>Ask {start.brand} what&apos;s in it</button>
        <button className={secondary} onClick={() => { add({ fromId: start.id, toId: null, status: "kept", reason: null }); setPanel("kept"); }}>Keep what I own</button>
      </div>

      {panel === "retailer" && target && (
        <div className="rounded-lg bg-[#F6F4EE] p-4 text-sm space-y-1">
          <p>{target.retailer.name}: <span className="font-mono">{target.retailer.searchTerms}</span></p>
          <p className="text-[#5B6270]">Check the label in the store or listing says the same thing: {target.labelLines[0].toLowerCase()}.</p>
          {target.retailer.affiliated
            ? <p className="text-[#5B6270]">This store is connected to BioLens. It was ranked by the same rules as the others.</p>
            : <p className="text-[#5B6270]">This is a search to run yourself, not an affiliate link.</p>}
        </div>
      )}

      {panel === "saved" && <p className="text-sm text-[#1E5B36]">Saved in this browser. <Link href="/beta/switches" className="underline">See My switches</Link></p>}
      {panel === "kept" && <p className="text-sm text-[#1E5B36]">Noted in this browser. Using what you own fully is a good outcome. <Link href="/beta/switches" className="underline">My switches</Link></p>}

      {panel === "bought" && target && (
        <div className="rounded-lg bg-[#F6F4EE] p-4 text-sm space-y-3">
          <p className="font-medium">What mattered most to you? <span className="font-normal text-[#5B6270]">Optional. Every reason counts the same.</span></p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map(r => (
              <button key={r} onClick={() => setReason(reason === r ? null : r)}
                className={`rounded-full border px-3 py-1.5 ${reason === r ? "border-[#0E7490] bg-[#0E7490] text-white" : "border-[#CFC8B8] bg-white"}`}>{r}</button>
            ))}
          </div>
          <button className={primary} onClick={() => { add({ fromId: start.id, toId: target.id, status: "self-reported", reason }); setPanel("saved"); }}>Save my switch</button>
          <p className="text-xs text-[#5B6270]">Stays in this browser. We only count it toward community totals if you choose to share it later.</p>
        </div>
      )}

      {panel === "ask" && (
        <div className="rounded-lg bg-[#F6F4EE] p-4 text-sm space-y-2">
          <p className="text-[#5B6270]">Copy this and send it through {start.brand}&apos;s contact page or the store&apos;s question box.</p>
          <textarea readOnly value={askText} rows={7} className="w-full rounded-lg border border-[#CFC8B8] bg-white p-3 text-sm" />
          <button className={secondary} onClick={() => { navigator.clipboard?.writeText(askText); setCopied(true); add({ fromId: start.id, toId: null, status: "asked", reason: "Full disclosure" }); }}>
            {copied ? "Copied" : "Copy message"}
          </button>
        </div>
      )}
    </section>
  );
}
