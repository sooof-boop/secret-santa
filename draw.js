// Estrazione e utilità che non toccano la pagina.
(function () {
  function randomInt(n) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % n;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Restituisce perm, dove perm[chi regala] = chi riceve, oppure null se impossibile.
  // excluded: coppie [i, j] di indici che non devono pescarsi (in nessuna direzione).
  // noReciprocal: se A pesca B, B non pesca A (ignorato con meno di 3 persone).
  function drawPairs(n, excluded, noReciprocal, attempts = 30000) {
    const ban = new Set();
    excluded.forEach(([i, j]) => { ban.add(i + ">" + j); ban.add(j + ">" + i); });
    const nr = noReciprocal && n > 2;
    for (let t = 0; t < attempts; t++) {
      const p = shuffle([...Array(n).keys()]);
      const ok = p.every((r, g) => r !== g && !ban.has(g + ">" + r) && (!nr || p[r] !== g));
      if (ok) return p;
    }
    return null;
  }

  // Numero in formato internazionale senza "+" (quello che vuole wa.me).
  // I cellulari italiani senza prefisso ricevono +39.
  function normalizePhone(p) {
    let d = String(p || "").replace(/[^\d+]/g, "");
    if (d.startsWith("+")) d = d.slice(1);
    else if (d.startsWith("00")) d = d.slice(2);
    else if (/^3\d{8,9}$/.test(d)) d = "39" + d;
    return d.replace(/\D/g, "");
  }

  // "Giulia 347 123 4567" -> { name: "Giulia", phone: "347 123 4567" }
  function parseLine(line) {
    const m = /^(.*?)[\s,;:\-–]*((?:\+|00)?\d[\d\s./-]{5,})$/.exec(line);
    return m ? { name: m[1].trim(), phone: m[2].trim() } : { name: line, phone: "" };
  }

  // "2026-12-20" -> "domenica 20 dicembre" (data locale, non UTC)
  function formatDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
  }

  window.SantaDraw = { drawPairs, normalizePhone, parseLine, formatDate };
})();
