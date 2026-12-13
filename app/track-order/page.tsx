"use client";

import { useState, type FormEvent } from "react";
import { Search, PackageCheck } from "lucide-react";
import PhoneInput from "@/components/PhoneInput";
import { composePhone, isValidPhone, phoneHelp } from "@/lib/phone";

const stages = ["Order Placed", "Printing / Heat-Press", "Handed to Courier", "Delivered"];
export default function TrackOrderPage() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState({ code: "US", number: "" });
  async function lookup(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setError(""); setResult(null); const data = new FormData(event.currentTarget);
    const number = composePhone(phone.code, phone.number); if (!isValidPhone(number)) return setError(phoneHelp);
    setBusy(true);
    try { const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/orders/track`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ order_number: data.get("order_number"), phone: number }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message || "We couldn't find that order. Check your order ID and phone number."); setResult(body.data || body); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to look up this order right now."); } finally { setBusy(false); }
  }
  const status = String(result?.status || "order_placed").toLowerCase().replaceAll(" ", "_"); const active = ({ order_placed: 0, printing: 1, handed_to_courier: 2, delivered: 3, cancelled: 0 } as Record<string, number>)[status] ?? 0;
  return <main className="container min-h-[68vh] py-12 md:py-16"><div className="mx-auto max-w-3xl"><div className="eyebrow">From our workshop to your door</div><h1 className="display mt-3 text-6xl">Track your<br/><span className="text-lime">order.</span></h1><p className="mt-5 max-w-md text-xs leading-6 text-zinc-400">Enter the order ID from your confirmation message and the mobile number used at checkout.</p><form onSubmit={lookup} className="mt-8 grid gap-3 border border-white/10 bg-[#141416] p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><div><label className="field-label">Order ID</label><input required name="order_number" className="input" placeholder="e.g. TR-260618-1042"/></div><PhoneInput label="Phone number" code={phone.code} number={phone.number} onChange={(code, number) => setPhone({ code, number })}/><button disabled={busy} className="button button-lime">{busy ? "Looking…" : "Find order"} <Search size={14}/></button></form>{error && <p role="alert" className="mt-4 border border-red-500/30 p-3 text-xs text-red-200">{error}</p>}{result && <section className="mt-8 border border-white/10 bg-[#141416] p-5 sm:p-7"><div className="flex items-start justify-between gap-3"><div><div className="eyebrow">Order {String(result.order_number || result.id || "")}</div><h2 className="display mt-2 text-3xl">{String(result.status_label || result.status || "In progress")}</h2></div><PackageCheck className="text-lime" size={26}/></div><div className="tracking-steps mt-8">{stages.map((stage,index) => <div key={stage} className={`tracking-step ${index <= active ? "done" : ""}`}><div className="mb-2 grid h-6 w-6 place-items-center rounded-full border border-current text-[9px]">{index < active ? "✓" : `0${index+1}`}</div>{stage}</div>)}</div>{typeof result.courier === "string" && <p className="mt-6 text-xs text-zinc-400">Courier: <b className="text-white">{result.courier}</b>{typeof result.tracking_url === "string" ? <a className="ml-3 text-lime underline" href={result.tracking_url}>Courier tracking ↗</a> : null}</p>}</section>}</div></main>;
}
