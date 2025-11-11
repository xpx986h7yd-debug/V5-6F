import { Resend } from "resend";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Méthode non autorisée" });
  }
  try {
    let body = req.body || {};
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch {}
    }

    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    const MAIL_FROM = process.env.MAIL_FROM || "Night Vision <no-reply@nightvisionclub.com>";
    const MAIL_TO = process.env.MAIL_TO; // optional comma-separated override

    if (!RESEND_API_KEY) {
      return res.status(400).json({ ok: false, error: "RESEND_API_KEY manquante (Vercel → Settings → Environment Variables)" });
    }

    // Basic validation
    const phone = String(body.Telephone || "").trim();
    const email = String(body.Email || "").trim();
    const nomPrenom = String(body.NomPrenom || "").trim();

    if (!nomPrenom) return res.status(400).json({ ok: false, error: "Nom Prénom est requis." });
    if (!phone) return res.status(400).json({ ok: false, error: "Téléphone est requis." });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: "Email invalide." });

    const resend = new Resend(RESEND_API_KEY);
    const from = MAIL_FROM;
    const to = MAIL_TO
      ? MAIL_TO.split(",").map(s => s.trim()).filter(Boolean)
      : ["marco@nightvisionclub.com", "gaetan@nightvisionclub.com", "contact@nightvisionclub.com"];

    const subject = "Nouvelle demande d'installation – Night Vision";
    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;line-height:1.5">
        <h2 style="margin:0 0 12px 0;">Nouvelle demande depuis la fiche contact</h2>
        <ul style="padding-left:16px">
          <li><strong>Nom Prénom</strong>: ${nomPrenom}</li>
          <li><strong>Fonction</strong>: ${body.Fonction || "-"}</li>
          <li><strong>Établissement</strong>: ${body.Etablissement || "-"}</li>
          <li><strong>Type de lieu</strong>: ${body.Type || "-"}</li>
          <li><strong>Capacité</strong>: ${body.Capacite || body.Capasite || "-"}</li>
          <li><strong>Téléphone</strong>: ${phone}</li>
          <li><strong>Email</strong>: ${email || "-"}</li>
        </ul>
        ${body.Message ? `<p style="white-space:pre-wrap"><strong>Message</strong>\n${String(body.Message).replace(/</g,"&lt;")}</p>` : ""}
      </div>
    `;

    const result = await resend.emails.send({ from, to, subject, html });
    if (result?.error) return res.status(502).json({ ok: false, error: String(result.error) });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e?.message || "Envoi impossible" });
  }
}
