// Codifica dei biglietti.
// Un biglietto è "ss-" + base32 di: campi separati da \x1f, un byte di controllo,
// il tutto offuscato con uno XOR. Non è crittografia: serve solo a non far leggere
// il nome a colpo d'occhio a chi invia il messaggio.
(function () {
  const KEY = [110, 97, 116, 97, 108, 101, 50, 48, 50, 54, 115, 97, 110, 116, 97];
  const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // niente l, o, 0, 1
  const SEP = "\x1f";
  const mask = (v, i) => v ^ ((KEY[i % KEY.length] + i * 7) & 255);

  function encode(fields) {
    const bytes = [...new TextEncoder().encode(fields.join(SEP))];
    bytes.push(bytes.reduce((a, v) => (a + v) % 256, 0));
    let val = 0, bits = 0, out = "";
    bytes.map(mask).forEach(v => {
      val = (val << 8) | v; bits += 8;
      while (bits >= 5) { out += ALPHABET[(val >> (bits - 5)) & 31]; bits -= 5; }
      val &= (1 << bits) - 1;
    });
    if (bits > 0) out += ALPHABET[(val << (5 - bits)) & 31];
    return "ss-" + out;
  }

  // Restituisce l'array dei campi, oppure null se il codice non è valido.
  function decode(code) {
    const s = String(code).trim().toLowerCase().replace(/^#/, "").replace(/^ss-?/, "").replace(/[\s-]/g, "");
    if (!s) return null;
    let val = 0, bits = 0;
    const bytes = [];
    for (const ch of s) {
      const i = ALPHABET.indexOf(ch);
      if (i < 0) return null;
      val = (val << 5) | i; bits += 5;
      if (bits >= 8) { bytes.push((val >> (bits - 8)) & 255); bits -= 8; }
      val &= (1 << bits) - 1;
    }
    const plain = bytes.map(mask);
    if (plain.length < 2) return null;
    const check = plain.pop();
    if (plain.reduce((a, v) => (a + v) % 256, 0) !== check) return null;
    try { return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(plain)).split(SEP); }
    catch (e) { return null; }
  }

  window.SantaCodec = { encode, decode };
})();
