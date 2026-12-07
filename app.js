// Interfaccia: lista, regole, estrazione, invio e biglietto.
(function () {
  const CONFIG = window.SANTA_CONFIG;
  const { encode, decode } = window.SantaCodec;
  const { drawPairs, normalizePhone, parseLine, formatDate } = window.SantaDraw;
  const $ = id => document.getElementById(id);

  // ---------- Stato (salvato solo nel browser di chi organizza) ----------
  const emptyRow = () => ({ name: "", phone: "" });
  let S = { people: [emptyRow(), emptyRow(), emptyRow()], budget: "", date: "", note: "", noRecip: true, excl: [], url: "", draw: null };
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "null");
    if (saved && Array.isArray(saved.people)) S = Object.assign(S, saved);
  } catch (e) {}
  if (/claude\.ai\/artifact/.test(S.url)) S.url = ""; // vecchio link della prima versione
  const save = () => { try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(S)); } catch (e) {} };

  // ---------- Utilità ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clean = s => String(s || "").replace(/[\x00-\x1f]/g, " ").trim();
  const linkBase = () => (clean(S.url) || CONFIG.pageUrl).replace(/#.*$/, "");
  const validPeople = () => S.people.filter(p => clean(p.name));

  // ---------- 1. Partecipanti ----------
  function renderPeople() {
    const lock = !!S.draw;
    $("locked").hidden = !lock;
    $("add").disabled = lock;
    $("pasteBox").hidden = lock;
    const dis = lock ? "disabled" : "";
    $("people").innerHTML = S.people.map((p, i) => `<div class="row"><span class="n">${i + 1}</span>
      <input class="input nm" data-i="${i}" value="${esc(p.name)}" placeholder="Nome" aria-label="Nome ${i + 1}" ${dis}>
      <input class="input ph" data-i="${i}" value="${esc(p.phone)}" placeholder="Numero" inputmode="tel" aria-label="Numero ${i + 1}" ${dis}>
      <button class="btn btn-ghost btn-icon" type="button" data-del="${i}" aria-label="Rimuovi ${esc(p.name) || "riga " + (i + 1)}" ${dis}><svg class="ic"><use href="#i-x"/></svg></button></div>`).join("");
    renderCount();
    renderExclusions();
  }

  function renderCount() {
    const n = validPeople().length;
    $("count").textContent = n === 1 ? "1 persona" : n + " persone";
    renderSummary();
  }

  // ---------- 3. Riepilogo ----------
  function renderSummary() {
    $("sumN").textContent = validPeople().length;
    $("sumBudget").textContent = clean(S.budget) ? clean(S.budget) + " €" : "—";
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.date || "");
    $("sumDate").textContent = m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }) : "—";
    $("sumEx").textContent = S.excl.length;
  }

  // ---------- 2. Regole ----------
  function renderRules() {
    $("budget").value = S.budget;
    $("date").value = S.date;
    $("note").value = S.note;
    $("noRecip").setAttribute("aria-checked", String(S.noRecip));
    $("url").value = S.url;
  }

  function renderExclusions() {
    const names = validPeople().map(p => clean(p.name));
    const opts = names.map(n => `<option>${esc(n)}</option>`).join("");
    $("exA").innerHTML = opts;
    $("exB").innerHTML = opts;
    if (names.length > 1) $("exB").selectedIndex = 1;
    S.excl = S.excl.filter(([a, b]) => names.includes(a) && names.includes(b));
    const lock = !!S.draw;
    $("exAdd").disabled = lock || names.length < 2;
    $("exA").disabled = lock;
    $("exB").disabled = lock;
    $("exList").innerHTML = S.excl.map(([a, b], i) =>
      `<span class="badge">${esc(a)} ↔ ${esc(b)}<button type="button" data-ex="${i}" aria-label="Rimuovi coppia ${esc(a)} e ${esc(b)}" ${lock ? "disabled" : ""}><svg class="ic"><use href="#i-x"/></svg></button></span>`).join("");
    renderSummary();
  }

  // ---------- 3. Estrai e invia ----------
  function message(i) {
    const d = S.draw, code = d.codes[i], url = linkBase();
    let m = `Ciao ${d.names[i]}! 🎅 Il Secret Santa è stato estratto.\n\nApri il tuo biglietto segreto:\n${url}#${code}\n`;
    if (clean(S.budget)) m += `\nBudget: ${clean(S.budget)} €`;
    if (S.date) m += `\nScambio dei regali: ${formatDate(S.date)}`;
    if (clean(S.note)) m += `\n${clean(S.note)}`;
    return m + "\n\nAcqua in bocca 🤫";
  }

  function renderResults() {
    const d = S.draw;
    $("pre").hidden = !!d;
    $("post").hidden = !d;
    $("empty").hidden = !!d;
    if (!d) { $("res").innerHTML = ""; return; }
    $("res").innerHTML = d.names.map((n, i) => {
      const text = encodeURIComponent(message(i)), ph = normalizePhone(d.phones[i]);
      const badge = d.sent[i] ? ' <span class="badge ok">Inviato</span>' : "";
      const sub = ph ? "+" + esc(ph) : "Nessun numero: scegli il contatto su WhatsApp";
      return `<li><div><div class="who">${esc(n)}${badge}</div><div class="st">${sub}</div></div>
        <div class="acts"><a class="btn btn-sm btn-wa" data-s="${i}" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${text}"><svg class="ic"><use href="#i-send"/></svg>WhatsApp</a>
        <a class="btn btn-sm btn-outline" data-s="${i}" href="sms:${ph ? "+" + ph : ""}?&body=${text}">SMS</a>
        <button class="btn btn-sm btn-outline" type="button" data-cp="${i}"><svg class="ic"><use href="#i-copy"/></svg>Copia</button></div></li>`;
    }).join("");
    const sent = d.sent.filter(Boolean).length;
    $("progBar").style.width = (sent / d.names.length * 100) + "%";
    $("progTxt").textContent = `${sent} di ${d.names.length} biglietti inviati`;
  }

  function doDraw() {
    const err = msg => { $("err").textContent = msg; };
    err("");
    const people = validPeople().map(p => ({ name: clean(p.name), phone: p.phone }));
    const names = people.map(p => p.name);
    if (names.length < 3) return err("Servono almeno 3 partecipanti.");
    if (new Set(names.map(x => x.toLowerCase())).size !== names.length) return err("Ci sono due nomi uguali: aggiungi un'iniziale per distinguerli.");
    if (!/^https:\/\//.test(linkBase())) return err("In Impostazioni avanzate, l'indirizzo deve iniziare con https://.");
    const excluded = S.excl.map(([a, b]) => [names.indexOf(a), names.indexOf(b)]);
    const perm = drawPairs(names.length, excluded, S.noRecip);
    if (!perm) return err("Con queste coppie escluse l'estrazione è impossibile: togline qualcuna.");
    S.draw = {
      names,
      phones: people.map(p => p.phone),
      codes: perm.map((r, g) => encode([names[g], names[r], clean(S.budget), S.date])),
      sent: Array(names.length).fill(false)
    };
    save();
    renderPeople();
    renderResults();
    if (window.matchMedia("(max-width:960px)").matches) $("res").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- Biglietto ----------
  function showTicket([giver, receiver, budget, date]) {
    $("hdr").hidden = true;
    $("org").hidden = true;
    $("rev").hidden = false;
    window.scrollTo(0, 0);
    $("hi").textContent = `Ciao ${giver}, quest'anno fai il regalo a…`;
    const paper = $("paper");
    paper.classList.remove("open");
    paper.innerHTML = '<span class="tap">Tocca per aprire il biglietto</span>';
    paper.onclick = () => {
      if (paper.classList.contains("open")) return;
      paper.classList.add("open");
      paper.innerHTML = '<div class="name"></div>';
      paper.querySelector(".name").textContent = receiver;
    };
    const facts = [];
    if (budget) facts.push(`Budget: ${budget} €`);
    if (date) facts.push(`Scambio: ${formatDate(date)}`);
    $("facts").textContent = facts.join(" · ");
  }

  function route() {
    const h = location.hash.slice(1);
    if (/^ss-/.test(h)) {
      const fields = decode(h);
      if (fields && fields.length >= 2) return showTicket(fields);
    }
    $("rev").hidden = true;
    $("hdr").hidden = false;
    $("org").hidden = false;
  }

  // ---------- Eventi ----------
  $("people").addEventListener("input", e => {
    const i = +e.target.dataset.i;
    if (isNaN(i)) return;
    const isName = e.target.classList.contains("nm");
    S.people[i][isName ? "name" : "phone"] = e.target.value;
    save();
    renderCount();
    if (isName) renderExclusions();
  });
  $("people").addEventListener("click", e => {
    const i = e.target.dataset.del;
    if (i === undefined) return;
    S.people.splice(+i, 1);
    if (!S.people.length) S.people.push(emptyRow());
    save();
    renderPeople();
  });
  $("add").onclick = () => {
    S.people.push(emptyRow());
    save();
    renderPeople();
    const rows = document.querySelectorAll("#people .nm");
    rows[rows.length - 1].focus();
  };
  $("doPaste").onclick = () => {
    const added = $("paste").value.split(/\n/).map(l => l.trim()).filter(Boolean).map(parseLine);
    S.people = S.people.filter(p => clean(p.name) || clean(p.phone)).concat(added);
    $("paste").value = "";
    save();
    renderPeople();
  };

  $("exAdd").onclick = () => {
    const a = $("exA").value, b = $("exB").value;
    if (!a || !b || a === b) return;
    if (!S.excl.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) S.excl.push([a, b]);
    save();
    renderExclusions();
  };
  $("exList").addEventListener("click", e => {
    const i = e.target.dataset.ex;
    if (i === undefined) return;
    S.excl.splice(+i, 1);
    save();
    renderExclusions();
  });
  ["budget", "date", "note", "url"].forEach(k => $(k).addEventListener("input", () => {
    S[k] = $(k).value;
    save();
    renderSummary();
    if (S.draw && (k === "note" || k === "url")) renderResults();
  }));
  ["budget", "date"].forEach(k => $(k).addEventListener("change", () => {
    if (S.draw) $("err").textContent = "Budget e data sono già nei biglietti: per cambiarli, rifai l'estrazione.";
  }));
  $("noRecip").onclick = () => { S.noRecip = !S.noRecip; $("noRecip").setAttribute("aria-checked", String(S.noRecip)); save(); };

  $("draw").onclick = doDraw;
  $("res").addEventListener("click", e => {
    const send = e.target.closest("[data-s]"), copy = e.target.closest("[data-cp]");
    if (send) { S.draw.sent[+send.dataset.s] = true; save(); setTimeout(renderResults, 300); }
    if (copy) {
      const i = +copy.dataset.cp;
      navigator.clipboard.writeText(message(i))
        .then(() => { copy.textContent = "Copiato"; S.draw.sent[i] = true; save(); setTimeout(renderResults, 900); })
        .catch(() => { copy.textContent = "Non riuscito"; });
    }
  });
  $("redo").onclick = () => { $("confirm").hidden = false; };
  $("redoNo").onclick = () => { $("confirm").hidden = true; };
  $("redoYes").onclick = () => { S.draw = null; $("confirm").hidden = true; save(); renderPeople(); renderResults(); };

  $("demo").href = "#" + encode(["Babbo Natale", "la Befana", "20", ""]);
  $("codeForm").addEventListener("submit", e => {
    e.preventDefault();
    const fields = decode($("codeIn").value);
    if (!fields || fields.length < 2) { $("codeErr").textContent = "Codice non valido: controlla di averlo copiato per intero."; return; }
    $("codeErr").textContent = "";
    showTicket(fields);
  });
  window.addEventListener("hashchange", route);

  // ---------- Tema chiaro / scuro (scelta salvata nel browser) ----------
  function setMode(dark) {
    const root = document.documentElement;
    root.classList.add("switching"); // niente transizioni durante il cambio tema
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("switching")));
    if (dark) document.documentElement.dataset.mode = "dark";
    else delete document.documentElement.dataset.mode;
    const label = dark ? "Tema chiaro" : "Tema scuro";
    $("mode").setAttribute("aria-label", label);
    $("mode").title = label;
    try { localStorage.setItem("santa-theme", dark ? "dark" : "light"); } catch (e) {}
  }
  $("mode").onclick = () => setMode(document.documentElement.dataset.mode !== "dark");
  setMode(document.documentElement.dataset.mode === "dark");

  // ---------- Avvio ----------
  renderRules();
  renderPeople();
  renderResults();
  route();
})();
