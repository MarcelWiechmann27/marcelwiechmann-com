// Vercel Serverless Function – Anmeldung zum Video-Training (marcelwiechmann.com/onlinepitcrew).
// Schickt dem Interessenten den Link zum Training und Marcel eine Info über den neuen Kontakt.
// Benötigt RESEND_API_KEY (wie das Kontaktformular).
const TRAINING_URL = 'https://www.marcelwiechmann.com/onlinepitcrew/training';
const FROM = 'Marcel Wiechmann <kontakt@marcelwiechmann.com>';

async function send(payload) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); res.status(405).json({ error: 'Method not allowed' }); return; }
  try {
    const { vorname, email, firma, _ts } = req.body || {};
    if (firma && String(firma).trim() !== '') { res.status(200).json({ ok: true }); return; }          // Honeypot
    const loadedAt = Number(_ts);
    if (!loadedAt || Number.isNaN(loadedAt) || Date.now() - loadedAt < 2500) { res.status(200).json({ ok: true }); return; }
    const name = String(vorname || '').trim().slice(0, 60);
    const mail = String(email || '').trim().slice(0, 120);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { res.status(400).json({ error: 'Bitte Vorname und gültige E-Mail angeben.' }); return; }

    // 1) Link an den Interessenten
    await send({
      from: FROM, to: [mail], reply_to: 'hello@marcelwiechmann.com',
      subject: `${name}, hier ist dein Video-Training`,
      text: `Hi ${name},\n\nschön, dass du dabei bist. Hier ist dein Link zum Video-Training:\n${TRAINING_URL}\n\nNimm dir ca. 30 Minuten und schau es dir in Ruhe an. Es ist eine Aufzeichnung, du kannst also jederzeit starten und pausieren.\n\nWenn du danach Fragen hast oder wissen willst, ob die ONLINE PIT CREW zu deinem Betrieb passt, antworte einfach auf diese Mail.\n\nBis gleich\nMarcel\n\nmarcelwiechmann.com\n\nDu bekommst diese Mail, weil du dich auf marcelwiechmann.com/onlinepitcrew eingetragen hast. Keine Lust mehr? Antworte mit "Stopp".`,
    });
    // 2) Info an Marcel
    await send({
      from: 'Video-Training <kontakt@marcelwiechmann.com>', to: ['hello@marcelwiechmann.com'], reply_to: mail,
      subject: `Neue Anmeldung Video-Training: ${name}`,
      text: `Neue Anmeldung zum Video-Training (ONLINE PIT CREW)\n\nVorname: ${name}\nE-Mail: ${mail}\nZeit: ${new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}`,
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'E-Mail-Versand fehlgeschlagen.' });
  }
};
