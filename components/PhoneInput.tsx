"use client";

import { countries } from "@/lib/phone";

type Props = { code: string; number: string; onChange: (code: string, number: string) => void; label?: string };

const examples: Record<string, string> = { US: "(212) 555-0182", CA: "(416) 555-0182", BD: "01712345678", XX: "+49 1512 3456789" };

export default function PhoneInput({ code, number, onChange, label = "Mobile number" }: Props) {
  return <div>
    <span className="field-label">{label}</span>
    <div className="flex gap-2">
      <select aria-label="Phone country code" value={code} onChange={(event) => onChange(event.target.value, number)} className="input !w-[104px] shrink-0">
        {countries.map((country) => <option key={country.code} value={country.code}>{country.code === "XX" ? "Other" : `${country.code} +${country.dial}`}</option>)}
      </select>
      <input aria-label={label} required type="tel" autoComplete="tel-national" maxLength={24} value={number} onChange={(event) => onChange(code, event.target.value)} className="input min-w-0 flex-1" placeholder={examples[code] || "Phone number"}/>
    </div>
  </div>;
}
