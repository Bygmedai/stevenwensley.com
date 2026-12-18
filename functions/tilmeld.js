// Tilmelding til månedsbrevet (BYG-1609). Tager imod en almindelig <form method="post"> uden JavaScript.
// Adressen gemmes i Stevens egen Cloudflare KV (binding TILMELDING), ingen ny leverandør og ingen tredjepartssporing.
// Uden bindingen svarer funktionen «fejl» og gemmer intet (fail closed): siden viser da, at man kan skrive en mail.
// Misbrug: samme oprindelse, honningkrukke, størrelsesgrænse og højst 5 forsøg pr. IP pr. time (IP'en gemmes kun som hash, i en time).

const GRAENSE_PR_TIME = 5;
const MAKS_BYTES = 2048;

const tilbage = (sti) => new Response(null, { status: 303, headers: { Location: sti, "Cache-Control": "no-store" } });

async function sha256(tekst) {
  const bytes = new TextEncoder().encode(tekst);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sammeOprindelse(request) {
  const egen = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  if (origin) return origin === egen;
  const ref = request.headers.get("Referer");
  if (!ref) return false;
  try { return new URL(ref).origin === egen; } catch { return false; }
}

export function renMail(raa) {
  const m = String(raa || "").trim().toLowerCase();
  if (m.length < 5 || m.length > 254) return null;
  if (/[\u0000-\u001f\u007f\s]/.test(m)) return null;
  return /^[^@]+@[^@]+\.[^@.]+$/.test(m) ? m : null;
}

export async function onRequestPost({ request, env }) {
  try {
    if (!sammeOprindelse(request)) return tilbage("/brev/fejl/");
    if (Number(request.headers.get("Content-Length") || 0) > MAKS_BYTES) return tilbage("/brev/fejl/");
    const type = request.headers.get("Content-Type") || "";
    if (!type.startsWith("application/x-www-form-urlencoded")) return tilbage("/brev/fejl/");
    const tekst = await request.text();
    if (tekst.length > MAKS_BYTES) return tilbage("/brev/fejl/");
    const felter = new URLSearchParams(tekst);

    // Honningkrukken er skjult for mennesker. Er den udfyldt, får robotten samme svar som alle andre, og intet gemmes.
    if ((felter.get("firma") || "").trim() !== "") return tilbage("/brev/tak/");

    const mail = renMail(felter.get("email"));
    if (!mail) return tilbage("/brev/fejl/");

    const kv = env && env.TILMELDING;
    if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") return tilbage("/brev/fejl/");

    const ip = request.headers.get("CF-Connecting-IP") || "ukendt";
    const timeNr = Math.floor(Date.now() / 3600000);
    const grænseNøgle = `rl:${(await sha256(`${ip}|${timeNr}`)).slice(0, 32)}`;
    const brugt = Number((await kv.get(grænseNøgle)) || 0);
    if (brugt >= GRAENSE_PR_TIME) return tilbage("/brev/fejl/");
    await kv.put(grænseNøgle, String(brugt + 1), { expirationTtl: 3600 });

    const nøgle = `e:${await sha256(mail)}`;
    if (!(await kv.get(nøgle))) await kv.put(nøgle, JSON.stringify({ email: mail, tilmeldt: new Date().toISOString() }));
    return tilbage("/brev/tak/");
  } catch {
    return tilbage("/brev/fejl/");
  }
}

// Alt andet end POST (fx nogen, der åbner adressen i browseren) sendes til tilmeldingssiden.
export async function onRequest() {
  return tilbage("/brev/");
}
