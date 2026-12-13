import { useId } from "react";

type Props = { color?: string; accent?: string; name?: string; number?: string; className?: string; label?: string };

const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => { const c = parseInt(hex.slice(start, start + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

const BODY = "M141 40C160 56 240 56 259 40L300 52C322 60 338 72 350 92L392 176L338 207L310 164C304 250 312 350 318 446C262 462 138 462 82 446C88 350 96 250 90 164L62 207L8 176L50 92C62 72 78 60 100 52Z";

/** Drawn back view, used when a kit has no back photo. Colours follow the kit. */
export default function JerseyBack({ color = "#14213d", accent = "#d4a84b", name, number, className, label = "Jersey back design" }: Props) {
  const id = useId().replace(/:/g, "");
  const base = isHex(color) ? color : "#14213d";
  const trim = isHex(accent) ? accent : "#d4a84b";
  const fallbackInk = luminance(base) > 0.35 ? "#14161a" : "#ffffff";
  const ink = contrast(base, trim) >= 3 ? trim : fallbackInk;
  const printName = (name || "YOUR NAME").toUpperCase().slice(0, 14);

  return <svg viewBox="0 0 400 480" className={className} role="img" aria-label={label}>
    <defs>
      <clipPath id={`${id}-clip`}><path d={BODY}/></clipPath>
      <linearGradient id={`${id}-shade`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity=".34"/><stop offset=".2" stopColor="#000" stopOpacity=".04"/><stop offset=".45" stopColor="#fff" stopOpacity=".12"/><stop offset=".78" stopColor="#000" stopOpacity=".05"/><stop offset="1" stopColor="#000" stopOpacity=".36"/>
      </linearGradient>
      <linearGradient id={`${id}-fade`} x1="0" x2="0" y1="0" y2="1"><stop offset=".55" stopColor="#000" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".24"/></linearGradient>
      <pattern id={`${id}-weave`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="7" fill="#fff" opacity=".045"/></pattern>
    </defs>
    <path d={BODY} fill={base}/>
    <g clipPath={`url(#${id}-clip)`}>
      <rect width="400" height="480" fill={`url(#${id}-weave)`}/>
      <path d="M90 164C97 260 93 360 82 446L106 452C114 360 116 260 108 160ZM310 164C303 260 307 360 318 446L294 452C286 360 284 260 292 160Z" fill={trim} opacity=".92"/>
      <path d="M141 40L100 52L50 92M259 40L300 52L350 92" fill="none" stroke={trim} strokeWidth="13"/>
      <path d="M2 165L60 198M340 198L398 165" fill="none" stroke={trim} strokeWidth="17"/>
      <path d="M90 164L108 92M310 164L292 92" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="2"/>
      <path d="M82 420q40-14 62-44v-22h20v36h14v-58h24v44h12v-30h26v46h14v-28h22v26q22 24 42 30" fill="none" stroke={ink} strokeOpacity=".22" strokeWidth="2"/>
      <rect width="400" height="480" fill={`url(#${id}-shade)`}/>
      <rect width="400" height="480" fill={`url(#${id}-fade)`}/>
      <path d="M118 180q22 110-6 240M286 170q-30 130 4 260M150 452q14-70 2-120" fill="none" stroke="#000" strokeOpacity=".12" strokeWidth="9" strokeLinecap="round"/>
    </g>
    <path d={BODY} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.5"/>
    <path d="M141 40C160 56 240 56 259 40" fill="none" stroke={trim} strokeWidth="10" strokeLinecap="round"/>
    <text x="200" y="96" textAnchor="middle" fill={ink} fontSize="11" fontWeight="800" letterSpacing="3" opacity=".85">TR SPORTS LINE</text>
    <text x="200" y="158" textAnchor="middle" fill={ink} fontSize={printName.length > 10 ? 27 : 33} fontWeight="700" letterSpacing="3" style={{ fontFamily: "var(--font-display)" }}>{printName}</text>
    <text x="200" y="306" textAnchor="middle" fill={ink} fontSize="150" fontWeight="700" stroke={fallbackInk === "#ffffff" ? "#000" : "#fff"} strokeOpacity=".4" strokeWidth="5" paintOrder="stroke" style={{ fontFamily: "var(--font-display)" }}>{number || "10"}</text>
  </svg>;
}
