# Secret Santa

Una pagina per estrarre il Secret Santa tra amici e mandare a ognuno il suo abbinamento su WhatsApp, senza che chi organizza veda chi ha pescato chi.

**Usala qui:** https://sooof-boop.github.io/secret-santa/

![Anteprima](assets/og.png)

## Come funziona

1. **Partecipanti.** Chi organizza inserisce nome e numero WhatsApp di ognuno, anche incollando una lista intera.
2. **Regole.** Budget, giorno dello scambio, una nota per tutti, le coppie che non devono pescarsi e l'opzione per evitare scambi reciproci.
3. **Estrai e invia.** Per ogni persona c'è un pulsante WhatsApp che apre la chat con il messaggio già scritto. Il messaggio non contiene il nome pescato ma un link al biglietto personale (`…/#ss-…`), che si apre con un tocco.

Se il link si apre senza biglietto, in fondo alla pagina c'è un campo dove incollare il codice `ss-…` contenuto nel messaggio.

## Come è fatta

Nessun server e nessun database: tutto gira nel browser.

| File | Cosa fa |
| --- | --- |
| `index.html` | Struttura della pagina |
| `css/style.css` | Stile, con tema chiaro e scuro |
| `js/config.js` | Indirizzo pubblico della pagina, usato nei link dei biglietti |
| `js/codec.js` | Codifica e decodifica dei biglietti |
| `js/draw.js` | Estrazione casuale (`crypto.getRandomValues`) e utilità |
| `js/app.js` | Interfaccia e gestione dello stato |

Lista, regole ed estrazione restano salvate solo nel browser di chi organizza (`localStorage`): l'estrazione va fatta e inviata dallo stesso dispositivo.

Il biglietto non è cifrato: il codice offusca i nomi perché non si leggano a colpo d'occhio, ma chi sa leggere il codice sorgente può decodificarlo. Va bene per un gioco tra amici, non per segreti veri.

## Pubblicarla altrove

Funziona su qualsiasi hosting statico. Se cambi indirizzo, aggiorna `pageUrl` in `js/config.js` e l'URL di `og:image` in `index.html`.
