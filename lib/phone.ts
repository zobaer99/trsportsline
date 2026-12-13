export type Country = { code: string; name: string; dial: string };

/** United States first: most buyers abroad are there. "XX" is for anywhere else (type the full +number). */
export const countries: Country[] = [
  ["US", "United States", "1"], ["BD", "Bangladesh", "880"], ["CA", "Canada", "1"], ["GB", "United Kingdom", "44"], ["AU", "Australia", "61"],
  ["AE", "United Arab Emirates", "971"], ["SA", "Saudi Arabia", "966"], ["QA", "Qatar", "974"], ["KW", "Kuwait", "965"], ["OM", "Oman", "968"],
  ["IN", "India", "91"], ["PK", "Pakistan", "92"], ["MY", "Malaysia", "60"], ["SG", "Singapore", "65"], ["JP", "Japan", "81"],
  ["DE", "Germany", "49"], ["FR", "France", "33"], ["IT", "Italy", "39"], ["ES", "Spain", "34"], ["NL", "Netherlands", "31"],
  ["IE", "Ireland", "353"], ["SE", "Sweden", "46"], ["NO", "Norway", "47"], ["BR", "Brazil", "55"], ["MX", "Mexico", "52"],
  ["ZA", "South Africa", "27"], ["NZ", "New Zealand", "64"], ["XX", "Other country", ""],
].map(([code, name, dial]) => ({ code, name, dial }));

export const countryName = (code: string) => countries.find((country) => country.code === code)?.name || code;

/** Turns what the buyer typed into the form the store saves: 01XXXXXXXXX for Bangladesh, +<code><number> otherwise. */
export function composePhone(code: string, typed: string) {
  let raw = typed.replace(/[^\d+]/g, "").replace(/^00/, "+");
  if (raw.startsWith("+")) return raw.replace(/^\+880(?=1)/, "0");
  // No US or Canadian number starts with 0, so this is a Bangladesh mobile typed with the wrong flag selected.
  if (["US", "CA", "BD"].includes(code) && /^01[3-9]\d{8}$/.test(raw)) return raw;
  if (code === "BD") { raw = raw.replace(/^880/, ""); return raw.startsWith("0") ? raw : `0${raw}`; }
  const dial = countries.find((country) => country.code === code)?.dial;
  if (!dial) return `+${raw}`;
  if ((code === "US" || code === "CA") && raw.length === 11 && raw.startsWith("1")) raw = raw.slice(1);
  if (code !== "IT") raw = raw.replace(/^0+/, "");
  return `+${dial}${raw}`;
}

/** Same rule as the Laravel API. */
export const isValidPhone = (phone: string) => /^(01[3-9]\d{8}|\+1[2-9]\d{9}|\+(?!1|880)[1-9]\d{7,14})$/.test(phone);
export const phoneHelp = "Enter a valid mobile number, e.g. (212) 555-0182 for the US or 01712345678 for Bangladesh.";
