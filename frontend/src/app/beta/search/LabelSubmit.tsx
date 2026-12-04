"use client";
import { useState } from "react";

// Prototype only: nothing is uploaded. The real version would store the photo
// in a review queue (see BETA_PROTOTYPE.md, backend gaps).
export default function LabelSubmit({ q }: { q: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="rounded-xl border border-[#E7E2D6] bg-white p-4 text-sm text-[#4A5260]">
        Thanks. In the live beta this photo would go to a person who checks it against the product before anything is published. Nothing was sent from this prototype.
      </div>
    );
  }
  return (
    <form onSubmit={e => { e.preventDefault(); setDone(true); }} className="rounded-xl border border-[#E7E2D6] bg-white p-4 space-y-3 text-sm">
      <p className="font-medium text-[#0F1B2D]">Add a label for &quot;{q}&quot;</p>
      <label className="block">
        <span className="text-[#5B6270]">Photo of the sewn-in label or package</span>
        <input type="file" accept="image/*" capture="environment" className="mt-1 block w-full text-sm" />
      </label>
      <label className="block">
        <span className="text-[#5B6270]">Barcode numbers (optional)</span>
        <input inputMode="numeric" className="mt-1 w-full rounded-lg border border-[#CFC8B8] px-3 py-2" />
      </label>
      <button className="rounded-lg bg-[#0E7490] px-4 py-2.5 font-semibold text-white">Send label</button>
    </form>
  );
}
