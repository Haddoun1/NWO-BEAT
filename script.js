// Transect Walk – obstakels op de kaart (Leaflet + OpenStreetMap)

// ---------- Instellingen ----------

// Startpunt van de kaart
const AMSTERDAM = [52.3676, 4.9041];
// Nederland (met een kleine marge): [[zuid, west], [noord, oost]]
const NEDERLAND_GRENZEN = [[50.6, 3.2], [53.7, 7.3]];
const OPSLAG_SLEUTEL = "nwo-beat-meldingen";
const ROUTES_SLEUTEL = "nwo-beat-routes";

// Impact van een obstakel: 1 = een beetje lastig … 5 = dit lukt me helemaal niet
const IMPACT = {
    1: { emoji: "🙂", kleur: "#f5b400" },
    2: { emoji: "😐", kleur: "#f59400" },
    3: { emoji: "😕", kleur: "#ff6631" },
    4: { emoji: "😣", kleur: "#e5294a" },
    5: { emoji: "😫", kleur: "#a3122f" },
};
const IMPACT_UITLEG = { 1: "Een beetje lastig", 5: "Dit lukt me helemaal niet" };
const DUUR_LABEL = { permanent: "Permanent", tijdelijk: "Tijdelijk", onbekend: "Onbekend" };
const impactVan = (m) => IMPACT[m.impact] || IMPACT[3];

// Foto's worden verkleind zodat ze in de browseropslag passen (~5 MB totaal)
const MAX_FOTOS = 4;
const FOTO_MAX_PIXELS = 1280;
const FOTO_KWALITEIT = 0.75;

// ---------- Eigen meldingen (toasts) en bevestigingen ----------

const toastContainer = document.getElementById("toasts");
const TOAST_ICONEN = { info: "💡", succes: "✅", fout: "⚠️" };

// Kort berichtje dat vanzelf weer verdwijnt
function toast(tekst, type = "info", duur = 5000) {
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.setAttribute("role", type === "fout" ? "alert" : "status");
    el.innerHTML = `
        <span class="toast-icoon">${TOAST_ICONEN[type]}</span>
        <p class="toast-tekst"></p>
        <button class="toast-sluit" type="button" aria-label="Sluiten">✕</button>`;
    el.querySelector(".toast-tekst").textContent = tekst;

    const sluit = () => {
        if (el.classList.contains("weg")) return;
        el.classList.add("weg");
        setTimeout(() => {
            el.remove();
            if (!toastContainer.children.length) toastContainer.hidePopover?.();
        }, 300);
    };
    el.querySelector(".toast-sluit").addEventListener("click", sluit);
    setTimeout(sluit, duur);

    toastContainer.append(el);
    // Opnieuw tonen zodat de toasts boven een eventueel open venster komen
    if (toastContainer.showPopover) {
        if (toastContainer.matches(":popover-open")) toastContainer.hidePopover();
        toastContainer.showPopover();
    }
}

const bevestigDialoog = document.getElementById("bevestig-dialoog");

// Eigen vervanger voor confirm(): geeft een Promise<boolean>
const bevestigInvoer = document.getElementById("bevestig-invoer");

function bevestig({ titel, tekst = "", okTekst = "OK", annuleerTekst = "Annuleren", icoon = "❓", gevaar = false }) {
    bevestigInvoer.hidden = true;
    document.getElementById("bevestig-titel").textContent = titel;
    document.getElementById("bevestig-tekst").textContent = tekst;
    document.getElementById("bevestig-icoon").textContent = icoon;
    document.getElementById("bevestig-annuleer").textContent = annuleerTekst;
    const ok = document.getElementById("bevestig-ok");
    ok.textContent = okTekst;
    ok.classList.toggle("btn-gevaar-vol", gevaar);
    bevestigDialoog.classList.toggle("gevaar", gevaar);

    bevestigDialoog.returnValue = "";
    bevestigDialoog.showModal();
    document.getElementById("bevestig-annuleer").focus();

    return new Promise((resolve) => {
        bevestigDialoog.addEventListener("close", () => resolve(bevestigDialoog.returnValue === "ok"), { once: true });
    });
}

/** Zelfde venster, maar met een tekstveld. Geeft de ingevulde tekst terug, of null bij annuleren. */
async function vraagTekst({ titel, tekst = "", waarde = "", placeholder = "", okTekst = "OK", icoon = "✏️" }) {
    const klaar = bevestig({ titel, tekst, okTekst, icoon });
    bevestigInvoer.hidden = false;
    bevestigInvoer.value = waarde;
    bevestigInvoer.placeholder = placeholder;
    bevestigInvoer.focus();
    bevestigInvoer.select();
    const ok = await klaar;
    bevestigInvoer.hidden = true;
    return ok ? bevestigInvoer.value.trim() : null;
}

// Enter in het tekstveld = OK (anders zou de eerste knop, Annuleren, het formulier versturen)
bevestigInvoer.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    bevestigDialoog.close("ok");
});

// Klik op de achtergrond = annuleren
bevestigDialoog.addEventListener("click", (e) => {
    if (e.target === bevestigDialoog) bevestigDialoog.close("annuleer");
});

// ---------- Kaarten (dialogen) op de telefoon ----------

// Uitlegtekst onder de titel: op de telefoon ingeklapt achter een knopje "Uitleg", zodat er meer ruimte is
document.querySelectorAll(".dialoog-subkop").forEach((uitleg, i) => {
    uitleg.id ||= `uitleg-${i}`;
    const knop = document.createElement("button");
    knop.type = "button";
    knop.className = "uitleg-knop";
    knop.setAttribute("aria-expanded", "false");
    knop.setAttribute("aria-controls", uitleg.id);
    knop.innerHTML = '<span aria-hidden="true">ⓘ</span> <span>Uitleg</span>';
    knop.addEventListener("click", () => {
        const open = knop.getAttribute("aria-expanded") !== "true";
        knop.setAttribute("aria-expanded", open);
        uitleg.classList.toggle("open", open);
    });
    uitleg.before(knop);
});

// Toetsenbord open? Dan is alleen het bovenste deel van het scherm zichtbaar (visualViewport).
// We geven de kaart precies die hoogte, zodat je kunt blijven scrollen naar het volgende veld.
if (window.visualViewport) {
    const pasAanToetsenbord = () => {
        const vv = visualViewport;
        // Ingezoomd met twee vingers maakt het zichtbare deel ook kleiner: dat telt niet als toetsenbord
        const open = innerHeight - vv.height > 120 && Math.abs(vv.scale - 1) < 0.05;
        const root = document.documentElement;
        root.classList.toggle("toetsenbord-open", open);
        root.style.setProperty("--zicht-hoogte", `${vv.height}px`);
        root.style.setProperty("--zicht-top", `${vv.offsetTop}px`);
    };
    visualViewport.addEventListener("resize", pasAanToetsenbord);
    visualViewport.addEventListener("scroll", pasAanToetsenbord);
    pasAanToetsenbord();
}

// ---------- Kaart ----------

const map = L.map("map", {
    zoomControl: false,
    maxBounds: NEDERLAND_GRENZEN,
    maxBoundsViscosity: 1.0, // niet buiten Nederland kunnen slepen
    minZoom: 7,
}).setView(AMSTERDAM, 12);
L.control.zoom({ position: "topright", zoomInTitle: "Inzoomen", zoomOutTitle: "Uitzoomen" }).addTo(map);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bijdragers',
}).addTo(map);

L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

const meldingLaag = L.layerGroup().addTo(map);

// ---------- Opslag (voorlopig alleen in deze browser) ----------
// Obstakels (met foto's) staan in IndexedDB: localStorage is maar ~5 MB en raakt met een paar foto's vol,
// waardoor nieuwe obstakels niet meer opgeslagen konden worden. Oude gegevens uit localStorage gaan er één keer naartoe.

let meldingenInLocalStorage = false; // alleen als IndexedDB niet werkt

async function laadMeldingen() {
    try {
        const opgeslagen = await dataActie("gegevens", "readonly", (s) => s.get("meldingen"));
        if (Array.isArray(opgeslagen)) return opgeslagen;
    } catch (err) {
        console.warn("IndexedDB werkt niet, obstakels blijven in localStorage", err);
        meldingenInLocalStorage = true;
    }
    let lijst;
    try {
        lijst = zetOudeMeldingenOm(JSON.parse(localStorage.getItem(OPSLAG_SLEUTEL)) || []);
    } catch {
        return [];
    }
    if (!meldingenInLocalStorage && lijst.length) {
        try {
            await dataActie("gegevens", "readwrite", (s) => s.put(lijst, "meldingen"));
            localStorage.removeItem(OPSLAG_SLEUTEL); // ruimte vrijmaken; alles staat nu in IndexedDB
        } catch (err) {
            console.warn("Overzetten naar IndexedDB mislukt", err);
            meldingenInLocalStorage = true;
        }
    }
    return lijst;
}

/** Meldingen van vóór de obstakelkaart omzetten (titel/ernst/datums → obstakelvelden). */
function zetOudeMeldingenOm(lijst) {
    let volgende = Math.max(0, ...lijst.map((m) => Number(m.nr) || 0)) + 1;
    return lijst.map((m) => {
        if (m.wat !== undefined) return m;
        return {
            id: m.id,
            nr: volgende++,
            wat: m.titel || "",
            locatie: m.adres || "",
            duur: m.eind ? "tijdelijk" : "permanent",
            waarom: m.omschrijving || "",
            impact: { laag: 2, middel: 3, hoog: 5 }[m.ernst] || 3,
            oplossing: m.omleiding || "",
            fotos: m.fotos || [],
            lat: m.lat,
            lng: m.lng,
            adres: m.adres || null,
            aangemaakt: m.aangemaakt || m.start,
            bijgewerkt: m.bijgewerkt,
        };
    });
}

/** Bewaart alle obstakels; geeft false als het niet lukte. */
async function bewaarMeldingen() {
    if (!meldingenGeladen) return false; // anders overschrijven we de opgeslagen obstakels met een lege lijst
    try {
        if (meldingenInLocalStorage) localStorage.setItem(OPSLAG_SLEUTEL, JSON.stringify(meldingen));
        else await dataActie("gegevens", "readwrite", (s) => s.put(meldingen, "meldingen"));
        return true;
    } catch (err) {
        console.warn("Opslaan mislukt", err);
        return false;
    }
}

let meldingen = []; // wordt bij het starten geladen (zie onderaan)
let meldingenGeladen = false;

// ---------- Hulpfuncties ----------

const HTML_TEKENS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** fetch, maar geeft na `ms` milliseconden op (met een duidelijke fout). */
async function fetchMetTimeout(url, ms, opties = {}) {
    const stop = new AbortController();
    const klok = setTimeout(() => stop.abort(), ms);
    try {
        return await fetch(url, { ...opties, signal: stop.signal });
    } catch (err) {
        if (err.name === "AbortError") throw Object.assign(new Error("timeout"), { timeout: true });
        throw err;
    } finally {
        clearTimeout(klok);
    }
}

function escapeHtml(tekst = "") {
    return String(tekst).replace(/[&<>"']/g, (c) => HTML_TEKENS[c]);
}

function formatDatum(iso) {
    if (!iso) return "onbekend";
    return new Date(iso).toLocaleString(taalLocale(), { dateStyle: "medium", timeStyle: "short" });
}

// ---------- Opname: foto (eigen camera) en geluidsopnames per plek ----------

const nieuwId = () => crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** Haalt de fotovelden uit een formulier (FormData-object). */
function opnameGegevens(data) {
    return {
        fotoGemaakt: !!data.fotoGemaakt,
        fotoNr: (data.fotoNr || "").trim(),
    };
}

/** Korte tekst, bijv. "Foto nr. 12 · 2 geluidsopnames". */
function opnameTekst(m) {
    const delen = [];
    if (m.fotoGemaakt || m.fotoNr) delen.push(m.fotoNr ? t("Foto nr. {nr}", { nr: m.fotoNr }) : t("Foto gemaakt"));
    const n = m.geluiden?.length || 0;
    if (n) delen.push(t(n === 1 ? "{n} geluidsopname" : "{n} geluidsopnames", { n }));
    else if (m.geluid || m.geluidTijd) delen.push(m.geluidTijd ? t("Geluid om {tijd}", { tijd: m.geluidTijd }) : t("Geluid opgenomen")); // oude meldingen
    return delen.join(" · ");
}

const formatOpnameDuur = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
const tijdLabel = (iso) => new Date(iso).toLocaleTimeString(taalLocale(), { hour: "2-digit", minute: "2-digit" });

// Geluid staat in IndexedDB: localStorage is te klein (en kan alleen tekst bewaren).
// Een melding/opdracht bewaart alleen { id, tijd, duur } per opname.
// Dezelfde database bewaart sinds versie 2 ook de obstakels (store "gegevens").
let dbBelofte = null;
function opslagDb() {
    dbBelofte ??= new Promise((resolve, reject) => {
        const verzoek = indexedDB.open("nwo-beat-geluid", 2);
        verzoek.onupgradeneeded = () => {
            const db = verzoek.result;
            if (!db.objectStoreNames.contains("opnames")) db.createObjectStore("opnames");
            if (!db.objectStoreNames.contains("gegevens")) db.createObjectStore("gegevens");
        };
        verzoek.onsuccess = () => resolve(verzoek.result);
        verzoek.onerror = () => reject(verzoek.error);
    });
    return dbBelofte;
}

async function dataActie(store, modus, actie) {
    const db = await opslagDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, modus);
        const verzoek = actie(tx.objectStore(store));
        tx.oncomplete = () => resolve(verzoek?.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
    });
}

const geluidActie = (modus, actie) => dataActie("opnames", modus, actie);

const bewaarGeluid = (id, blob) => geluidActie("readwrite", (opslag) => opslag.put(blob, id));
const haalGeluid = (id) => geluidActie("readonly", (opslag) => opslag.get(id));
function wisGeluiden(ids = []) {
    if (!ids.length) return Promise.resolve();
    return geluidActie("readwrite", (opslag) => void ids.forEach((id) => opslag.delete(id))).catch(() => {});
}

/**
 * Zet een opname in een audiospeler. Opnames uit Chrome/Edge (webm) hebben geen lengte in het bestand,
 * waardoor de speler op 0:00 blijft staan en niet goed afspeelt. Door één keer naar het einde te springen
 * rekent de browser de lengte uit; daarna gaat de speler terug naar het begin.
 */
function zetGeluidBron(audio, url) {
    audio.addEventListener(
        "loadedmetadata",
        () => {
            if (audio.duration !== Infinity && !Number.isNaN(audio.duration)) return;
            const terug = () => {
                audio.removeEventListener("timeupdate", terug);
                audio.currentTime = 0;
            };
            audio.addEventListener("timeupdate", terug);
            audio.currentTime = 1e101;
        },
        { once: true }
    );
    audio.preload = "metadata";
    audio.src = url;
}

function opnameFout() {
    if (!window.isSecureContext) {
        return "Opnemen werkt alleen via een beveiligde verbinding (https of localhost). Via een http://192.168…-adres blokkeert de browser de microfoon.";
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return "Deze browser kan geen geluid opnemen. Probeer Chrome, Edge of Safari.";
    return null;
}

/**
 * Opnameknop + lijst met opnames in een kaart (obstakel- of opdrachtkaart).
 * Nieuwe opnames worden pas definitief als de kaart wordt opgeslagen (commit);
 * sluit je de kaart zonder opslaan, dan worden ze weer verwijderd (afsluiten).
 */
function maakOpnameBlok(blok) {
    const knop = blok.querySelector("[data-opname-knop]");
    const knopTekst = knop.querySelector(".opname-knop-tekst");
    const lijst = blok.querySelector(".opname-lijst");

    let opnames = []; // { id, tijd, duur }
    let nieuw = new Set(); // ids die sinds het openen zijn opgenomen
    let teWissen = []; // bestaande opnames die bij opslaan weg moeten
    let recorder = null;
    let stream = null;
    let stukjes = [];
    let begin = 0;
    let klok = null;
    let verwerp = false;
    let naStop = null;
    let stopBelofte = null;
    let urls = [];

    const neemtOp = () => recorder?.state === "recording";

    function werkKnopBij() {
        const bezig = neemtOp();
        blok.classList.toggle("neemt-op", bezig);
        knop.setAttribute("aria-pressed", bezig);
        knop.disabled = !!recorder && !bezig; // even bezig met bewaren
        knopTekst.textContent = bezig
            ? t("Stop opname · {duur}", { duur: formatOpnameDuur(Math.floor((Date.now() - begin) / 1000)) })
            : opnames.length ? "Nieuwe opname" : "Start opname";
    }

    function render() {
        urls.forEach((u) => URL.revokeObjectURL(u));
        urls = [];
        lijst.innerHTML = opnames
            .map(
                (o, i) => `
                <li data-id="${o.id}">
                    <span class="opname-label">${t("Opname {n}", { n: i + 1 })} <small>${tijdLabel(o.tijd)} · ${formatOpnameDuur(o.duur)}</small></span>
                    <audio controls preload="metadata"></audio>
                    <button type="button" class="opname-wis" data-wis="${o.id}" aria-label="${t("Opname {n} verwijderen", { n: i + 1 })}" title="Verwijderen">🗑️</button>
                </li>`
            )
            .join("");
        lijst.querySelectorAll("li").forEach(async (li) => {
            const blob = await haalGeluid(li.dataset.id).catch(() => null);
            const audio = li.querySelector("audio");
            if (!audio.isConnected) return;
            if (!blob) {
                audio.outerHTML = '<small class="opname-weg">Niet gevonden in deze browser</small>';
                return;
            }
            const url = URL.createObjectURL(blob);
            urls.push(url);
            zetGeluidBron(audio, url);
        });
        werkKnopBij();
    }

    async function start() {
        const fout = opnameFout();
        if (fout) return toast(fout, "fout", 9000);
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (err) {
            toast(
                err.name === "NotAllowedError"
                    ? "Geen toegang tot de microfoon. Tik op het slotje in de adresbalk en zet Microfoon op Toestaan."
                    : "De microfoon kon niet starten. Wordt hij door een andere app gebruikt?",
                "fout",
                9000
            );
            return;
        }
        stukjes = [];
        verwerp = false;
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => e.data.size && stukjes.push(e.data);
        recorder.onstop = naOpname;
        // Zonder tijdsplitsing: Safari maakt anders een opname in losse stukjes die niet afspeelt (blijft op 0:00)
        recorder.start();
        begin = Date.now();
        klok = setInterval(werkKnopBij, 500);
        werkKnopBij();
    }

    async function naOpname() {
        clearInterval(klok);
        stream?.getTracks().forEach((t) => t.stop());
        stream = null;
        const blob = new Blob(stukjes, { type: recorder.mimeType || "audio/webm" });
        const duur = Math.max(1, Math.round((Date.now() - begin) / 1000));
        const tijd = new Date(begin).toISOString();
        stukjes = [];
        if (!verwerp && blob.size) {
            const id = nieuwId();
            try {
                await bewaarGeluid(id, blob);
                nieuw.add(id);
                opnames.push({ id, tijd, duur });
                blok.dispatchEvent(new Event("input", { bubbles: true })); // kaart is gewijzigd
            } catch (err) {
                console.warn("Opname bewaren mislukt", err);
                toast("De opname kon niet bewaard worden: de opslag van deze browser is vol.", "fout", 8000);
            }
        }
        recorder = null;
        render();
        naStop?.();
        naStop = stopBelofte = null;
    }

    /** Stopt een lopende opname en wacht tot hij bewaard is. */
    function stop() {
        if (!recorder) return Promise.resolve();
        stopBelofte ??= new Promise((resolve) => {
            naStop = resolve;
            if (neemtOp()) recorder.stop();
        });
        return stopBelofte;
    }

    knop.addEventListener("click", () => (neemtOp() ? stop() : start()));

    lijst.addEventListener("click", async (e) => {
        const wis = e.target.closest("[data-wis]");
        if (!wis) return;
        const ja = await bevestig({
            titel: "Opname verwijderen?",
            tekst: "Deze geluidsopname wordt verwijderd.",
            okTekst: "Ja, verwijderen",
            icoon: "🗑️",
            gevaar: true,
        });
        if (!ja) return;
        const id = wis.dataset.wis;
        opnames = opnames.filter((o) => o.id !== id);
        if (nieuw.delete(id)) wisGeluiden([id]);
        else teWissen.push(id);
        blok.dispatchEvent(new Event("input", { bubbles: true }));
        render();
    });

    return {
        /** Bij het openen van de kaart: de opnames die er al bij horen. */
        laad(bestaand = []) {
            opnames = bestaand.map((o) => ({ ...o }));
            nieuw = new Set();
            teWissen = [];
            render();
        },
        stop,
        lijst: () => opnames.map((o) => ({ ...o })),
        /** Iets opgenomen of aan het opnemen dat nog niet is opgeslagen? */
        heeftNieuw: () => !!recorder || nieuw.size > 0,
        /** Na het opslaan van de kaart: verwijderde opnames echt weggooien. */
        commit() {
            wisGeluiden(teWissen);
            nieuw = new Set();
            teWissen = [];
        },
        /** Kaart gesloten: lopende opname stoppen en niet-opgeslagen opnames weggooien. */
        afsluiten() {
            if (recorder) {
                verwerp = true;
                stop();
            }
            wisGeluiden([...nieuw]);
            nieuw = new Set();
            urls.forEach((u) => URL.revokeObjectURL(u));
            urls = [];
        },
    };
}

/** Geluidsspelers in een kaart-popup; het geluid wordt pas bij openen geladen. */
function geluidenHtml(m) {
    if (!m.geluiden?.length) return "";
    const spelers = m.geluiden
        .map((g, i) => `<li><span>${t("Opname {n}", { n: i + 1 })} <small>${tijdLabel(g.tijd)} · ${formatOpnameDuur(g.duur)}</small></span><audio controls preload="none" data-geluid="${g.id}"></audio></li>`)
        .join("");
    return `<ol class="popup-geluiden">${spelers}</ol>`;
}

function maakIcoon(m) {
    const klassen = ["marker", m.duur === "tijdelijk" ? "marker-tijdelijk" : "", m.impact >= 5 ? "marker-puls" : ""];
    return L.divIcon({
        className: "",
        html: `<div class="${klassen.filter(Boolean).join(" ")}" style="--kleur:${impactVan(m).kleur}"><span>${m.nr ?? "?"}</span></div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -38],
    });
}

function popupHtml(m) {
    const impact = impactVan(m);
    const regel = (label, waarde) => (waarde ? `<dt>${label}</dt><dd>${escapeHtml(waarde)}</dd>` : "");
    return `
        <div class="popup">
            <div class="popup-kop" style="--kleur:${impact.kleur}">
                <span class="popup-icoon">${impact.emoji}</span>
                <div>
                    <p class="popup-type">${escapeHtml(t("Obstakel nr. {nr}", { nr: m.nr ?? "?" }))}</p>
                    <h3>${escapeHtml(m.wat)}</h3>
                </div>
            </div>
            <div class="popup-badges">
                <span class="badge" style="background:${impact.kleur}">Impact ${m.impact}/5</span>
                ${m.duur ? `<span class="badge badge-${m.duur}">${DUUR_LABEL[m.duur]}</span>` : ""}
            </div>
            ${fotosHtml(m)}
            ${geluidenHtml(m)}
            <dl>
                ${regel("Locatie", m.locatie || m.adres)}
                ${regel("Waarom", m.waarom)}
                ${regel("Oplossing", m.oplossing)}
                ${regel("Opname", opnameTekst(m))}
                ${regel("Gemeld", m.aangemaakt ? formatDatum(m.aangemaakt) : "")}
            </dl>
            <div class="popup-knoppen">
                <button class="btn btn-klein btn-licht" data-actie="route" data-id="${m.id}">Route</button>
                <button class="btn btn-klein btn-licht" data-actie="bewerk" data-id="${m.id}">Bewerken</button>
                <button class="btn btn-klein btn-gevaar" data-actie="verwijder" data-id="${m.id}">Verwijderen</button>
            </div>
        </div>`;
}

function fotosHtml(m) {
    if (!m.fotos?.length) return "";
    const fotos = m.fotos
        .map((src, i) => `<img src="${src}" alt="${t("Foto {n}", { n: i + 1 })}" data-foto="${m.id}" data-index="${i}">`)
        .join("");
    return `<div class="popup-fotos">${fotos}</div>`;
}

// ---------- Foto's ----------

// Teken een afbeelding/video-frame verkleind op een canvas en geef een JPEG data-URL terug
function naarVerkleindeFoto(bron, breedte, hoogte) {
    const schaal = Math.min(1, FOTO_MAX_PIXELS / Math.max(breedte, hoogte));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(breedte * schaal);
    canvas.height = Math.round(hoogte * schaal);
    canvas.getContext("2d").drawImage(bron, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", FOTO_KWALITEIT);
}

// Verklein een fotobestand en geef hem terug als JPEG data-URL
function verkleinFoto(bestand) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(bestand);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(naarVerkleindeFoto(img, img.width, img.height));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(t('Kan "{naam}" niet lezen als afbeelding.', { naam: bestand.name })));
        };
        img.src = url;
    });
}

let huidigeFotos = []; // foto's in het geopende formulier

const fotoInput = document.getElementById("veld-fotos");
const cameraInput = document.getElementById("veld-camera");
const fotoPreview = document.getElementById("foto-preview");
document.getElementById("max-fotos").textContent = MAX_FOTOS;

function renderFotoPreview() {
    fotoPreview.innerHTML = huidigeFotos
        .map(
            (src, i) => `
            <div class="foto-thumb">
                <img src="${src}" alt="${t("Foto {n}", { n: i + 1 })}">
                <button type="button" class="foto-verwijder" data-index="${i}" aria-label="Foto verwijderen">✕</button>
            </div>`
        )
        .join("");
    document.getElementById("foto-knoppen").hidden = huidigeFotos.length >= MAX_FOTOS;
    formGewijzigd = true; // wordt bij openen van het formulier weer op false gezet
}

async function voegBestandenToe(input) {
    const bestanden = [...input.files];
    input.value = "";
    const ruimte = MAX_FOTOS - huidigeFotos.length;
    if (bestanden.length > ruimte) {
        toast(t("Je kunt maximaal {max} foto's toevoegen. Alleen de eerste {n} zijn gebruikt.", { max: MAX_FOTOS, n: ruimte }), "info");
    }
    for (const bestand of bestanden.slice(0, ruimte)) {
        try {
            huidigeFotos.push(await verkleinFoto(bestand));
        } catch (err) {
            toast(err.message, "fout");
        }
    }
    renderFotoPreview();
}

fotoInput.addEventListener("change", () => voegBestandenToe(fotoInput));
cameraInput.addEventListener("change", () => voegBestandenToe(cameraInput));

// ---------- Camera ----------

const cameraDialoog = document.getElementById("camera-dialoog");
const cameraVideo = document.getElementById("camera-video");
const btnWissel = document.getElementById("btn-camera-wissel");
let cameraStream = null;
let cameraRichting = "environment"; // achtercamera; "user" = voorcamera

// Op telefoons/tablets is de eigen camera-app het fijnst; op computers de webcam in de browser
const isTouchApparaat = matchMedia("(pointer: coarse)").matches;

async function startCamera() {
    stopCamera();
    cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: cameraRichting }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
    });
    cameraVideo.srcObject = cameraStream;
}

function stopCamera() {
    cameraStream?.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    cameraVideo.srcObject = null;
}

document.getElementById("btn-camera").addEventListener("click", async () => {
    if (isTouchApparaat || !navigator.mediaDevices?.getUserMedia) {
        cameraInput.click();
        return;
    }
    try {
        await startCamera();
        const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        btnWissel.hidden = cameras.length < 2;
        cameraDialoog.showModal();
    } catch (err) {
        console.error(err);
        const geweigerd = err.name === "NotAllowedError";
        toast(
            geweigerd
                ? "Geen toegang tot de camera. Geef toestemming in je browser (icoon links in de adresbalk) en probeer opnieuw."
                : "Er is geen camera gevonden of de camera is in gebruik. Je kunt wel een foto uploaden.",
            "fout",
            8000
        );
    }
});

document.getElementById("btn-camera-foto").addEventListener("click", () => {
    if (!cameraVideo.videoWidth) return; // camera nog niet klaar
    huidigeFotos.push(naarVerkleindeFoto(cameraVideo, cameraVideo.videoWidth, cameraVideo.videoHeight));
    renderFotoPreview();
    cameraDialoog.close();
});

btnWissel.addEventListener("click", async () => {
    cameraRichting = cameraRichting === "environment" ? "user" : "environment";
    try {
        await startCamera();
    } catch (err) {
        console.error(err);
    }
});

document.getElementById("btn-camera-annuleer").addEventListener("click", () => cameraDialoog.close());
// Camera altijd uitzetten als het venster sluit (ook via Escape)
cameraDialoog.addEventListener("close", stopCamera);

fotoPreview.addEventListener("click", (e) => {
    const knop = e.target.closest(".foto-verwijder");
    if (!knop) return;
    huidigeFotos.splice(Number(knop.dataset.index), 1);
    renderFotoPreview();
});

// Vergrote weergave
const lightbox = document.getElementById("lightbox");
function toonFoto(src) {
    document.getElementById("lightbox-img").src = src;
    lightbox.showModal();
}
lightbox.addEventListener("click", () => lightbox.close());

/** Zet de opnames in de spelers (<audio data-geluid="id">) binnen een element. */
function laadGeluidspelers(houder) {
    houder?.querySelectorAll("audio[data-geluid]").forEach(async (audio) => {
        const blob = await haalGeluid(audio.dataset.geluid).catch(() => null);
        if (!audio.isConnected) return;
        if (blob) zetGeluidBron(audio, URL.createObjectURL(blob));
        else audio.outerHTML = '<small class="opname-weg">Niet gevonden in deze browser</small>';
    });
}

// Op mobiel: tijdens een open popup het paneel en de zwevende knoppen verbergen,
// en de kaart zo verschuiven dat de popup onder de topbar past.
// Daarna pas het geluid laden: popup.update() bouwt de inhoud opnieuw op, waardoor spelers die
// eerder gevuld waren leeg terugkwamen (geluid was dan alleen via "Bewerken" te beluisteren).
const isMobiel = () => matchMedia("(max-width: 760px)").matches;
map.on("popupopen", (e) => {
    if (isMobiel()) {
        document.body.classList.add("popup-open");
        const onderkantTopbar = document.querySelector(".topbar").getBoundingClientRect().bottom;
        e.popup.options.autoPanPaddingTopLeft = L.point(12, onderkantTopbar + 12);
        e.popup.options.autoPanPaddingBottomRight = L.point(12, 16);
        e.popup.update(); // opnieuw schuiven met de nieuwe marges
    }
    laadGeluidspelers(e.popup.getElement());
});
map.on("popupclose", (e) => {
    e.popup.getElement()?.querySelectorAll("audio[src^='blob:']").forEach((a) => URL.revokeObjectURL(a.src));
});
map.on("popupclose", () => document.body.classList.remove("popup-open"));

// ---------- Filters ----------

// Impact-keuze (1 t/m 5) in het formulier
const impactLabel = (n) => `Impact ${n}${IMPACT_UITLEG[n] ? `: ${t(IMPACT_UITLEG[n])}` : ""}`;
document.getElementById("impact-keuze").innerHTML = Object.entries(IMPACT)
    .map(
        ([n, i]) => `
        <label class="impact-optie" style="--e:${i.kleur}">
            <input type="radio" name="impact" value="${n}" aria-label="${impactLabel(n)}">
            <span><span class="impact-emoji">${i.emoji}</span><b>${n}</b></span>
        </label>`
    )
    .join("");

function actieveDuren() {
    return [...document.querySelectorAll('.filters input[name="duur"]:checked')].map((el) => el.value);
}

document.querySelector(".filters").addEventListener("change", render);

// ---------- Weergave ----------

const markers = new Map(); // id -> marker

function render() {
    meldingLaag.clearLayers();
    markers.clear();

    // Bij een geopende afgeronde route alleen de obstakels van die route; anders alles volgens de filters
    const duren = actieveDuren();
    const zichtbaar = (getoondeWandeling ? obstakelsVan(getoondeWandeling) : meldingen)
        .filter((m) => getoondeWandeling || duren.includes(m.duur || "onbekend")) // niets gekozen telt als onbekend
        .sort((a, b) => (Number(a.nr) || 0) - (Number(b.nr) || 0));

    for (const m of zichtbaar) {
        const marker = L.marker([m.lat, m.lng], { icon: maakIcoon(m), title: t("Obstakel {nr}: {wat}", { nr: m.nr, wat: m.wat }) })
            .bindPopup(popupHtml(m), { maxWidth: 300 })
            .addTo(meldingLaag);
        markers.set(m.id, marker);
    }

    routeBlokkadesBijwerken();
}

// ---------- Obstakel melden / bewerken (de obstakelkaart) ----------

const dialoog = document.getElementById("dialoog");
const form = document.getElementById("melding-form");
const plaatsHint = document.getElementById("plaats-hint");
const meldingOpname = maakOpnameBlok(dialoog.querySelector("[data-opname]"));

let bewerkId = null;
let gekozenLocatie = null;
let gekozenAdres = null; // adres bij gekozenLocatie, zodra het gevonden is

/** Adres bij een punt (OpenStreetMap), bijv. "Damrak 12, Amsterdam". Geeft null als het niet lukt. */
async function adresBij(punt) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&lat=${punt.lat}&lon=${punt.lng}`;
        const antwoord = await fetchMetTimeout(url, 6_000, { headers: { "Accept-Language": taal } });
        const { address: a = {} } = await antwoord.json();
        const weg = a.road || a.pedestrian || a.cycleway || a.footway || a.path || a.square;
        const plaats = a.city || a.town || a.village || a.municipality;
        const straat = weg ? [weg, a.house_number].filter(Boolean).join(" ") : a.neighbourhood || a.suburb;
        return straat ? [straat, plaats].filter(Boolean).join(", ") : null;
    } catch {
        return null;
    }
}

/** Vult het locatieveld met het adres (als het nog leeg is); zoekt het adres zo nodig op. */
async function vulLocatieAdres(latlng, bekendAdres = null) {
    const veld = form.elements.locatie;
    gekozenAdres = bekendAdres;
    if (bekendAdres) return;
    veld.placeholder = "Adres zoeken…";
    const adres = await adresBij(latlng);
    if (gekozenLocatie !== latlng) return; // intussen een andere plek gekozen
    gekozenAdres = adres;
    veld.placeholder = "Bijv. bij de ingang van het station";
    if (adres && !veld.value.trim()) veld.value = adres;
}

/** Eerstvolgende vrije obstakelnummer. */
const volgendNr = () => Math.max(0, ...meldingen.map((m) => Number(m.nr) || 0)) + 1;

let plaatsModus = false;

function openFormulier(latlng, melding = null) {
    form.reset();
    bewerkId = melding ? melding.id : null;
    gekozenLocatie = latlng;

    if (melding) {
        for (const [veld, waarde] of Object.entries(melding)) {
            const el = form.elements[veld];
            if (!el || waarde == null) continue;
            if (el.type === "checkbox") el.checked = !!waarde;
            else el.value = waarde;
        }
    } else {
        form.elements.nr.value = volgendNr();
    }
    vulLocatieAdres(latlng, melding?.adres);

    huidigeFotos = melding?.fotos ? [...melding.fotos] : [];
    renderFotoPreview();
    meldingOpname.laad(melding?.geluiden || []);

    wisFouten();
    formGewijzigd = false;

    map.closePopup();
    dialoog.showModal();
    dialoog.querySelector(".dialoog-inhoud").scrollTop = 0;
}

// ---------- Eigen formuliercontrole (i.p.v. Chrome-ballonnetjes) ----------

let formGewijzigd = false;

function wisFouten() {
    form.querySelectorAll(".veld-fout").forEach((el) => el.remove());
    form.querySelectorAll(".ongeldig").forEach((el) => el.classList.remove("ongeldig"));
}

function toonVeldFout(veld, tekst) {
    // Bij radioknoppen/tegels de hele groep markeren, anders het veld zelf
    const houder = veld.closest(".impact-keuze, .duur-keuze") || veld.closest(".dicteer-veld") || veld;
    houder.classList.add("ongeldig");
    const fout = document.createElement("p");
    fout.className = "veld-fout";
    fout.textContent = tekst;
    houder.insertAdjacentElement("afterend", fout);
    return houder;
}

function controleerFormulier(data) {
    wisFouten();
    const fouten = [];
    if (!data.wat?.trim()) fouten.push([form.elements.wat, "Beschrijf kort wat het obstakel is."]);
    if (!data.impact) fouten.push([form.querySelector('input[name="impact"]'), "Kies hoeveel last je ervan hebt."]);

    fouten.forEach(([veld, tekst]) => toonVeldFout(veld, tekst));
    if (fouten.length) {
        const eerste = form.querySelector(".ongeldig");
        eerste.scrollIntoView({ behavior: "smooth", block: "center" });
        // Schudden als visuele hint
        eerste.classList.remove("schud");
        void eerste.offsetWidth;
        eerste.classList.add("schud");
        if (fouten[0][0].type !== "radio") fouten[0][0].focus({ preventScroll: true });
    }
    return fouten.length === 0;
}

// Foutmelding weghalen zodra je het veld aanpast; bijhouden of er iets gewijzigd is
form.addEventListener("input", (e) => {
    formGewijzigd = true;
    const houder = e.target.closest(".ongeldig") || (e.target.classList.contains("ongeldig") && e.target);
    if (houder) {
        houder.classList.remove("ongeldig");
        if (houder.nextElementSibling?.classList.contains("veld-fout")) houder.nextElementSibling.remove();
    }
});

// Sluiten met niet-opgeslagen wijzigingen: eerst vragen
async function probeerFormulierTeSluiten() {
    if (formGewijzigd || meldingOpname.heeftNieuw()) {
        const weggooien = await bevestig({
            titel: "Wijzigingen weggooien?",
            tekst: "Je hebt dingen ingevuld die nog niet zijn opgeslagen.",
            okTekst: "Weggooien",
            annuleerTekst: "Verder invullen",
            icoon: "📝",
            gevaar: true,
        });
        if (!weggooien) return;
    }
    dialoog.close();
}

// Escape in het formulier
dialoog.addEventListener("cancel", (e) => {
    e.preventDefault();
    probeerFormulierTeSluiten();
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await meldingOpname.stop(); // lopende opname eerst afronden
    const data = Object.fromEntries(new FormData(form));
    if (!controleerFormulier(data)) return;

    const nu = new Date().toISOString();
    const melding = {
        // randomUUID bestaat alleen op https/localhost; op je telefoon via http://192.168… niet
        id: bewerkId || crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
        nr: Number(data.nr) || volgendNr(),
        wat: data.wat.trim(),
        locatie: data.locatie.trim(),
        duur: data.duur || null,
        waarom: data.waarom.trim(),
        impact: Number(data.impact),
        oplossing: data.oplossing.trim(),
        lat: gekozenLocatie.lat,
        lng: gekozenLocatie.lng,
        adres: gekozenAdres,
        fotos: [...huidigeFotos],
        geluiden: meldingOpname.lijst(),
        ...opnameGegevens(data),
        bijgewerkt: nu,
    };

    const vorige = meldingen;
    if (bewerkId) {
        meldingen = meldingen.map((m) => (m.id === bewerkId ? { ...m, ...melding } : m));
    } else {
        // Tijdens een wandeling hoort het obstakel bij die wandeling (zie Afgeronde routes)
        // (of bij de afgeronde route die openstaat, als je achteraf nog een obstakel toevoegt)
        const bij = actieveWandeling || getoondeWandeling;
        meldingen = [...meldingen, { ...melding, aangemaakt: nu, ...(bij && { wandelingId: bij.id }) }];
    }

    if (!(await bewaarMeldingen())) {
        meldingen = vorige;
        toast("Opslaan mislukt: de opslag in deze browser is vol. Verwijder een paar foto's of oude obstakels en probeer het opnieuw.", "fout", 8000);
        return;
    }

    meldingOpname.commit();
    dialoog.close();
    render();
    // Vanuit het nagesprek bewerkt: de kaart erachter laten zoals hij is
    if (!nagesprekDialoog.open) markers.get(melding.id)?.openPopup();
    toast(bewerkId ? "Obstakel bijgewerkt" : "Obstakel opgeslagen — bedankt!", "succes", 3000);
});

document.getElementById("btn-annuleer").addEventListener("click", probeerFormulierTeSluiten);
document.getElementById("btn-sluit").addEventListener("click", probeerFormulierTeSluiten);

// ---------- Inspreken (spraak naar tekst) ----------
// Gebruikt de spraakherkenning van de browser (Chrome, Edge, Safari). Firefox ondersteunt dit niet.

const Spraakherkenning = window.SpeechRecognition || window.webkitSpeechRecognition;
// Statusregel van de kaart waarin nu wordt ingesproken (elke kaart heeft er een)
let dicteerStatus = document.getElementById("dicteer-status");
let dicteerTekst = document.getElementById("dicteer-tekst");
let herkenning = null;
let actieveMicKnop = null;

function toonDicteerStatus(tekst, isFout = false) {
    dicteerTekst.textContent = tekst;
    dicteerStatus.classList.toggle("fout", isFout);
    dicteerStatus.hidden = false;
}

function stopDicteren() {
    herkenning?.stop();
}

// Omgevingen waarin spraakherkenning wel "bestaat" maar niet werkt
function dicteerProbleem() {
    if (location.protocol === "file:") {
        return "Inspreken werkt niet als je het bestand direct opent. Start de site via Live Server (http://localhost of 127.0.0.1).";
    }
    if (/Electron|Code\//.test(navigator.userAgent)) {
        return "Inspreken werkt niet in de ingebouwde browser van VS Code. Open de site in Chrome of Edge.";
    }
    if (navigator.brave) {
        return "Brave ondersteunt inspreken niet. Gebruik Chrome, Edge of Safari.";
    }
    return null;
}

function startDicteren(knop) {
    const probleem = dicteerProbleem();
    if (probleem) {
        dicteerStatus = knop.closest("form").querySelector(".dicteer-status");
        dicteerTekst = dicteerStatus.querySelector(".dicteer-tekst");
        toonDicteerStatus(probleem, true);
        return;
    }

    const kaartForm = knop.closest("form");
    dicteerStatus = kaartForm.querySelector(".dicteer-status");
    dicteerTekst = dicteerStatus.querySelector(".dicteer-tekst");
    const veld = kaartForm.elements[knop.dataset.dicteer];
    const isTitel = veld.tagName === "INPUT";
    // Bestaande tekst bewaren; ingesproken tekst komt erachter
    const begintekst = veld.value.trim() ? veld.value.trimEnd() + " " : "";
    let definitief = "";

    const r = new Spraakherkenning();
    herkenning = r;
    r.lang = spraakTaal();
    r.continuous = !isTitel; // titel: één zin, omschrijving: blijft luisteren
    r.interimResults = true;

    let foutGetoond = false;
    let ietsGehoord = false;

    // Tussenstappen tonen, zodat je ziet waar het blijft hangen
    r.onstart = () => toonDicteerStatus("Microfoon wordt gestart…");
    r.onaudiostart = () => toonDicteerStatus("Ik luister… praat maar. Tik nog eens op de microfoon om te stoppen.");
    r.onspeechstart = () => toonDicteerStatus("Ik hoor je! Even verwerken…");

    r.onresult = (e) => {
        ietsGehoord = true;
        toonDicteerStatus("Ik luister… tik op de microfoon om te stoppen.");
        let tussentijds = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
            const tekst = e.results[i][0].transcript;
            if (e.results[i].isFinal) definitief += tekst;
            else tussentijds += tekst;
        }
        let nieuw = begintekst + definitief + tussentijds;
        // Eerste letter als hoofdletter
        nieuw = nieuw.charAt(0).toUpperCase() + nieuw.slice(1);
        veld.value = isTitel ? nieuw.slice(0, veld.maxLength) : nieuw;
        veld.scrollTop = veld.scrollHeight;
    };

    r.onerror = (e) => {
        console.warn("Spraakherkenning fout:", e.error, e.message);
        if (e.error === "aborted") return; // zelf gestopt
        const teksten = {
            "not-allowed": "Geen toegang tot de microfoon. Klik op het slotje links in de adresbalk, zet Microfoon op 'Toestaan' en probeer opnieuw.",
            "service-not-allowed": "Spraakherkenning is geblokkeerd in deze browser. Probeer Chrome.",
            "audio-capture": "Er is geen microfoon gevonden. Controleer of je microfoon is aangesloten en geselecteerd.",
            network: "De spraakdienst is niet bereikbaar. Controleer je internetverbinding (of probeer Chrome).",
            "no-speech": "Ik heb niets gehoord. Staat de goede microfoon aan? (Chrome: slotje in de adresbalk → Site-instellingen → Microfoon)",
            "language-not-supported": "Nederlands wordt niet ondersteund door de spraakdienst van deze browser.",
        };
        foutGetoond = true;
        toonDicteerStatus(teksten[e.error] || t("Inspreken mislukt ({fout}).", { fout: e.error }), true);
    };

    r.onend = () => {
        knop.classList.remove("luistert");
        // Alleen opruimen als er intussen geen nieuwe opname is gestart
        if (herkenning === r) {
            herkenning = null;
            actieveMicKnop = null;
            if (foutGetoond) return; // foutmelding laten staan
            if (!ietsGehoord) {
                toonDicteerStatus("Er is geen tekst herkend. Praat iets dichter bij de microfoon en probeer het nog eens.", true);
                return;
            }
            dicteerStatus.hidden = true;
        }
    };

    try {
        r.start();
    } catch (err) {
        console.error(err);
        toonDicteerStatus("Inspreken kon niet starten. Probeer het nog eens.", true);
        herkenning = null;
        return;
    }
    actieveMicKnop = knop;
    knop.classList.add("luistert");
    toonDicteerStatus("Microfoon wordt gestart…");
    veld.focus();
}

document.querySelectorAll(".mic-knop").forEach((knop) => {
    if (!Spraakherkenning) {
        knop.hidden = true; // browser kan het niet
        return;
    }
    knop.addEventListener("click", () => {
        const wasDezeKnop = actieveMicKnop === knop;
        // Lopende opname stoppen; bij een andere knop daarna die starten
        if (herkenning) {
            const oud = herkenning;
            actieveMicKnop?.classList.remove("luistert");
            herkenning = null;
            actieveMicKnop = null;
            dicteerStatus.hidden = true;
            oud.stop();
        }
        if (!wasDezeKnop) startDicteren(knop);
    });
});

// Microfoon altijd uit als het formulier sluit; oude meldingen weghalen bij openen
dialoog.addEventListener("close", () => {
    stopDicteren();
    meldingOpname.afsluiten();
    dialoog.querySelector(".dicteer-status").hidden = true;
});

// Klik op de kaart: direct melden (plaatsmodus) of eerst een kleine popup tonen
map.on("click", (e) => {
    if (plaatsModus) {
        zetPlaatsModus(false);
        openFormulier(e.latlng);
        return;
    }
    const inhoud = document.createElement("div");
    inhoud.className = "popup-knoppen-stapel";
    inhoud.innerHTML = `
        <button class="btn btn-primary btn-klein" type="button" data-kies="melden">Obstakel hier melden</button>
        <button class="btn btn-licht btn-klein" type="button" data-kies="route">Route hierheen</button>
        ${actieveRoute ? '<button class="btn btn-licht btn-klein" type="button" data-kies="stop">Als tussenstop</button>' : ""}`;
    inhoud.querySelector('[data-kies="stop"]')?.addEventListener("click", () => {
        map.closePopup();
        stopOpKaart(e.latlng);
    });
    inhoud.querySelector('[data-kies="melden"]').addEventListener("click", () => openFormulier(e.latlng));
    inhoud.querySelector('[data-kies="route"]').addEventListener("click", () => {
        map.closePopup();
        routeNaar(e.latlng, t("Gekozen punt op de kaart"));
    });
    L.popup().setLatLng(e.latlng).setContent(inhoud).openOn(map);
});

function zetPlaatsModus(aan) {
    plaatsModus = aan;
    plaatsHint.hidden = !aan;
    document.getElementById("map").classList.toggle("plaatsen", aan);
    document.body.classList.toggle("plaats-modus", aan);
}

// (De zwevende "+ Obstakel"-knop is weg: melden gaat via een tik op de kaart of tijdens de route.)
document.getElementById("btn-annuleer-plaats").addEventListener("click", () => zetPlaatsModus(false));
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") zetPlaatsModus(false);
});

// Knoppen in popups (bewerken / verwijderen).
// Capture-fase, omdat Leaflet klikken binnen popups tegenhoudt.
document.addEventListener(
    "click",
    (e) => {
        const foto = e.target.closest(".leaflet-popup [data-foto]");
        if (foto) {
            toonFoto(foto.src);
            return;
        }

        const knop = e.target.closest(".leaflet-popup [data-actie]");
        if (!knop) return;
        const melding = meldingen.find((m) => m.id === knop.dataset.id);
        if (!melding) return;

        if (knop.dataset.actie === "route") {
            map.closePopup();
            routeNaar(L.latLng(melding.lat, melding.lng), t("Obstakel {nr}", { nr: melding.nr }));
        } else if (knop.dataset.actie === "bewerk") {
            openFormulier(L.latLng(melding.lat, melding.lng), melding);
        } else if (knop.dataset.actie === "verwijder") {
            bevestig({
                titel: "Obstakel verwijderen?",
                tekst: t('Obstakel {nr} ("{wat}") wordt definitief verwijderd. Dit kun je niet ongedaan maken.', { nr: melding.nr, wat: melding.wat }),
                okTekst: "Ja, verwijderen",
                icoon: "🗑️",
                gevaar: true,
            }).then((ja) => {
                if (!ja) return;
                meldingen = meldingen.filter((m) => m.id !== melding.id);
                bewaarMeldingen();
                wisGeluiden((melding.geluiden || []).map((g) => g.id));
                map.closePopup();
                render();
                werkAfgerondBij();
                toast("Obstakel verwijderd", "succes", 3000);
            });
        }
    },
    true
);

// ---------- Mijn locatie ----------

const btnLocatie = document.getElementById("btn-locatie");
let mijnLocatie = null;
let locatieMarker = null;
let nauwkeurigheidCirkel = null;
let locatieWatchId = null;
let centreerBijEersteFix = false;

function locatiePopup() {
    const inhoud = document.createElement("div");
    inhoud.className = "popup";
    inhoud.innerHTML = `
        <p class="popup-type">Jouw locatie</p>
        <p class="locatie-nauwkeurig"></p>
        <button class="btn btn-primary btn-klein" type="button">Obstakel hier melden</button>`;
    inhoud.querySelector("button").addEventListener("click", () => openFormulier(mijnLocatie));
    return inhoud;
}

function locatieGevonden(pos) {
    const { latitude, longitude, accuracy } = pos.coords;
    mijnLocatie = L.latLng(latitude, longitude);

    if (!locatieMarker) {
        locatieMarker = L.marker(mijnLocatie, {
            icon: L.divIcon({ className: "", html: '<div class="mijn-locatie"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }),
            zIndexOffset: 1000,
            title: "Jouw locatie",
        })
            .bindPopup(locatiePopup())
            .addTo(map);
        nauwkeurigheidCirkel = L.circle(mijnLocatie, {
            radius: accuracy,
            color: "#2f80ff",
            weight: 1,
            fillColor: "#2f80ff",
            fillOpacity: 0.1,
            interactive: false,
        }).addTo(map);
    } else {
        locatieMarker.setLatLng(mijnLocatie);
        nauwkeurigheidCirkel.setLatLng(mijnLocatie).setRadius(accuracy);
    }

    const tekst = locatieMarker.getPopup().getContent().querySelector(".locatie-nauwkeurig");
    tekst.textContent = t("Nauwkeurig tot ± {m} m", { m: Math.round(accuracy) });

    btnLocatie.classList.remove("zoeken");
    btnLocatie.classList.add("actief");

    if (centreerBijEersteFix) {
        centreerBijEersteFix = false;
        map.setView(mijnLocatie, Math.max(map.getZoom(), 16));
    }

    locatieWachtenden.splice(0).forEach((w) => w.resolve(mijnLocatie));
    if (volgen) volgUpdate();
}

function locatieFout(err) {
    btnLocatie.classList.remove("zoeken");
    // 1 = geen toestemming, 2 = locatie staat uit op het toestel: in beide gevallen moet het via de instellingen
    const geenToegang = "Geef via de instellingen van je toestel de browser die je gebruikt toegang tot je locatie.";
    const foutTeksten = {
        1: geenToegang,
        2: geenToegang,
        3: "Het duurde te lang om je locatie te bepalen. Probeer het nog eens.",
    };
    // Bij weigeren of als er nog nooit een locatie was: stoppen en melden
    if (err.code === 1 || !mijnLocatie) {
        navigator.geolocation.clearWatch(locatieWatchId);
        locatieWatchId = null;
        btnLocatie.classList.remove("actief");
        toast(foutTeksten[err.code] || "Je locatie kon niet bepaald worden.", "fout", 8000);
        locatieWachtenden.splice(0).forEach((w) => w.reject(err));
    }
}

// Wie op een (eerste) locatie wacht, bijv. de routeplanner
const locatieWachtenden = [];

function startLocatie(centreer) {
    if (locatieWatchId !== null) return; // loopt al
    btnLocatie.classList.add("zoeken");
    centreerBijEersteFix = centreer;
    locatieWatchId = navigator.geolocation.watchPosition(locatieGevonden, locatieFout, {
        enableHighAccuracy: true,
        maximumAge: 5_000,
        timeout: 20_000,
    });
}

/** Geeft je locatie terug; start zo nodig de locatiebepaling. */
function vraagLocatie() {
    if (!navigator.geolocation) {
        toast("Je browser ondersteunt geen locatiebepaling.", "fout");
        return Promise.reject(new Error("geen geolocatie"));
    }
    if (mijnLocatie && locatieWatchId !== null) return Promise.resolve(mijnLocatie);
    return new Promise((resolve, reject) => {
        locatieWachtenden.push({ resolve, reject });
        startLocatie(false);
    });
}

btnLocatie.addEventListener("click", () => {
    if (!navigator.geolocation) {
        toast("Je browser ondersteunt geen locatiebepaling.", "fout");
        return;
    }
    // Al bekend: alleen terug naar jezelf (en tijdens het volgen de kaart weer laten meebewegen)
    if (mijnLocatie) {
        if (volgen) volgKaartMee = true;
        map.setView(mijnLocatie, Math.max(map.getZoom(), volgen ? 17 : 16));
        return;
    }
    startLocatie(true);
});

// ---------- Adres zoeken (Nominatim / OpenStreetMap) ----------

/** Zoekt een plek; geeft het eerste resultaat terug of null. Gooit bij netwerkfouten. */
const plekCache = new Map(); // zoekterm -> resultaat

async function zoekPlek(zoekterm) {
    const sleutel = zoekterm.toLowerCase();
    if (plekCache.has(sleutel)) return plekCache.get(sleutel);
    // Alleen in Nederland zoeken; plekken in het huidige kaartbeeld krijgen voorrang
    const b = map.getBounds();
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=nl&viewbox=${b.getWest()},${b.getNorth()},${b.getEast()},${b.getSouth()}&q=${encodeURIComponent(zoekterm)}`;
    const antwoord = await fetchMetTimeout(url, 10_000, { headers: { "Accept-Language": taal } });
    const resultaten = await antwoord.json();
    const plek = resultaten[0] || null;
    if (plek) plekCache.set(sleutel, plek);
    return plek;
}

document.getElementById("zoek-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const zoekterm = document.getElementById("zoek-input").value.trim();
    if (!zoekterm) return;

    try {
        const plek = await zoekPlek(zoekterm);
        if (!plek) {
            toast(t('Geen plek in Nederland gevonden voor "{term}". Probeer een andere schrijfwijze.', { term: zoekterm }), "info");
            return;
        }
        const { lat, lon, boundingbox, display_name } = plek;
        const [zuid, noord, west, oost] = boundingbox.map(Number);
        toonGevondenPlek(L.latLng(lat, lon), display_name.split(",")[0], display_name, [[zuid, west], [noord, oost]]);
    } catch (err) {
        console.error(err);
        toast("Zoeken mislukt. Controleer je internetverbinding.", "fout");
    }
});

/** Gevonden plek op de kaart laten zien, met een knop om er een route naartoe te plannen. */
function toonGevondenPlek(latlng, naam, omschrijving, grenzen = null) {
    if (grenzen) map.fitBounds(grenzen, { maxZoom: 17 });
    else map.setView(latlng, Math.max(map.getZoom(), 17));

    const inhoud = document.createElement("div");
    inhoud.className = "popup-knoppen-stapel";
    inhoud.innerHTML = `<p>${escapeHtml(omschrijving)}</p>
        <button class="btn btn-primary btn-klein" type="button">Route hierheen</button>`;
    inhoud.querySelector("button").addEventListener("click", () => {
        map.closePopup();
        routeNaar(latlng, naam);
    });
    L.popup().setLatLng(latlng).setContent(inhoud).openOn(map);
}

// ---------- Adressuggesties tijdens het typen (Photon / OpenStreetMap) ----------
// Nominatim staat zoeken-tijdens-typen niet toe; Photon (van Komoot) is daar juist voor gemaakt.

const suggestieCache = new Map(); // zoekterm -> resultaten
const suggestieLijst = document.createElement("ul");
suggestieLijst.id = "suggesties";
suggestieLijst.className = "suggesties";
suggestieLijst.setAttribute("role", "listbox");
suggestieLijst.hidden = true;
document.body.append(suggestieLijst);

// Het veld waar de lijst nu onder staat: { input, onKies, resultaten, actief }
let suggestieVeld = null;

/** Maakt van een Photon-resultaat een titel (wat in het veld komt) en een regel met details. */
function beschrijfPlek(f) {
    const p = f.properties;
    const straat = p.street ? [p.street, p.housenumber].filter(Boolean).join(" ") : "";
    const titel = p.name || straat || p.city || t("Onbekende plek");
    const details = [p.name ? straat : "", p.postcode, p.district, p.city]
        .filter((d) => d && d !== titel)
        .filter((d, i, lijst) => lijst.indexOf(d) === i)
        .join(", ");
    const icoon = p.housenumber ? "🏠" : p.osm_key === "highway" ? "🛣️" : p.osm_key === "place" ? "🏙️" : "📍";
    return {
        titel,
        details,
        icoon,
        latlng: L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]),
    };
}

async function haalSuggesties(tekst, signal) {
    const sleutel = tekst.toLowerCase();
    if (suggestieCache.has(sleutel)) return suggestieCache.get(sleutel);
    // Alleen Nederland; resultaten dicht bij jou of het kaartmidden komen eerst
    const [[zuid, west], [noord, oost]] = NEDERLAND_GRENZEN;
    const midden = mijnLocatie || map.getCenter();
    const url =
        `https://photon.komoot.io/api/?q=${encodeURIComponent(tekst)}&limit=8` +
        `&bbox=${west},${zuid},${oost},${noord}&lat=${midden.lat.toFixed(4)}&lon=${midden.lng.toFixed(4)}`;
    const antwoord = await fetch(url, { signal });
    if (!antwoord.ok) throw new Error(`Photon gaf ${antwoord.status}`);
    const { features = [] } = await antwoord.json();

    // Dubbele resultaten (bijv. een straat die uit meerdere stukken bestaat) maar één keer tonen
    const gezien = new Set();
    const resultaten = features
        .filter((f) => f.properties?.countrycode === "NL")
        .map(beschrijfPlek)
        .filter((r) => {
            const sleutel = `${r.titel}|${r.details}`;
            if (gezien.has(sleutel)) return false;
            gezien.add(sleutel);
            return true;
        })
        .slice(0, 6);
    if (suggestieCache.size > 100) suggestieCache.delete(suggestieCache.keys().next().value);
    suggestieCache.set(sleutel, resultaten);
    return resultaten;
}

function plaatsSuggesties() {
    if (!suggestieVeld) return;
    const vak = suggestieVeld.input.getBoundingClientRect();
    suggestieLijst.style.left = `${vak.left}px`;
    suggestieLijst.style.width = `${vak.width}px`;
    // Te weinig ruimte onder het veld (bijv. toetsenbord op de telefoon)? Dan erboven.
    if (innerHeight - vak.bottom < 220 && vak.top > innerHeight - vak.bottom) {
        suggestieLijst.style.top = "auto";
        suggestieLijst.style.bottom = `${innerHeight - vak.top + 6}px`;
    } else {
        suggestieLijst.style.top = `${vak.bottom + 6}px`;
        suggestieLijst.style.bottom = "auto";
    }
}

function markeerSuggestie(index) {
    if (!suggestieVeld) return;
    suggestieVeld.actief = index;
    [...suggestieLijst.children].forEach((li, i) => li.setAttribute("aria-selected", i === index));
    if (index >= 0) {
        suggestieLijst.children[index].scrollIntoView({ block: "nearest" });
        suggestieVeld.input.setAttribute("aria-activedescendant", `suggestie-${index}`);
    } else {
        suggestieVeld.input.removeAttribute("aria-activedescendant");
    }
}

function toonSuggesties(input, onKies, resultaten) {
    if (!resultaten.length) {
        sluitSuggesties();
        return;
    }
    suggestieVeld = { input, onKies, resultaten, actief: -1 };
    suggestieLijst.innerHTML = resultaten
        .map(
            (r, i) => `
            <li id="suggestie-${i}" role="option" aria-selected="false" data-index="${i}">
                <span class="suggestie-icoon" aria-hidden="true">${r.icoon}</span>
                <span class="suggestie-tekst">
                    <strong>${escapeHtml(r.titel)}</strong>
                    ${r.details ? `<small>${escapeHtml(r.details)}</small>` : ""}
                </span>
            </li>`
        )
        .join("");
    suggestieLijst.hidden = false;
    input.setAttribute("aria-expanded", "true");
    plaatsSuggesties();
}

function sluitSuggesties() {
    if (suggestieVeld) {
        suggestieVeld.input.setAttribute("aria-expanded", "false");
        suggestieVeld.input.removeAttribute("aria-activedescendant");
    }
    suggestieVeld = null;
    suggestieLijst.hidden = true;
    suggestieLijst.innerHTML = "";
}

function kiesSuggestie(index) {
    const veld = suggestieVeld;
    const gekozen = veld?.resultaten[index];
    if (!gekozen) return;
    veld.input.value = gekozen.titel;
    sluitSuggesties();
    veld.onKies(gekozen);
}

// Klikken in de lijst mag het veld niet laten "blurren" (dan zou de lijst al dicht zijn)
suggestieLijst.addEventListener("pointerdown", (e) => e.preventDefault());
suggestieLijst.addEventListener("click", (e) => {
    const li = e.target.closest("[data-index]");
    if (li) kiesSuggestie(Number(li.dataset.index));
});
addEventListener("resize", plaatsSuggesties);
document.addEventListener("scroll", plaatsSuggesties, true);

/** Geeft een invoerveld adressuggesties; onKies({ titel, details, latlng }) wordt aangeroepen bij een keuze. */
function koppelSuggesties(input, onKies) {
    let klok = null;
    let verzoek = null;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", "suggesties");
    input.setAttribute("autocomplete", "off");

    input.addEventListener("input", () => {
        clearTimeout(klok);
        verzoek?.abort();
        const tekst = input.value.trim();
        if (tekst.length < 3) {
            if (suggestieVeld?.input === input) sluitSuggesties();
            return;
        }
        klok = setTimeout(async () => {
            verzoek = new AbortController();
            try {
                const resultaten = await haalSuggesties(tekst, verzoek.signal);
                // Intussen verder getypt of weggeklikt? Dan niet meer tonen.
                if (document.activeElement !== input || input.value.trim() !== tekst) return;
                toonSuggesties(input, onKies, resultaten);
            } catch (err) {
                if (err.name !== "AbortError") console.warn("Suggesties ophalen mislukt", err);
            }
        }, 250);
    });

    input.addEventListener("keydown", (e) => {
        if (suggestieVeld?.input !== input) return;
        const aantal = suggestieVeld.resultaten.length;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            markeerSuggestie((suggestieVeld.actief + 1) % aantal);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            markeerSuggestie(suggestieVeld.actief <= 0 ? aantal - 1 : suggestieVeld.actief - 1);
        } else if (e.key === "Enter" && suggestieVeld.actief >= 0) {
            e.preventDefault();
            kiesSuggestie(suggestieVeld.actief);
        } else if (e.key === "Escape") {
            e.preventDefault();
            sluitSuggesties();
        } else if (e.key === "Enter" || e.key === "Tab") {
            sluitSuggesties();
        }
    });

    input.addEventListener("blur", () => {
        clearTimeout(klok);
        if (suggestieVeld?.input === input) sluitSuggesties();
    });
}

koppelSuggesties(document.getElementById("zoek-input"), (r) =>
    toonGevondenPlek(r.latlng, r.titel, [r.titel, r.details].filter(Boolean).join(", "))
);

// ---------- Route plannen en volgen ----------
// Routes komen van de gratis OSRM-server van OpenStreetMap Duitsland (auto, fiets, lopen).

const ROUTE_PROFIELEN = { auto: "routed-car", fiets: "routed-bike", lopen: "routed-foot" };
const NU_DREMPEL = { auto: 80, fiets: 40, lopen: 20 }; // vanaf hoeveel meter "nu afslaan" gezegd wordt

const btnRoute = document.getElementById("btn-route");
const routePaneel = document.getElementById("route-paneel");
const meldPaneel = document.getElementById("hoofd-paneel");
const routeForm = document.getElementById("route-form");
const routePlanKnop = routeForm.querySelector(".route-plan-knop");
const routeVanInput = document.getElementById("route-van");
const routeNaarInput = document.getElementById("route-naar");
const routeResultaat = document.getElementById("route-resultaat");
const routeTop = document.getElementById("route-top");
const routeWaarschuwing = document.getElementById("route-waarschuwing");
const routeStappenLijst = document.getElementById("route-stappen");
const navStap = document.getElementById("nav-stap");
const btnVolgen = document.getElementById("btn-volgen");
const btnGeluid = document.getElementById("btn-geluid");
const routeLaag = L.layerGroup().addTo(map);

// Gekozen punten: { latlng, label }. Zolang de tekst in het veld gelijk is aan label, gebruiken we latlng.
const routePunten = { van: null, naar: null };
// Tussenstops in volgorde: { rij, input, punt: { latlng, label } | null, bezocht }
let routeStops = [];
const MAX_STOPS = 8;
// Tussenstops krijgen letters (A, B, C…), zodat ze niet lijken op de genummerde obstakels
const stopLetter = (i) => String.fromCharCode(65 + i);
const routeStopsEl = document.getElementById("route-stops");
const btnStopToevoegen = document.getElementById("btn-stop-toevoegen");
let routeOpties = []; // berekende routes, beste eerst
let actieveRoute = null;
let routeBezig = false;
let routeWachtrij = null; // aanvraag die binnenkwam terwijl er al gerekend werd

let volgen = false;
let volgKaartMee = true;
let geluidAan = true;
let huidigeStap = -1;
let nuGezegd = false;
let schermSlot = null;
const gewaarschuwd = new Set();

// --- Teksten en opmaak ---

const RICHTINGEN = {
    uturn: ["Keer om", "↶"],
    "sharp right": ["Sla scherp rechtsaf", "↘"],
    right: ["Sla rechtsaf", "→"],
    "slight right": ["Houd rechts aan", "↗"],
    straight: ["Ga rechtdoor", "↑"],
    "slight left": ["Houd links aan", "↖"],
    left: ["Sla linksaf", "←"],
    "sharp left": ["Sla scherp linksaf", "↙"],
};
const RANGTELWOORDEN = ["", "eerste", "tweede", "derde", "vierde", "vijfde", "zesde", "zevende", "achtste"];

/** "tweede" / "second" (en voor hogere nummers "9e" / "9th"). */
function rangtelwoord(n) {
    if (taal === "en") return RANGTELWOORDEN_EN[n] || `${n}th`;
    return RANGTELWOORDEN[n] || `${n}e`;
}

/** Zet een OSRM-stap om in een aanwijzing met pijl (in de gekozen taal). */
function instructie(stap) {
    const { type, modifier = "straight", exit } = stap.maneuver;
    const weg = stap.name || stap.ref || "";
    const naar = weg ? ` ${t("naar {weg}", { weg })}` : "";
    const [actieNl, pijl] = RICHTINGEN[modifier] || RICHTINGEN.straight;
    const actie = t(actieNl);
    const links = modifier.includes("left");

    switch (type) {
        case "depart":
            return { tekst: weg ? t("Vertrek via {weg}", { weg }) : t("Vertrek"), pijl: "●" };
        case "arrive":
            return { tekst: t("Je bent op je bestemming"), pijl: "🏁" };
        case "roundabout":
        case "rotary":
            return {
                tekst: exit
                    ? t("Neem op de rotonde de {nr} afslag{naar}", { nr: rangtelwoord(exit), naar })
                    : t("Ga de rotonde op{naar}", { naar }),
                pijl: "⟳",
            };
        case "roundabout turn":
            return { tekst: t("{actie} op de rotonde{naar}", { actie, naar }), pijl };
        case "exit roundabout":
        case "exit rotary":
            return { tekst: t("Verlaat de rotonde{naar}", { naar }), pijl };
        case "on ramp":
            return { tekst: t("Neem de oprit{naar}", { naar }), pijl };
        case "off ramp":
            return { tekst: t("Neem de afrit{naar}", { naar }), pijl };
        case "fork":
            return {
                tekst: t(links ? "Houd links aan bij de splitsing{naar}" : "Houd rechts aan bij de splitsing{naar}", { naar }),
                pijl: links ? "↖" : "↗",
            };
        case "end of road":
            return {
                tekst: t(links ? "Sla aan het einde van de weg linksaf{naar}" : "Sla aan het einde van de weg rechtsaf{naar}", { naar }),
                pijl: links ? "←" : "→",
            };
        case "merge":
            return { tekst: t("Voeg in{naar}", { naar }), pijl };
        case "new name":
        case "continue":
            if (modifier === "straight") return { tekst: weg ? t("Ga verder op {weg}", { weg }) : t("Ga rechtdoor"), pijl };
            return { tekst: `${actie}${naar}`, pijl };
        default:
            return { tekst: `${actie}${naar}`, pijl };
    }
}

function formatAfstand(meter) {
    if (meter < 1000) return `${Math.max(10, Math.round(meter / 10) * 10)} m`;
    return `${(meter / 1000).toLocaleString(taalLocale(), { maximumFractionDigits: meter < 10_000 ? 1 : 0 })} km`;
}

function spreekAfstand(meter) {
    if (meter < 1000) return t("{n} meter", { n: Math.max(10, Math.round(meter / 10) * 10) });
    return t("{n} kilometer", { n: (meter / 1000).toLocaleString(taalLocale(), { maximumFractionDigits: 1 }) });
}

function formatDuur(seconden) {
    const minuten = Math.max(1, Math.round(seconden / 60));
    if (minuten < 60) return `${minuten} min`;
    return t("{u} u {m} min", { u: Math.floor(minuten / 60), m: minuten % 60 });
}

function toonSamenvatting(afstand, duur) {
    document.getElementById("route-tijd").textContent = formatDuur(duur);
    document.getElementById("route-afstand").textContent = formatAfstand(afstand);
    const aankomst = new Date(Date.now() + duur * 1000);
    document.getElementById("route-aankomst").textContent = t("aankomst {tijd}", {
        tijd: aankomst.toLocaleTimeString(taalLocale(), { hour: "2-digit", minute: "2-digit" }),
    });
}

// --- Rekenen met routes ---

function afstandM([lat1, lng1], [lat2, lng2]) {
    return L.latLng(lat1, lng1).distanceTo([lat2, lng2]);
}

/** Maakt van een OSRM-route iets waar we makkelijk mee kunnen rekenen. */
function verrijkRoute(r, stopLegs = new Map()) {
    const coords = r.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const cum = [0];
    for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + afstandM(coords[i - 1], coords[i]));
    const schaal = cum.at(-1) > 0 ? r.distance / cum.at(-1) : 1;

    const stappen = [];
    let positie = 0;
    const stopPosities = []; // waar op de route (meters) je bij elke tussenstop bent
    r.legs.forEach((leg, li) => {
        // Na een tussenstop kan de route omkeren: dat melden we als aanwijzing
        if (li > 0) {
            const voor = r.legs[li - 1].steps.at(-1).maneuver.bearing_before;
            const na = leg.steps[0].maneuver.bearing_after;
            const verschil = Math.abs(((na - voor + 540) % 360) - 180);
            if (verschil > 150) {
                stappen.push({
                    // getter: volgt de gekozen taal, ook na het wisselen
                    get tekst() {
                        return t("Keer om");
                    },
                    pijl: "↶",
                    afstand: 0,
                    positie,
                    locatie: L.latLng(leg.steps[0].maneuver.location[1], leg.steps[0].maneuver.location[0]),
                });
            }
        }
        for (const s of leg.steps) {
            if (s.maneuver.type === "arrive" && stopLegs.has(li)) {
                stopPosities.push(positie);
                const naam = stopLegs.get(li);
                stappen.push({
                    get tekst() {
                        return t("Tussenstop: {naam}", { naam });
                    },
                    pijl: "📍",
                    afstand: 0,
                    positie,
                    locatie: L.latLng(s.maneuver.location[1], s.maneuver.location[0]),
                });
            }
            const tussenpunt =
                (s.maneuver.type === "arrive" && li < r.legs.length - 1) || (s.maneuver.type === "depart" && li > 0);
            if (!tussenpunt) {
                stappen.push({
                    get tekst() {
                        return instructie(s).tekst;
                    },
                    pijl: instructie(s).pijl,
                    afstand: s.distance,
                    positie,
                    locatie: L.latLng(s.maneuver.location[1], s.maneuver.location[0]),
                });
            }
            positie += s.distance;
        }
    });

    return { afstand: r.distance, duur: r.duration, coords, cum, schaal, stappen, stopPosities, blokkades: [] };
}

/** Kortste afstand van een punt tot de route, en waar op de route (meters vanaf de start). */
function puntOpRoute(p, route) {
    const { coords, cum } = route;
    const M = 111_320; // meter per breedtegraad
    const k = Math.cos((p.lat * Math.PI) / 180);
    let beste = { afstand: Infinity, positie: 0, index: 0 };
    if (coords.length === 1) return { afstand: p.distanceTo(coords[0]), positie: 0, index: 0 };

    for (let i = 0; i < coords.length - 1; i++) {
        const ax = (coords[i][1] - p.lng) * M * k;
        const ay = (coords[i][0] - p.lat) * M;
        const dx = (coords[i + 1][1] - p.lng) * M * k - ax;
        const dy = (coords[i + 1][0] - p.lat) * M - ay;
        const lengte2 = dx * dx + dy * dy;
        const t = lengte2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengte2)) : 0;
        const afstand = Math.hypot(ax + t * dx, ay + t * dy);
        if (afstand < beste.afstand) {
            beste = { afstand, positie: (cum[i] + t * (cum[i + 1] - cum[i])) * route.schaal, index: i };
        }
    }
    return beste;
}

/** Obstakels die op of vlak naast de route liggen (alleen ter waarschuwing; de route wordt niet aangepast). */
function blokkadesOpRoute(route) {
    // Tijdens het volgen: wat achter je ligt (of precies waar je staat) is niet meer relevant
    const vanaf = volgen && mijnLocatie ? puntOpRoute(mijnLocatie, route).positie + 30 : -Infinity;
    return meldingen
        .map((m) => ({ melding: m, ...puntOpRoute(L.latLng(m.lat, m.lng), route) }))
        .filter((b) => b.afstand <= 25 && b.positie > vanaf)
        .sort((a, b) => a.positie - b.positie);
}

const ROUTE_TIMEOUT = 15_000;
const routeCache = new Map(); // url -> { tijd, data }

/** punten: [{ latlng, label }] (vertrek, tussenstops, bestemming). */
async function haalRoutes(punten, profiel) {
    const lijst = [];
    const stopLegs = new Map(); // index van het routedeel dat bij een tussenstop eindigt -> naam
    punten.forEach((p, i) => {
        if (i > 0 && i < punten.length - 1) stopLegs.set(lijst.length - 1, p.label);
        lijst.push(p.latlng);
    });
    const coords = lijst.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
    const url =
        `https://routing.openstreetmap.de/${profiel}/route/v1/driving/${coords}` +
        `?overview=full&geometries=geojson&steps=true&alternatives=${lijst.length === 2}`;
    let data = routeCache.get(url);
    if (!data || Date.now() - data.tijd > 10 * 60_000) {
        const antwoord = await fetchMetTimeout(url, ROUTE_TIMEOUT);
        if (!antwoord.ok) throw new Error(`Routeserver gaf ${antwoord.status}`);
        data = { tijd: Date.now(), json: await antwoord.json() };
        if (routeCache.size > 50) routeCache.delete(routeCache.keys().next().value);
        routeCache.set(url, data);
    }
    return data.json.code === "Ok" ? data.json.routes.map((r) => verrijkRoute(r, stopLegs)) : [];
}

function gebruikersFout(tekst) {
    return Object.assign(new Error(tekst), { gebruikersTekst: tekst });
}

/** Zoekt de coördinaten bij het van- of naar-veld. */
async function bepaalPunt(veld, input) {
    const tekst = input.value.trim();
    const gekozen = routePunten[veld];
    if (gekozen && gekozen.label === tekst) return gekozen.latlng;

    if (!tekst) {
        if (veld === "van") return vraagLocatie(); // leeg vertrekpunt = mijn locatie
        input.focus();
        throw gebruikersFout("Waar wil je heen? Vul een bestemming in of kies een punt op de kaart.");
    }
    const plek = await zoekPlek(tekst);
    if (!plek) {
        input.focus();
        throw gebruikersFout(t('Geen plek in Nederland gevonden voor "{term}". Probeer een andere schrijfwijze.', { term: tekst }));
    }
    const latlng = L.latLng(plek.lat, plek.lon);
    routePunten[veld] = { latlng, label: tekst };
    return latlng;
}

/** Zoekt de coördinaten bij een tussenstop. Lege tussenstops slaan we over (null). */
async function bepaalStop(stop) {
    const tekst = stop.input.value.trim();
    if (stop.punt && stop.punt.label === tekst) return stop.punt.latlng;
    if (!tekst) return null;
    const plek = await zoekPlek(tekst);
    if (!plek) {
        stop.input.focus();
        throw gebruikersFout(t('Geen plek in Nederland gevonden voor tussenstop "{term}". Probeer een andere schrijfwijze.', { term: tekst }));
    }
    stop.punt = { latlng: L.latLng(plek.lat, plek.lon), label: tekst };
    return stop.punt.latlng;
}

// --- Tussenstops ---

function renderStops() {
    routeStopsEl.replaceChildren(...routeStops.map((s) => s.rij));
    routeStops.forEach((s, i) => {
        s.rij.querySelector(".route-stip").textContent = s.bezocht ? "✓" : stopLetter(i);
        s.rij.classList.toggle("bezocht", s.bezocht);
        s.input.setAttribute("aria-label", t("Tussenstop {n}", { n: stopLetter(i) }));
        s.rij.querySelector(".route-stop-wis").setAttribute("aria-label", t("Tussenstop {n} verwijderen", { n: stopLetter(i) }));
    });
    btnStopToevoegen.hidden = routeStops.length >= MAX_STOPS;
}

function voegStopToe(punt = null, { focus = true, vooraan = false } = {}) {
    // Vooraan = het startpunt dat bij "Route volgen" een tussenstop wordt; dat mag altijd.
    if (!vooraan && routeStops.length >= MAX_STOPS) {
        toast(t("Je kunt maximaal {n} tussenstops toevoegen.", { n: MAX_STOPS }), "info");
        return null;
    }
    const rij = document.createElement("div");
    rij.className = "route-veld route-stop";
    rij.innerHTML = `
        <span class="route-stip route-stip-stop" aria-hidden="true"></span>
        <input placeholder="Tussenstop" autocomplete="off">
        <button type="button" class="route-stop-wis" title="Verwijderen">✕</button>`;
    const stop = { rij, input: rij.querySelector("input"), punt, bezocht: false };
    if (punt) stop.input.value = punt.label;
    rij.querySelector(".route-stop-wis").addEventListener("click", () => verwijderStop(stop));
    koppelSuggesties(stop.input, (r) => {
        stop.punt = { latlng: r.latlng, label: r.titel };
        naAdresGekozen();
    });
    if (vooraan) routeStops.unshift(stop);
    else routeStops.push(stop);
    renderStops();
    if (focus) stop.input.focus();
    return stop;
}

function verwijderStop(stop) {
    const telde = !!stop.punt && actieveRoute?.stops?.includes(stop);
    routeStops = routeStops.filter((s) => s !== stop);
    renderStops();
    werkOpslaanKnopBij();
    // Zat de stop in de berekende route? Dan meteen opnieuw berekenen.
    if (telde) planRoute({ stil: volgen, vanaf: volgen ? mijnLocatie : null });
}

function wisStops() {
    routeStops = [];
    renderStops();
}

btnStopToevoegen.addEventListener("click", () => voegStopToe());

// --- Adressuggesties in de routevelden ---

/** Na het kiezen van een adres: route meteen (opnieuw) berekenen zodra er een bestemming is. */
function naAdresGekozen() {
    werkOpslaanKnopBij();
    if (routeNaarInput.value.trim()) planRoute();
    else routeNaarInput.focus();
}

koppelSuggesties(routeVanInput, (r) => {
    routePunten.van = { latlng: r.latlng, label: r.titel };
    naAdresGekozen();
});
koppelSuggesties(routeNaarInput, (r) => {
    routePunten.naar = { latlng: r.latlng, label: r.titel };
    naAdresGekozen();
});

/** Punt op de kaart als tussenstop toevoegen (vanuit de kaart-popup). */
async function stopOpKaart(latlng) {
    if (routeStops.length >= MAX_STOPS) {
        toast(t("Je kunt maximaal {n} tussenstops toevoegen.", { n: MAX_STOPS }), "info");
        return;
    }
    const naam = (await wegnaamBij(latlng)) || t("Punt op de kaart");
    if (!voegStopToe({ latlng, label: naam }, { focus: false })) return;
    planRoute({ stil: true, vanaf: volgen ? mijnLocatie : null });
}

const gekozenVervoer = () => routeForm.querySelector('input[name="vervoer"]:checked').value;

async function planRoute({ vanaf = null, stil = false } = {}) {
    if (routeBezig) {
        routeWachtrij = { vanaf, stil };
        return;
    }
    routeBezig = true;
    routePlanKnop.disabled = true;
    const status = (tekst) => (routePlanKnop.textContent = tekst);
    status("Adressen zoeken…");

    try {
        // Leeg vertrekpunt = mijn locatie. Die bepalen we tegelijk met het opzoeken van de adressen.
        const vanLeeg = !vanaf && !routeVanInput.value.trim();
        const locatie = vanLeeg ? vraagLocatie() : null;
        locatie?.catch(() => {}); // fout wordt hieronder bij het wachten afgehandeld

        const vanAdres = vanaf || vanLeeg ? null : await bepaalPunt("van", routeVanInput);
        // Tijdens het volgen slaan we tussenstops over waar je al geweest bent
        const stops = [];
        for (const stop of routeStops) {
            if (vanaf && stop.bezocht) continue;
            if (await bepaalStop(stop)) stops.push(stop);
        }
        const naar = await bepaalPunt("naar", routeNaarInput);
        if (vanLeeg) status("Locatie bepalen…");
        const van = vanaf || vanAdres || (await locatie);
        status("Route berekenen…");
        const profiel = ROUTE_PROFIELEN[gekozenVervoer()];
        const punten = [
            { latlng: van, label: "Vertrek" },
            ...stops.map((s) => s.punt),
            { latlng: naar, label: "Bestemming" },
        ];

        const routes = await haalRoutes(punten, profiel);
        if (!routes.length) throw gebruikersFout("Er is geen route gevonden tussen deze punten.");
        routes.forEach((r) => {
            r.stops = stops;
            r.punten = punten;
            r.blokkades = blokkadesOpRoute(r);
        });

        routes.sort((a, b) => a.duur - b.duur);
        routeOpties = routes.slice(0, 3);
        kiesRoute(0, { zoom: !stil });
    } catch (err) {
        if (err.gebruikersTekst) {
            toast(err.gebruikersTekst, "info");
        } else if (err?.PERMISSION_DENIED === 1 || err.message === "geen geolocatie") {
            // Melding over de locatie is al getoond
            routeVanInput.focus();
        } else if (err.timeout) {
            toast("Het duurde te lang om de route op te halen: de server reageert niet of erg traag. Probeer het zo nog eens.", "fout");
        } else {
            console.error(err);
            toast("De route kon niet berekend worden. Controleer je internetverbinding en probeer opnieuw.", "fout");
        }
    } finally {
        routeBezig = false;
        routePlanKnop.disabled = false;
        routePlanKnop.textContent = "Route zoeken";
        if (routeWachtrij) {
            const volgende = routeWachtrij;
            routeWachtrij = null;
            planRoute(volgende);
        }
    }
}

// --- Tekenen en tonen ---

function kiesRoute(index, { zoom = true } = {}) {
    actieveRoute = routeOpties[index];
    huidigeStap = -1;
    tekenRoutes();
    toonRouteInfo();
    if (zoom) {
        const opties =
            innerWidth > 760
                ? { paddingTopLeft: [410, 40], paddingBottomRight: [100, 40] }
                : { paddingTopLeft: [20, 90], paddingBottomRight: [70, routePaneel.offsetHeight + 24] };
        map.fitBounds(L.latLngBounds(actieveRoute.coords), opties);
    }
    if (volgen) volgUpdate();
}

function tekenRoutes() {
    if (routePuntSlepen) return;
    routeLaag.clearLayers();
    routeOpties.forEach((r, i) => {
        if (r === actieveRoute) return;
        L.polyline(r.coords, { color: "#9a9db0", weight: 7, opacity: 0.75, bubblingMouseEvents: false })
            .bindTooltip(`${formatDuur(r.duur)} · ${formatAfstand(r.afstand)}`, { sticky: true })
            .on("click", () => kiesRoute(i, { zoom: false }))
            .addTo(routeLaag);
    });

    const r = actieveRoute;
    L.polyline(r.coords, { color: "#fff", weight: 12, interactive: false }).addTo(routeLaag);
    L.polyline(r.coords, { color: "#5a5aa0", weight: 7, interactive: false }).addTo(routeLaag);

    const punten = r.punten || [{ latlng: L.latLng(r.coords[0]) }, { latlng: L.latLng(r.coords.at(-1)) }];

    // Vertrek: bolletje met het gekozen vervoer. Tijdens het volgen is dat je eigen locatie: niet versleepbaar.
    const startHtml = `<div class="route-doel route-start">${(VERVOER[gekozenVervoer()] || VERVOER.lopen).icoon}</div>`;
    if (volgen) {
        L.marker(r.coords[0], {
            icon: L.divIcon({ className: "", html: startHtml, iconSize: [36, 36], iconAnchor: [18, 18] }),
            interactive: false,
            keyboard: false,
        }).addTo(routeLaag);
    } else {
        routePuntMarker(punten[0].latlng, startHtml, 36, "Vertrek", (latlng, label) => {
            routePunten.van = { latlng, label };
            routeVanInput.value = label;
        });
    }

    routePuntMarker(punten.at(-1).latlng, '<div class="route-doel">🏁</div>', 36, "Bestemming", (latlng, label) => {
        routePunten.naar = { latlng, label };
        routeNaarInput.value = label;
    });

    (r.stops || []).forEach((stop) => {
        const index = routeStops.indexOf(stop);
        if (index < 0) return;
        const letter = stopLetter(index);
        const html = `<div class="route-stop-pin${stop.bezocht ? " bezocht" : ""}">${stop.bezocht ? "✓" : letter}</div>`;
        routePuntMarker(stop.punt.latlng, html, 26, t("Tussenstop {n}: {naam}", { n: letter, naam: stop.punt.label }), (latlng, label) => {
            stop.punt = { latlng, label };
            stop.input.value = label;
            stop.bezocht = false;
            renderStops();
        });
    });
}

let routePuntSlepen = false; // zolang je een punt versleept, tekenen we de route niet opnieuw

/** Marker voor een routepunt die je kunt verslepen; bijwerken(latlng, label) zet het nieuwe punt in het paneel. */
function routePuntMarker(latlng, html, grootte, naam, bijwerken) {
    const marker = L.marker(latlng, {
        icon: L.divIcon({ className: "route-punt-sleep", html, iconSize: [grootte, grootte], iconAnchor: [grootte / 2, grootte / 2] }),
        draggable: true,
        autoPan: true,
        keyboard: false,
        zIndexOffset: 500,
    })
        .bindTooltip(`${escapeHtml(naam)}<br><small>Sleep om te verplaatsen</small>`, { direction: "top", offset: [0, -grootte / 2] })
        .addTo(routeLaag);

    marker.on("dragstart", () => {
        routePuntSlepen = true;
        marker.closeTooltip();
    });
    marker.on("dragend", async () => {
        routePuntSlepen = false;
        const nieuw = marker.getLatLng();
        marker.getElement()?.classList.add("bezig");
        const label = (await wegnaamBij(nieuw)) || t("Punt op de kaart");
        bijwerken(nieuw, label);
        werkOpslaanKnopBij();
        planRoute({ stil: true, vanaf: volgen ? mijnLocatie : null });
    });
    return marker;
}

function toonRouteInfo() {
    const r = actieveRoute;
    routeResultaat.hidden = false;
    // Net een route gevonden: naar boven, zodat de naam en de startknop meteen in beeld zijn
    if (routeTop.hidden) routePaneel.scrollTop = 0;
    routeTop.hidden = false;
    toonSamenvatting(r.afstand, r.duur);
    toonRouteWaarschuwing();
    routeStappenLijst.innerHTML = r.stappen
        .map(
            (s, i) => `
            <li data-stap="${i}">
                <span class="stap-pijl">${s.pijl}</span>
                <span class="stap-tekst">${escapeHtml(s.tekst)}</span>
                <span class="stap-afstand">${s.afstand ? formatAfstand(s.afstand) : ""}</span>
            </li>`
        )
        .join("");
    werkOpslaanKnopBij();
}

function toonRouteWaarschuwing() {
    const r = actieveRoute;
    let html = "";

    if (r.blokkades.length) {
        const n = r.blokkades.length;
        const items = r.blokkades
            .map((b) => {
                const m = b.melding;
                return `<li><button type="button" data-blokkade="${m.id}">
                    <span>${impactVan(m).emoji}</span>
                    <span><b>${escapeHtml(m.wat)}</b><small>${escapeHtml(t("Obstakel {nr} · impact {impact}/5", { nr: m.nr ?? "?", impact: m.impact }))}</small></span>
                </button></li>`;
            })
            .join("");
        html += `
            <div class="route-melding route-melding-letop">
                <strong>${t(n === 1 ? "{n} obstakel op je route" : "{n} obstakels op je route", { n })}</strong>
                <ul>${items}</ul>
            </div>`;
    }

    if (routeOpties.length > 1 && !volgen) {
        html += `<p class="route-noot">Tik op een grijze lijn op de kaart voor een andere route.</p>`;
    }
    routeWaarschuwing.innerHTML = html;
}

// Obstakels veranderd: opnieuw bepalen welke op de route liggen
function routeBlokkadesBijwerken() {
    if (!actieveRoute) return;
    routeOpties.forEach((r) => (r.blokkades = blokkadesOpRoute(r)));
    tekenRoutes();
    toonRouteWaarschuwing();
}

function wisRoute() {
    routeLaag.clearLayers();
    routeOpties = [];
    actieveRoute = null;
    routeResultaat.hidden = true;
    routeTop.hidden = true;
}

// --- Paneel ---

function openRoutePaneel() {
    zetPlaatsModus(false);
    sluitAfgerondeMenus();
    navigator.permissions
        ?.query({ name: "geolocation" })
        .then((p) => p.state === "granted" && navigator.geolocation && startLocatie(false))
        .catch(() => {});
    routePaneel.hidden = false;
    meldPaneel.hidden = true;
}

function sluitRoutePaneel() {
    stopVolgen();
    wisRoute();
    routeForm.reset();
    wisStops();
    routePunten.van = routePunten.naar = null;
    routePaneel.hidden = true;
    meldPaneel.hidden = false;
}

/** Plan een route naar een punt (vanuit popups op de kaart). */
function routeNaar(latlng, label) {
    openRoutePaneel();
    routePunten.naar = { latlng, label };
    routeNaarInput.value = label;
    planRoute();
}

// "Route plannen" in het menu links; het routepaneel vervangt dan het menu (sluiten met ✕)
btnRoute.addEventListener("click", () => {
    openRoutePaneel();
    routeNaarInput.focus();
});
document.getElementById("btn-route-sluit").addEventListener("click", sluitRoutePaneel);

routeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    planRoute();
});

// Ander vervoer gekozen: meteen opnieuw berekenen
routeForm.addEventListener("change", (e) => {
    if (e.target.name === "vervoer" && actieveRoute) planRoute({ stil: volgen, vanaf: volgen ? mijnLocatie : null });
});

document.getElementById("btn-route-wissel").addEventListener("click", () => {
    let van = routePunten.van;
    let vanTekst = routeVanInput.value.trim();
    if (!vanTekst) {
        if (!mijnLocatie) {
            toast("Vul eerst een vertrekpunt in, of zet je locatie aan.", "info");
            return;
        }
        van = { latlng: mijnLocatie, label: t("Mijn locatie") };
        vanTekst = t("Mijn locatie");
    }
    const naarTekst = routeNaarInput.value.trim();
    routePunten.van = routePunten.naar && routePunten.naar.label === naarTekst ? routePunten.naar : null;
    routePunten.naar = van && van.label === vanTekst ? van : null;
    routeVanInput.value = naarTekst;
    routeNaarInput.value = vanTekst;
    routeStops.reverse();
    renderStops();
    if (actieveRoute) planRoute();
});

routeStappenLijst.addEventListener("click", (e) => {
    const li = e.target.closest("[data-stap]");
    if (!li || !actieveRoute) return;
    if (volgen) volgKaartMee = false;
    map.setView(actieveRoute.stappen[li.dataset.stap].locatie, 17);
});

routeWaarschuwing.addEventListener("click", (e) => {
    const knop = e.target.closest("[data-blokkade]");
    if (!knop) return;
    const melding = meldingen.find((m) => m.id === knop.dataset.blokkade);
    if (!melding) return;
    if (volgen) volgKaartMee = false;
    map.setView([melding.lat, melding.lng], 17);
    markers.get(melding.id)?.openPopup();
});

// --- Route volgen ---

function spreek(tekst) {
    if (!geluidAan || !("speechSynthesis" in window)) return;
    const uiting = new SpeechSynthesisUtterance(tekst);
    uiting.lang = spraakTaal();
    const stem = speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(taal));
    if (stem) uiting.voice = stem;
    speechSynthesis.speak(uiting);
}

// Scherm aan houden tijdens het volgen (waar de browser dat ondersteunt)
async function houdSchermAan() {
    try {
        schermSlot = await navigator.wakeLock?.request("screen");
    } catch {
        schermSlot = null;
    }
}

document.addEventListener("visibilitychange", () => {
    if (volgen && document.visibilityState === "visible") houdSchermAan();
});

const START_MARGE = 50; // meter: verder van het vertrekpunt dan dit = startpunt wordt een tussenstop

/**
 * Start het lopen van de route. Met `hervat` gaat een wandeling verder die al liep
 * (bijv. nadat de telefoon de pagina opnieuw laadde).
 */
async function startVolgen({ hervat = null, metWie = "" } = {}) {
    if (!actieveRoute) return;
    // De route zoals gekozen vastleggen, vóórdat het startpunt hieronder eventueel een tussenstop wordt
    const routeGegevens = huidigeRouteGegevens();
    const lijn = actieveRoute.coords;
    btnVolgen.disabled = true;
    try {
        await vraagLocatie();
    } catch {
        return; // melding over de locatie is al getoond
    } finally {
        btnVolgen.disabled = false;
    }

    // Sta je niet bij het gekozen vertrekpunt? Dan wordt dat vertrekpunt de eerste tussenstop
    // en loopt de route vanaf je huidige locatie, zodat je eerst naar het startpunt geleid wordt.
    const vanTekst = routeVanInput.value.trim();
    const startPunt = actieveRoute.punten?.[0]?.latlng || L.latLng(actieveRoute.coords[0]);
    // (Bij hervatten niet: dan ben je al onderweg en gaan de aanwijzingen verder waar je bent.)
    if (!hervat && vanTekst && mijnLocatie.distanceTo(startPunt) > START_MARGE) {
        routeStops.forEach((s) => (s.bezocht = false));
        voegStopToe({ latlng: L.latLng(startPunt), label: vanTekst }, { focus: false, vooraan: true });
        routeVanInput.value = ""; // leeg vertrekpunt = mijn locatie
        routePunten.van = null;
        werkOpslaanKnopBij();
        toast("Je staat nog niet bij het startpunt. We leiden je er eerst naartoe.", "info", 4000);
        btnVolgen.disabled = true;
        try {
            await planRoute({ vanaf: mijnLocatie, stil: true });
        } finally {
            btnVolgen.disabled = false;
        }
        if (!actieveRoute) return;
    }

    volgen = true;
    volgKaartMee = true;
    huidigeStap = -1;
    verVanRoute = false;
    aangekomen = false;
    document.getElementById("btn-eindpunt").classList.remove("aandacht");
    gewaarschuwd.clear();
    routeStops.forEach((s) => (s.bezocht = false));
    if (hervat) {
        // Tussenstops die al achter je liggen stil als bezocht markeren
        const plek = puntOpRoute(mijnLocatie, actieveRoute);
        (actieveRoute.stops || []).forEach((s, i) => {
            if (actieveRoute.stopPosities[i] < plek.positie - 25) s.bezocht = true;
        });
    }
    renderStops();
    actieveWandeling = hervat || beginWandeling(routeGegevens, lijn, metWie);
    document.body.classList.add("volg-modus");
    zetPlaatsModus(false);
    btnVolgen.textContent = "■ Stoppen";
    btnVolgen.classList.replace("btn-start", "btn-gevaar-vol");
    navStap.hidden = false;
    toonRouteWaarschuwing();
    houdSchermAan();

    map.setView(mijnLocatie, 17);
    volgUpdate();
}

function stopVolgen({ stil = false } = {}) {
    if (!volgen) return;
    volgen = false;
    beeindigWandeling();
    document.body.classList.remove("volg-modus");
    btnVolgen.textContent = "▶ Route starten";
    btnVolgen.classList.replace("btn-gevaar-vol", "btn-start");
    navStap.hidden = true;
    routeStappenLijst.querySelector(".nu")?.classList.remove("nu");
    if (!stil && "speechSynthesis" in window) speechSynthesis.cancel();
    schermSlot?.release().catch(() => {});
    schermSlot = null;
    if (actieveRoute) {
        toonSamenvatting(actieveRoute.afstand, actieveRoute.duur);
        toonRouteWaarschuwing();
    }
}

/** Wordt bij elke nieuwe locatie aangeroepen terwijl je een route volgt. */
const VER_VAN_ROUTE = 100; // meter: vanaf hier een melding "ver van de route"
const TERUG_OP_ROUTE = 40; // meter: weer zo dichtbij = terug op de route
let verVanRoute = false;
let aangekomen = false; // bestemming al gemeld (één keer per wandeling)

function volgUpdate() {
    if (!volgen || !actieveRoute || !mijnLocatie) return;
    const r = actieveRoute;
    const plek = puntOpRoute(mijnLocatie, r);

    if (volgKaartMee) map.panTo(mijnLocatie, { animate: true });

    // Bij een tussenstop aangekomen?
    (r.stops || []).forEach((stop, i) => {
        if (stop.bezocht || r.stopPosities[i] === undefined) return;
        const dichtbij = mijnLocatie.distanceTo(stop.punt.latlng) < 40;
        if (dichtbij || (plek.positie > r.stopPosities[i] - 25 && plek.afstand < 40)) {
            stop.bezocht = true;
            renderStops();
            tekenRoutes();
            toast(t("Tussenstop bereikt: {naam}", { naam: stop.punt.label }), "succes", 4000);
            spreek(t("Je bent bij tussenstop {naam}.", { naam: stop.punt.label }));
        }
    });

    // Aangekomen? Alleen melden: afronden doet de onderzoeker zelf met "Eindpunt bereikt".
    const bijEindpunt = mijnLocatie.distanceTo(r.coords.at(-1)) < 30 || (r.afstand - plek.positie < 25 && plek.afstand < 40);
    if (bijEindpunt && !aangekomen) {
        aangekomen = true;
        spreek(t("Je bent op je bestemming."));
        toast("Je bent op je bestemming. Tik op Eindpunt bereikt om de route af te ronden.", "succes", 8000);
        document.getElementById("btn-eindpunt").classList.add("aandacht");
    }

    // Van de route af wordt bewust níet opnieuw berekend: de vaste route blijft staan
    // en de aanwijzingen gaan verder vanaf het dichtstbijzijnde punt op de route.
    // Wel één melding als je ver weg bent; pas weer opnieuw na terugkeer op de route.
    if (!verVanRoute && plek.afstand > VER_VAN_ROUTE) {
        verVanRoute = true;
        toast("Je bent ver van de route. Loop terug naar de route.", "fout", 8000);
        spreek(t("Je bent ver van de route. Loop terug naar de route."));
    } else if (verVanRoute && plek.afstand < TERUG_OP_ROUTE) {
        verVanRoute = false;
        toast("Je bent weer op de route.", "succes", 3000);
    }

    // Resterende afstand en tijd
    const rest = Math.max(0, r.afstand - plek.positie);
    toonSamenvatting(rest, r.afstand ? (r.duur * rest) / r.afstand : 0);

    // Volgende aanwijzing
    let k = r.stappen.findIndex((s, i) => i > 0 && s.positie > plek.positie + 5);
    if (k === -1) k = r.stappen.length - 1;
    const stap = r.stappen[k];
    const totStap = Math.max(0, stap.positie - plek.positie);
    const drempel = NU_DREMPEL[gekozenVervoer()];

    document.getElementById("nav-pijl").textContent = stap.pijl;
    document.getElementById("nav-afstand").textContent = totStap < 15 ? t("Nu") : t("Over {afstand}", { afstand: formatAfstand(totStap) });
    document.getElementById("nav-tekst").textContent = stap.tekst;

    if (k !== huidigeStap) {
        huidigeStap = k;
        nuGezegd = totStap <= drempel;
        routeStappenLijst.querySelector(".nu")?.classList.remove("nu");
        const li = routeStappenLijst.querySelector(`[data-stap="${k}"]`);
        li?.classList.add("nu");
        li?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        const zin = stap.tekst.charAt(0).toLowerCase() + stap.tekst.slice(1);
        spreek(totStap > drempel ? t("Over {afstand}, {zin}.", { afstand: spreekAfstand(totStap), zin }) : `${stap.tekst}.`);
    } else if (!nuGezegd && totStap <= drempel) {
        nuGezegd = true;
        spreek(`${stap.tekst}.`);
    }

    // Waarschuwen voor obstakels die eraan komen
    for (const b of r.blokkades) {
        const vooruit = b.positie - plek.positie;
        if (vooruit > -20 && vooruit < 600 && !gewaarschuwd.has(b.melding.id)) {
            gewaarschuwd.add(b.melding.id);
            const hier = vooruit < 50;
            const waar = hier ? t("Hier") : t("Over {afstand}", { afstand: formatAfstand(vooruit) });
            const { nr, wat, impact } = b.melding;
            toast(t("{waar}: obstakel {nr} – {wat} (impact {impact}/5)", { waar, nr, wat, impact }), "fout", 8000);
            spreek(
                hier
                    ? t("Let op! Hier is een obstakel: {wat}.", { wat })
                    : t("Let op! Over {afstand} is een obstakel: {wat}.", { afstand: spreekAfstand(vooruit), wat })
            );
        }
    }
}

// Starten gaat via de introductiekaart; stoppen sluit af met de afsluitende kaart
btnVolgen.addEventListener("click", () => {
    if (!volgen) return openIntroKaart();
    stopVolgen();
    openAfsluitKaart();
});

// --- Knoppen tijdens het lopen ---

document.getElementById("btn-volg-obstakel").addEventListener("click", openSnelMelding);

// Opent de eerstvolgende opdracht die nog niet is ingevuld; zijn ze allemaal gedaan, dan een nieuwe.
// (Een specifieke opdracht kies je in de lijst onder de knoppen.)
document.getElementById("btn-volg-opdracht").addEventListener("click", () => {
    openOpdracht(opdrachten.find((o) => !o.gelukt) || null);
});

document.getElementById("btn-eindpunt").addEventListener("click", () => {
    stopVolgen({ stil: true });
    openAfsluitKaart();
});

document.getElementById("btn-volg-stop").addEventListener("click", async () => {
    const ja = await bevestig({
        titel: "Weet je zeker dat je deze route wil stoppen?",
        tekst: "De obstakels blijven opgeslagen.",
        okTekst: "Ja, stoppen",
        annuleerTekst: "Doorgaan",
        icoon: "🛑",
        gevaar: true,
    });
    if (ja) stopVolgen();
});

btnGeluid.addEventListener("click", () => {
    geluidAan = !geluidAan;
    btnGeluid.textContent = geluidAan ? "🔊" : "🔇";
    btnGeluid.setAttribute("aria-pressed", geluidAan);
    if (!geluidAan && "speechSynthesis" in window) speechSynthesis.cancel();
});

// Zelf de kaart verschuiven tijdens het volgen: niet meer automatisch meebewegen
// (de locatieknop zet het weer aan)
map.on("dragstart", () => {
    if (volgen) volgKaartMee = false;
});

// ---------- Opgeslagen routes ----------
// We bewaren alleen de punten en het vervoer, zodat bij openen de route (en blokkades) opnieuw berekend worden.
// Een opgeslagen route ziet er zo uit: { id, van: { lat, lng, label } | null (= mijn locatie), stops: [{ lat, lng, label }], naar: { lat, lng, label }, vervoer, opgeslagen }

// Alleen lopen staat aan; oude opgeslagen routes met auto/fiets vallen terug op lopen.
const VERVOER = {
    lopen: { label: "Lopen", icoon: "🚶" },
};
/**
 * Vaste routes: staan voor iedereen bovenaan de lijst en kunnen niet verwijderd of hernoemd worden.
 * Worden niet in localStorage bewaard. Een hoge `opgeslagen`-waarde houdt ze bovenaan (hoogste eerst).
 */
const VASTE_ROUTES = [
    {
        id: "vast-route-a",
        naam: "Route A Transect Walk Day",
        // Op de stoep aan de oostkant van de Parnassusweg (niet bij de trap naar de ondergrondse Brittenpassage)
        van: { lat: 52.3384, lng: 4.86897, label: "AH Benjamin Brittenstraat" },
        stops: [
            { lat: 52.33681, lng: 4.86832, label: "Vascobelo, Parnassusweg" },
            { lat: 52.33526, lng: 4.86834, label: "Daily Snacks, Parnassusweg" },
            // Langs de noordkant van De Boelelaan, zodat de route pas bij het zebrapad bij halte De Boelelaan/VU oversteekt
            { lat: 52.33522, lng: 4.867, label: "De Boelelaan (noordzijde)" },
        ],
        naar: { lat: 52.33489, lng: 4.86442, label: "De Boelelaan 1111A" },
        vervoer: "lopen",
        opgeslagen: Number.MAX_SAFE_INTEGER,
        vast: true,
    },
    {
        // Zelfde begin als Route A, maar aan de oostkant van de Parnassusweg
        id: "vast-route-b",
        naam: "Route B Transect Walk Day",
        van: { lat: 52.3384, lng: 4.86897, label: "Benjamin Brittenstraat 2B" },
        stops: [
            { lat: 52.33557, lng: 4.86929, label: "Parnassusweg 875" },
            // Langs de noordkant van De Boelelaan, zodat de route pas bij het zebrapad bij halte De Boelelaan/VU oversteekt
            { lat: 52.33522, lng: 4.867, label: "De Boelelaan (noordzijde)" },
        ],
        naar: { lat: 52.33489, lng: 4.86416, label: "De Boelelaan 1111C" },
        vervoer: "lopen",
        opgeslagen: Number.MAX_SAFE_INTEGER - 1, // onder Route A
        vast: true,
    },
];

const btnRouteOpslaan = document.getElementById("btn-route-opslaan");
const opgeslagenLijst = document.getElementById("lijst");

function laadRoutes() {
    try {
        return JSON.parse(localStorage.getItem(ROUTES_SLEUTEL)) || [];
    } catch {
        return [];
    }
}

function bewaarRoutes() {
    try {
        localStorage.setItem(ROUTES_SLEUTEL, JSON.stringify(opgeslagenRoutes.filter((r) => !r.vast)));
        return true;
    } catch (err) {
        console.warn("Opslaan mislukt", err);
        return false;
    }
}

let opgeslagenRoutes = [...VASTE_ROUTES, ...laadRoutes()];

const puntLabel = (p) => (p ? p.label : t("Mijn locatie"));
const zelfdePunt = (a, b) => (!a && !b) || (a && b && L.latLng(a).distanceTo(b) < 10);

/** De route zoals die nu in het paneel staat, of null als de velden niet meer bij de berekende route passen. */
function huidigeRouteGegevens() {
    if (!actieveRoute) return null;
    const vanTekst = routeVanInput.value.trim();
    const naarTekst = routeNaarInput.value.trim();
    const { van, naar } = routePunten;
    if (!naar || naar.label !== naarTekst) return null;
    if (vanTekst && (!van || van.label !== vanTekst)) return null;
    const gevuld = routeStops.filter((st) => st.input.value.trim());
    if (gevuld.some((st) => !st.punt || st.punt.label !== st.input.value.trim())) return null;
    const punt = (p) => ({ lat: p.latlng.lat, lng: p.latlng.lng, label: p.label });
    return {
        van: vanTekst ? punt(van) : null,
        stops: gevuld.map((st) => punt(st.punt)),
        naar: punt(naar),
        vervoer: gekozenVervoer(),
    };
}

function zoekOpgeslagen(g) {
    return opgeslagenRoutes.find(
        (r) =>
            r.vervoer === g.vervoer &&
            zelfdePunt(r.van, g.van) &&
            zelfdePunt(r.naar, g.naar) &&
            (r.stops || []).length === g.stops.length &&
            g.stops.every((st, i) => zelfdePunt(r.stops[i], st))
    );
}

function werkOpslaanKnopBij() {
    const g = huidigeRouteGegevens();
    const al = g && zoekOpgeslagen(g);
    btnRouteOpslaan.textContent = al ? "★ Opgeslagen" : "☆ Opslaan";
    btnRouteOpslaan.title = al?.vast
        ? "Vaste route: staat voor iedereen in de lijst"
        : al ? t('Opgeslagen als "{naam}" — tik om niet meer op te slaan', { naam: routeNaam(al) }) : "Route opslaan";
    btnRouteOpslaan.classList.toggle("opgeslagen", !!al);
    // Naam bovenaan het routepaneel: de opgeslagen naam, anders naar de bestemming
    const bestemming = routePunten.naar?.label || routeNaarInput.value.trim();
    document.getElementById("route-naam").textContent = al ? routeNaam(al) : bestemming ? t("Naar {bestemming}", { bestemming }) : "Route";
}

/** Naam van een opgeslagen route; oudere routes zonder naam heten naar hun bestemming. */
const routeNaam = (r) => r.naam || t("Naar {bestemming}", { bestemming: r.naar.label });

function renderOpgeslagen() {
    document.getElementById("aantal").textContent = opgeslagenRoutes.length;
    document.getElementById("leeg").hidden = opgeslagenRoutes.length > 0;

    opgeslagenLijst.innerHTML = [...opgeslagenRoutes]
        .sort((a, b) => b.opgeslagen - a.opgeslagen)
        .map((r) => {
            const v = VERVOER[r.vervoer] || VERVOER.lopen;
            return `
            <li class="route-item">
                <button class="lijst-item" type="button" data-route="${r.id}" style="--kleur:#5a5aa0">
                    <span class="lijst-icoon">${v.icoon}</span>
                    <span class="lijst-tekst">
                        <strong>${escapeHtml(routeNaam(r))}</strong>
                        <small>${escapeHtml(puntLabel(r.van))} → ${escapeHtml(r.naar.label)}</small>
                        ${r.stops?.length ? `<small>via ${r.stops.map((st) => escapeHtml(st.label)).join(", ")}</small>` : ""}
                        <span class="lijst-tags">
                            <span class="tag">${t(v.label)}</span>
                            <span class="tag">${r.vast ? t("Vaste route") : t("Opgeslagen {datum}", { datum: formatDatum(r.opgeslagen) })}</span>
                        </span>
                    </span>
                </button>
                ${
                    r.vast
                        ? ""
                        : `<span class="route-item-knoppen">
                    <button class="route-item-knop" type="button" data-hernoem-route="${r.id}" aria-label="${escapeHtml(t("Route {naam} hernoemen", { naam: routeNaam(r) }))}" title="Naam wijzigen">✏️</button>
                    <button class="route-item-knop" type="button" data-wis-route="${r.id}" aria-label="${escapeHtml(t("Route {naam} verwijderen", { naam: routeNaam(r) }))}" title="Verwijderen">🗑️</button>
                </span>`
                }
            </li>`;
        })
        .join("");
}

btnRouteOpslaan.addEventListener("click", async () => {
    const g = huidigeRouteGegevens();
    if (!g) {
        toast("Zoek de route eerst opnieuw, de velden zijn aangepast.", "info");
        return;
    }
    const al = zoekOpgeslagen(g);
    if (al?.vast) {
        toast("Dit is een vaste route en staat al voor iedereen in de lijst.", "info", 4000);
        return;
    }
    if (al) {
        opgeslagenRoutes = opgeslagenRoutes.filter((r) => r !== al);
        bewaarRoutes();
        toast("Route niet meer opgeslagen", "info", 3000);
    } else {
        const standaard = t("Naar {bestemming}", { bestemming: g.naar.label });
        const naam = await vraagTekst({
            titel: "Route opslaan",
            tekst: "Geef je route een naam, zodat je hem makkelijk terugvindt.",
            waarde: standaard,
            placeholder: "Bijv. Naar mijn werk",
            okTekst: "Opslaan",
            icoon: "⭐",
        });
        if (naam === null) return;
        opgeslagenRoutes = [
            ...opgeslagenRoutes,
            {
                id: crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
                naam: naam || standaard,
                ...g,
                opgeslagen: Date.now(),
            },
        ];
        if (!bewaarRoutes()) {
            opgeslagenRoutes = opgeslagenRoutes.slice(0, -1);
            toast("Opslaan mislukt: de opslag in deze browser is vol.", "fout", 8000);
            return;
        }
        toast(t('"{naam}" opgeslagen', { naam: naam || standaard }), "succes", 3000);
    }
    renderOpgeslagen();
    werkOpslaanKnopBij();
});

/** Opent een opgeslagen route in het routepaneel en berekent hem opnieuw. */
function openOpgeslagenRoute(r) {
    stopVolgen();
    wisRoute();
    openRoutePaneel();
    const punt = (p) => p && { latlng: L.latLng(p.lat, p.lng), label: p.label };
    routePunten.van = punt(r.van);
    routePunten.naar = punt(r.naar);
    routeVanInput.value = r.van ? r.van.label : "";
    routeNaarInput.value = r.naar.label;
    wisStops();
    (r.stops || []).forEach((st) => voegStopToe(punt(st), { focus: false }));
    const radio = routeForm.querySelector(`input[name="vervoer"][value="${r.vervoer}"]`);
    if (radio) radio.checked = true;
    return planRoute();
}

opgeslagenLijst.addEventListener("click", async (e) => {
    const hernoem = e.target.closest("[data-hernoem-route]");
    if (hernoem) {
        const r = opgeslagenRoutes.find((x) => x.id === hernoem.dataset.hernoemRoute);
        if (!r) return;
        const naam = await vraagTekst({
            titel: "Naam wijzigen",
            waarde: routeNaam(r),
            placeholder: "Bijv. Naar mijn werk",
            okTekst: "Opslaan",
        });
        if (!naam || naam === routeNaam(r)) return;
        const vorige = r.naam;
        r.naam = naam;
        if (!bewaarRoutes()) {
            r.naam = vorige;
            toast("Opslaan mislukt: de opslag in deze browser is vol.", "fout", 8000);
            return;
        }
        renderOpgeslagen();
        werkOpslaanKnopBij();
        return;
    }
    const wis = e.target.closest("[data-wis-route]");
    if (wis) {
        const r = opgeslagenRoutes.find((x) => x.id === wis.dataset.wisRoute);
        if (!r) return;
        bevestig({
            titel: "Route verwijderen?",
            tekst: t('"{naam}" wordt uit je opgeslagen routes gehaald.', { naam: routeNaam(r) }),
            okTekst: "Ja, verwijderen",
            icoon: "🗑️",
            gevaar: true,
        }).then((ja) => {
            if (!ja) return;
            opgeslagenRoutes = opgeslagenRoutes.filter((x) => x.id !== r.id);
            bewaarRoutes();
            renderOpgeslagen();
            toast("Route verwijderd", "succes", 3000);
        });
        return;
    }
    const knop = e.target.closest("[data-route]");
    const r = knop && opgeslagenRoutes.find((x) => x.id === knop.dataset.route);
    if (r) openOpgeslagenRoute(r);
});

// Opslaan-knop bijwerken als er een nieuwe route getoond wordt of de velden veranderen
routeForm.addEventListener("input", werkOpslaanKnopBij);
routeForm.addEventListener("change", werkOpslaanKnopBij);

renderOpgeslagen();

// ---------- Hier melden (tijdens het volgen van een route) ----------
// Opent het gewone meldformulier op de plek waar je was toen je op de knop drukte.

/** Straatnaam en plaats bij een punt (OpenStreetMap). */
async function wegnaamBij(punt) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=17&lat=${punt.lat}&lon=${punt.lng}`;
        const antwoord = await fetchMetTimeout(url, 5_000, { headers: { "Accept-Language": taal } });
        const { address: a = {} } = await antwoord.json();
        const weg = a.road || a.pedestrian || a.cycleway || a.footway || a.path;
        const plaats = a.village || a.town || a.city || a.municipality;
        return weg ? [weg, plaats].filter(Boolean).join(", ") : null;
    } catch {
        return null;
    }
}

async function openSnelMelding() {
    let hier;
    try {
        const p = await vraagLocatie();
        hier = L.latLng(p.lat, p.lng);
    } catch {
        return; // melding over de locatie is al getoond
    }
    openFormulier(hier);
}

// ---------- Opdrachtkaarten ----------
// Vooraf: opdracht + locatie. Tijdens de route: lukte het, hoe ging het, obstakel, opname.
// Bewaard in deze browser, los van de routes, zodat ze een herstart van de pagina overleven.

const OPDRACHTEN_SLEUTEL = "nwo-beat-opdrachten";
const GELUKT_LABEL = { zelfstandig: "✓ Zelfstandig", "met-hulp": "Met hulp", niet: "Niet gelukt" };

const opdrachtDialoog = document.getElementById("opdracht-dialoog");
const opdrachtForm = document.getElementById("opdracht-form");
const opdrachtenLijst = document.getElementById("opdrachten-lijst");
const opdrachtZin = document.getElementById("opdracht-zin");
const btnOpdrachtVerwijder = document.getElementById("btn-opdracht-verwijder");
const opdrachtOpname = maakOpnameBlok(opdrachtDialoog.querySelector("[data-opname]"));

function laadOpdrachten() {
    try {
        return JSON.parse(localStorage.getItem(OPDRACHTEN_SLEUTEL)) || [];
    } catch {
        return [];
    }
}

function bewaarOpdrachten() {
    try {
        localStorage.setItem(OPDRACHTEN_SLEUTEL, JSON.stringify(opdrachten));
        return true;
    } catch (err) {
        console.warn("Opslaan mislukt", err);
        return false;
    }
}

let opdrachten = laadOpdrachten();
let opdrachtBewerkId = null;
let opdrachtGewijzigd = false;

function renderOpdrachten() {
    document.getElementById("opdrachten-aantal").textContent = opdrachten.length;
    document.getElementById("opdrachten-leeg").hidden = opdrachten.length > 0;
    opdrachtenLijst.innerHTML = opdrachten
        .map((o, i) => {
            const tags = [
                `<span class="tag ${o.gelukt ? `tag-${o.gelukt}` : ""}">${o.gelukt ? GELUKT_LABEL[o.gelukt] : "Nog te doen"}</span>`,
                o.obstakel ? '<span class="tag tag-obstakel">Obstakel</span>' : "",
                o.geluiden?.length ? `<span class="tag">${t(o.geluiden.length === 1 ? "{n} opname" : "{n} opnames", { n: o.geluiden.length })}</span>` : "",
            ].join("");
            return `
            <li>
                <button class="opdracht-item" type="button" data-opdracht="${o.id}">
                    <span class="opdracht-nr">${i + 1}</span>
                    <span class="lijst-tekst">
                        <strong>${escapeHtml(o.opdracht)}</strong>
                        ${o.locatie ? `<small>${escapeHtml(o.locatie)}</small>` : ""}
                        <span class="lijst-tags">${tags}</span>
                    </span>
                </button>
            </li>`;
        })
        .join("");
}

/** "Een kaartje kopen" → "een kaartje kopen", voor in de zin die je tegen de expert zegt. */
function werkOpdrachtZinBij() {
    const tekst = opdrachtForm.elements.opdracht.value.trim().replace(/[.!]+$/, "");
    opdrachtZin.textContent = tekst ? tekst.charAt(0).toLowerCase() + tekst.slice(1) : "[opdracht]";
}

function openOpdracht(opdracht = null) {
    opdrachtForm.reset();
    opdrachtBewerkId = opdracht?.id || null;
    if (opdracht) {
        for (const [veld, waarde] of Object.entries(opdracht)) {
            const el = opdrachtForm.elements[veld];
            if (!el || waarde == null) continue;
            if (el.type === "checkbox") el.checked = !!waarde;
            else el.value = waarde;
        }
    }
    const nr = opdracht ? opdrachten.indexOf(opdracht) + 1 : opdrachten.length + 1;
    document.getElementById("opdracht-titel").textContent = t("Opdrachtkaart {nr}", { nr });
    btnOpdrachtVerwijder.hidden = !opdracht;
    opdrachtOpname.laad(opdracht?.geluiden || []);
    werkOpdrachtZinBij();
    opdrachtForm.querySelectorAll(".veld-fout").forEach((el) => el.remove());
    opdrachtForm.querySelectorAll(".ongeldig").forEach((el) => el.classList.remove("ongeldig"));
    opdrachtGewijzigd = false;
    opdrachtDialoog.showModal();
    opdrachtDialoog.querySelector(".dialoog-inhoud").scrollTop = 0;
    // Nieuwe opdracht: meteen typen. Tijdens de route: deel 1 staat al, dus naar "Tijdens de route".
    if (!opdracht) opdrachtForm.elements.opdracht.focus();
    else if (volgen) opdrachtForm.querySelector(".zeg-tegen").scrollIntoView({ block: "start" });
}

async function probeerOpdrachtTeSluiten() {
    if (opdrachtGewijzigd || opdrachtOpname.heeftNieuw()) {
        const weggooien = await bevestig({
            titel: "Wijzigingen weggooien?",
            tekst: "Je hebt dingen ingevuld die nog niet zijn opgeslagen.",
            okTekst: "Weggooien",
            annuleerTekst: "Verder invullen",
            icoon: "📝",
            gevaar: true,
        });
        if (!weggooien) return;
    }
    opdrachtDialoog.close();
}

opdrachtForm.addEventListener("input", (e) => {
    opdrachtGewijzigd = true;
    if (e.target.name === "opdracht") {
        werkOpdrachtZinBij();
        const houder = e.target.closest(".ongeldig");
        if (houder) {
            houder.classList.remove("ongeldig");
            if (houder.nextElementSibling?.classList.contains("veld-fout")) houder.nextElementSibling.remove();
        }
    }
});

opdrachtForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await opdrachtOpname.stop(); // lopende opname eerst afronden
    const data = Object.fromEntries(new FormData(opdrachtForm));
    if (!data.opdracht.trim()) {
        const veld = opdrachtForm.elements.opdracht;
        if (!veld.closest(".ongeldig")) toonVeldFout(veld, "Beschrijf kort wat de expert moet doen.");
        veld.scrollIntoView({ behavior: "smooth", block: "center" });
        veld.focus({ preventScroll: true });
        return;
    }

    const opdracht = {
        id: opdrachtBewerkId || crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
        opdracht: data.opdracht.trim(),
        locatie: data.locatie.trim(),
        gelukt: data.gelukt || null,
        hoe: data.hoe.trim(),
        obstakel: data.obstakel.trim(),
        duur: data.duur || null,
        geluiden: opdrachtOpname.lijst(),
        ...opnameGegevens(data),
        bijgewerkt: new Date().toISOString(),
    };

    const vorige = opdrachten;
    opdrachten = opdrachtBewerkId
        ? opdrachten.map((o) => (o.id === opdrachtBewerkId ? opdracht : o))
        : [...opdrachten, opdracht];
    if (!bewaarOpdrachten()) {
        opdrachten = vorige;
        toast("Opslaan mislukt: de opslag in deze browser is vol.", "fout", 8000);
        return;
    }
    opdrachtOpname.commit();
    opdrachtDialoog.close();
    renderOpdrachten();
    toast(opdrachtBewerkId ? "Opdracht bijgewerkt" : "Opdracht toegevoegd", "succes", 3000);
});

btnOpdrachtVerwijder.addEventListener("click", async () => {
    const o = opdrachten.find((x) => x.id === opdrachtBewerkId);
    if (!o) return;
    const ja = await bevestig({
        titel: "Opdracht verwijderen?",
        tekst: t('"{opdracht}" en alles wat je erbij hebt ingevuld wordt verwijderd.', { opdracht: o.opdracht }),
        okTekst: "Ja, verwijderen",
        icoon: "🗑️",
        gevaar: true,
    });
    if (!ja) return;
    opdrachten = opdrachten.filter((x) => x.id !== o.id);
    bewaarOpdrachten();
    wisGeluiden((o.geluiden || []).map((g) => g.id));
    opdrachtDialoog.close();
    renderOpdrachten();
    toast("Opdracht verwijderd", "succes", 3000);
});

opdrachtDialoog.querySelectorAll("[data-opdracht-sluit]").forEach((k) => k.addEventListener("click", probeerOpdrachtTeSluiten));
opdrachtDialoog.addEventListener("cancel", (e) => {
    e.preventDefault();
    probeerOpdrachtTeSluiten();
});
opdrachtDialoog.addEventListener("close", () => {
    stopDicteren();
    opdrachtOpname.afsluiten();
    opdrachtDialoog.querySelector(".dicteer-status").hidden = true;
});

document.getElementById("btn-opdracht-nieuw").addEventListener("click", () => openOpdracht());
opdrachtenLijst.addEventListener("click", (e) => {
    const knop = e.target.closest("[data-opdracht]");
    const o = knop && opdrachten.find((x) => x.id === knop.dataset.opdracht);
    if (o) openOpdracht(o);
});

renderOpdrachten();

// ---------- Introductiekaart en afsluitende kaart ----------
// "Route volgen" opent eerst de introductiekaart; aankomen of stoppen opent de afsluitende kaart.

const introDialoog = document.getElementById("intro-dialoog");
const afsluitDialoog = document.getElementById("afsluit-dialoog");

// ---------- Wandelingen (gelopen routes) ----------
// Elke keer dat een route gestart wordt, ontstaat een wandeling. Obstakels die je tijdens het lopen meldt
// krijgen het id van de wandeling mee; het nagesprek ook. De wandeling staat meteen in localStorage,
// zodat er niets loskomt als de telefoon de pagina onderweg opnieuw laadt (bijv. na het wisselen naar de camera-app).
// { id, naam, routeId, route, lijn, metWie, start, einde, ervaring, aanvulling, obstakelIds? (oude nagesprekken) }

const WANDELINGEN_SLEUTEL = "nwo-beat-wandelingen";

function laadWandelingen() {
    try {
        return JSON.parse(localStorage.getItem(WANDELINGEN_SLEUTEL)) || [];
    } catch {
        return [];
    }
}

function bewaarWandelingen() {
    try {
        localStorage.setItem(WANDELINGEN_SLEUTEL, JSON.stringify(wandelingen));
        return true;
    } catch (err) {
        console.warn("Opslaan mislukt", err);
        return false;
    }
}

let wandelingen = laadWandelingen();
let actieveWandeling = null; // loopt nu
let laatsteWandeling = null; // net afgelopen, voor de afsluitende kaart

/** Obstakels van een wandeling, op nummer. */
function obstakelsVan(w) {
    return meldingen
        .filter((m) => m.wandelingId === w.id || w.obstakelIds?.includes(m.id))
        .sort((a, b) => (Number(a.nr) || 0) - (Number(b.nr) || 0));
}

const nagesprekVan = (w) => nagesprekken.find((n) => n.wandelingId === w.id);

function beginWandeling(g, lijn, metWie) {
    const opgeslagen = g && zoekOpgeslagen(g);
    const bestemming = g?.naar.label || routeNaarInput.value.trim();
    // Lijn van de route voor het kaartje bij Afgeronde routes (afgerond, en bij lange routes uitgedund)
    const stap = Math.ceil(lijn.length / 800) || 1;
    const w = {
        id: nieuwId(),
        naam: opgeslagen ? routeNaam(opgeslagen) : bestemming ? t("Naar {bestemming}", { bestemming }) : "Route",
        routeId: opgeslagen?.id || "",
        route: g,
        lijn: lijn.filter((_, i) => i % stap === 0 || i === lijn.length - 1).map(([lat, lng]) => [+lat.toFixed(5), +lng.toFixed(5)]),
        metWie: metWie.trim(),
        start: new Date().toISOString(),
        einde: null,
    };
    wandelingen = [...wandelingen, w];
    bewaarWandelingen();
    return w;
}

function beeindigWandeling() {
    if (!actieveWandeling) return;
    actieveWandeling.einde = new Date().toISOString();
    laatsteWandeling = actieveWandeling;
    actieveWandeling = null;
    bewaarWandelingen();
    werkAfgerondBij();
}

/** De pagina is opnieuw geladen terwijl er een wandeling liep: verdergaan of afronden. */
async function vraagWandelingHervatten(w) {
    const hervatten = await bevestig({
        titel: "Wandeling hervatten?",
        tekst: t('De wandeling "{naam}" is nog niet afgerond. Wil je verdergaan waar je was?', { naam: w.naam }),
        okTekst: "▶ Hervatten",
        annuleerTekst: "Afronden",
        icoon: "🚶",
    });
    if (!hervatten || !w.route) {
        w.einde = new Date().toISOString();
        bewaarWandelingen();
        laatsteWandeling = w;
        werkAfgerondBij();
        openAfsluitKaart();
        return;
    }
    await openOpgeslagenRoute(w.route);
    if (!actieveRoute) {
        toast("De route kon niet opnieuw berekend worden. Probeer het zo nog eens.", "fout");
        return;
    }
    await startVolgen({ hervat: w });
}

function openIntroKaart() {
    if (!actieveRoute) return;
    introDialoog.querySelector("form").reset();
    introDialoog.returnValue = "";
    const tip = document.getElementById("intro-opdrachten");
    tip.hidden = opdrachten.length === 0;
    tip.textContent = t(opdrachten.length === 1 ? "Op deze route staat 1 opdracht: {lijst}." : "Op deze route staan {n} opdrachten: {lijst}.", {
        n: opdrachten.length,
        lijst: opdrachten.map((o) => o.opdracht).join("; "),
    });
    introDialoog.showModal();
    introDialoog.querySelector(".dialoog-inhoud").scrollTop = 0;
}

introDialoog.addEventListener("close", () => {
    if (introDialoog.returnValue !== "start") return;
    startVolgen({ metWie: introDialoog.querySelector('[name="metWie"]').value });
});

function openAfsluitKaart() {
    afsluitDialoog.querySelector("form").reset();
    afsluitDialoog.returnValue = "";
    const w = laatsteWandeling;
    const obstakels = w ? obstakelsVan(w) : [];
    const nieuw = obstakels.length;
    const klaar = opdrachten.filter((o) => o.gelukt).length;
    const delen = [t(nieuw === 1 ? "{n} obstakel vastgelegd" : "{n} obstakels vastgelegd", { n: nieuw })];
    if (opdrachten.length) delen.push(t("{klaar} van {n} opdrachten ingevuld", { klaar, n: opdrachten.length }));
    const opnames = w
        ? [...obstakels, ...opdrachten].flatMap((x) => x.geluiden || []).filter((g) => g.tijd >= w.start).length
        : 0;
    delen.push(t(opnames === 1 ? "{n} geluidsopname" : "{n} geluidsopnames", { n: opnames }));
    document.getElementById("afsluit-samenvatting").textContent = t("Onderweg: {delen}.", { delen: delen.join(" · ") });
    afsluitDialoog.showModal();
    afsluitDialoog.querySelector(".dialoog-inhoud").scrollTop = 0;
}

// ---------- Nagesprekken ----------
// De nagesprekkaart om een nagesprek te houden of in te plannen. Een nagesprek hoort bij een wandeling (zie Afgeronde routes).

const NAGESPREKKEN_SLEUTEL = "nwo-beat-nagesprekken";

const nagesprekDialoog = document.getElementById("nagesprek-dialoog");
const nagesprekForm = document.getElementById("nagesprek-form");
const btnNagesprekVerwijder = document.getElementById("btn-nagesprek-verwijder");
const nagesprekOpname = maakOpnameBlok(nagesprekDialoog.querySelector("[data-opname]"));

function laadNagesprekken() {
    try {
        return JSON.parse(localStorage.getItem(NAGESPREKKEN_SLEUTEL)) || [];
    } catch {
        return [];
    }
}

function bewaarNagesprekken() {
    try {
        localStorage.setItem(NAGESPREKKEN_SLEUTEL, JSON.stringify(nagesprekken));
        return true;
    } catch (err) {
        console.warn("Opslaan mislukt", err);
        return false;
    }
}

let nagesprekken = laadNagesprekken();
let nagesprekBewerkId = null;
let nagesprekGewijzigd = false;
let nagesprekWandelingId = null; // de wandeling (afgeronde route) waar het geopende nagesprek over gaat

/** Lijst met obstakels als knoppen (nagesprekkaart en afgeronde route). */
function obstakelKnoppenHtml(lijst, attribuut, titel, pijl) {
    return lijst
        .map((m) => {
            const impact = impactVan(m);
            const details = [m.adres || m.locatie, m.waarom].filter(Boolean);
            return `
            <li><button type="button" ${attribuut}="${m.id}" style="--kleur:${impact.kleur}" title="${escapeHtml(t(titel))}">
                <span class="obstakel-emoji" aria-hidden="true">${impact.emoji}</span>
                <span class="obstakel-tekst">
                    <b>${escapeHtml(m.wat)}</b>
                    <small>${escapeHtml(t("Obstakel {nr} · impact {impact}/5", { nr: m.nr ?? "?", impact: m.impact }))}</small>
                    ${details.map((d) => `<small>${escapeHtml(d)}</small>`).join("")}
                </span>
                ${m.fotos?.length ? `<img src="${m.fotos[0]}" alt="">` : ""}
                <span class="obstakel-pijl" aria-hidden="true">${pijl}</span>
            </button></li>`;
        })
        .join("");
}

/** Toont in de nagesprekkaart de obstakels van de wandeling (verwijderde obstakels vallen weg). */
function renderNagesprekObstakels() {
    const w = wandelingen.find((x) => x.id === nagesprekWandelingId);
    const lijst = w ? obstakelsVan(w) : [];
    document.getElementById("nagesprek-obstakels-blok").hidden = lijst.length === 0;
    document.getElementById("nagesprek-obstakels").innerHTML = obstakelKnoppenHtml(lijst, "data-nagesprek-obstakel", "Obstakel bewerken", "✎");
}

/** "di 25 nov., 14:00" — of null als er geen datum is. */
function afspraakTekst(n) {
    if (!n.datum) return null;
    const datum = new Date(`${n.datum}T${n.tijd || "12:00"}`);
    const dag = datum.toLocaleDateString(taalLocale(), { weekday: "short", day: "numeric", month: "short" });
    return n.tijd ? `${dag}, ${n.tijd}` : dag;
}

function werkAfspraakVeldenBij() {
    const later = nagesprekForm.elements.moment.value === "later";
    nagesprekForm.querySelector("[data-alleen-later]").hidden = !later;
}

const nagesprekRouteKeuze = document.getElementById("nagesprek-route");
const ZELF_TYPEN = "__zelf";

/** Vult de keuzelijst met de opgeslagen routes (nieuwste eerst) en de optie "Zelf typen". */
function vulNagesprekRoutes() {
    const routes = [...opgeslagenRoutes].sort((a, b) => b.opgeslagen - a.opgeslagen);
    nagesprekRouteKeuze.innerHTML =
        `<option value="">— Kies een opgeslagen route —</option>` +
        routes.map((r) => `<option value="${r.id}">${escapeHtml(routeNaam(r))}</option>`).join("") +
        `<option value="${ZELF_TYPEN}">Zelf typen</option>`;
}

/** Het tekstvak voor de naam van de wandeling is alleen zichtbaar bij "Zelf typen". */
function werkWandelingVeldBij() {
    nagesprekForm.elements.wandeling.hidden = nagesprekRouteKeuze.value !== ZELF_TYPEN;
}

nagesprekRouteKeuze.addEventListener("change", () => {
    const veld = nagesprekForm.elements.wandeling;
    const r = opgeslagenRoutes.find((x) => x.id === nagesprekRouteKeuze.value);
    if (r) veld.value = routeNaam(r);
    else if (nagesprekRouteKeuze.value === ZELF_TYPEN) {
        veld.value = "";
        werkWandelingVeldBij();
        veld.focus();
        return;
    } else veld.value = "";
    werkWandelingVeldBij();
});

/** Opent de nagesprekkaart: een bestaand gesprek, of een nieuw met een paar velden alvast ingevuld. */
function openNagesprek(nagesprek = null, voorinvullen = {}) {
    nagesprekForm.reset();
    vulNagesprekRoutes();
    nagesprekBewerkId = nagesprek?.id || null;
    const waarden = nagesprek || { gehouden: voorinvullen.moment === "direct", ...voorinvullen };
    for (const [veld, waarde] of Object.entries(waarden)) {
        const el = nagesprekForm.elements[veld];
        if (!el || waarde == null) continue;
        if (el.type === "checkbox") el.checked = !!waarde;
        else el.value = waarde;
    }
    // Geen (bestaande) route gekozen maar wel een naam, of nog geen routes opgeslagen: dan is het "Zelf typen".
    if (!nagesprekRouteKeuze.value && (nagesprekForm.elements.wandeling.value.trim() || !opgeslagenRoutes.length)) {
        nagesprekRouteKeuze.value = ZELF_TYPEN;
    }
    werkWandelingVeldBij();
    werkAfspraakVeldenBij();
    btnNagesprekVerwijder.hidden = !nagesprek;
    // Hoort het gesprek bij een gelopen route, dan staat de wandeling al vast en hoef je die niet te kiezen
    nagesprekWandelingId = nagesprek?.wandelingId || voorinvullen.wandelingId || null;
    document.getElementById("nagesprek-wandeling-blok").hidden = !!nagesprekWandelingId;
    renderNagesprekObstakels();
    nagesprekOpname.laad(nagesprek?.geluiden || []);
    nagesprekGewijzigd = false;
    nagesprekDialoog.showModal();
    nagesprekDialoog.querySelector(".dialoog-inhoud").scrollTop = 0;
}

async function probeerNagesprekTeSluiten() {
    if (nagesprekGewijzigd || nagesprekOpname.heeftNieuw()) {
        const weggooien = await bevestig({
            titel: "Wijzigingen weggooien?",
            tekst: "Je hebt dingen ingevuld die nog niet zijn opgeslagen.",
            okTekst: "Weggooien",
            annuleerTekst: "Verder invullen",
            icoon: "📝",
            gevaar: true,
        });
        if (!weggooien) return;
    }
    nagesprekDialoog.close();
}

// Obstakel in de nagesprekkaart aanklikken: het obstakelformulier opent erbovenop om te bewerken of aan te vullen
document.getElementById("nagesprek-obstakels").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-nagesprek-obstakel]");
    const m = knop && meldingen.find((x) => x.id === knop.dataset.nagesprekObstakel);
    if (m) openFormulier(L.latLng(m.lat, m.lng), m);
});
// Obstakelformulier dicht (opgeslagen of verwijderd): de lijst in een open nagesprekkaart bijwerken
dialoog.addEventListener("close", () => {
    if (nagesprekDialoog.open) renderNagesprekObstakels();
});

nagesprekForm.addEventListener("input", () => (nagesprekGewijzigd = true));
nagesprekForm.addEventListener("change", (e) => {
    if (e.target.name === "moment") werkAfspraakVeldenBij();
});

nagesprekForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await nagesprekOpname.stop(); // lopende opname eerst afronden
    const data = Object.fromEntries(new FormData(nagesprekForm));
    const later = data.moment === "later";
    const vorig = nagesprekken.find((n) => n.id === nagesprekBewerkId);
    const nu = new Date().toISOString();
    const nagesprek = {
        id: nagesprekBewerkId || nieuwId(),
        wandeling: data.wandeling.trim(),
        routeId: data.routeId === ZELF_TYPEN ? "" : data.routeId || "",
        metWie: (data.metWie || "").trim(),
        moment: data.moment || "direct",
        datum: later ? data.datum : "",
        tijd: later ? data.tijd : "",
        plek: later ? data.plek.trim() : "",
        gehouden: !!data.gehouden,
        ervaring: data.ervaring.trim(),
        aanvulling: data.aanvulling.trim(),
        notities: data.notities.trim(),
        opnameGestopt: !!data.opnameGestopt,
        bedankt: !!data.bedankt,
        vervolgUitgelegd: !!data.vervolgUitgelegd,
        geluiden: nagesprekOpname.lijst(),
        wandelingId: nagesprekWandelingId,
        aangemaakt: vorig?.aangemaakt || nu,
        bijgewerkt: nu,
    };

    const vorige = nagesprekken;
    nagesprekken = vorig ? nagesprekken.map((n) => (n.id === vorig.id ? nagesprek : n)) : [...nagesprekken, nagesprek];
    if (!bewaarNagesprekken()) {
        nagesprekken = vorige;
        toast("Opslaan mislukt: de opslag in deze browser is vol.", "fout", 8000);
        return;
    }
    nagesprekOpname.commit();
    nagesprekDialoog.close();
    werkAfgerondBij();
    toast(nagesprek.gehouden ? "Nagesprek opgeslagen" : "Nagesprek ingepland", "succes", 3000);
});

btnNagesprekVerwijder.addEventListener("click", async () => {
    const n = nagesprekken.find((x) => x.id === nagesprekBewerkId);
    if (!n) return;
    const ja = await bevestig({
        titel: "Nagesprek verwijderen?",
        tekst: "Het nagesprek, je aantekeningen en de opnames worden verwijderd.",
        okTekst: "Ja, verwijderen",
        icoon: "🗑️",
        gevaar: true,
    });
    if (!ja) return;
    nagesprekken = nagesprekken.filter((x) => x.id !== n.id);
    bewaarNagesprekken();
    wisGeluiden((n.geluiden || []).map((g) => g.id));
    nagesprekDialoog.close();
    werkAfgerondBij();
    toast("Nagesprek verwijderd", "succes", 3000);
});

nagesprekDialoog.querySelectorAll("[data-nagesprek-sluit]").forEach((k) => k.addEventListener("click", probeerNagesprekTeSluiten));
nagesprekDialoog.addEventListener("cancel", (e) => {
    e.preventDefault();
    probeerNagesprekTeSluiten();
});
nagesprekDialoog.addEventListener("close", () => {
    stopDicteren();
    nagesprekOpname.afsluiten();
    nagesprekDialoog.querySelector(".dicteer-status").hidden = true;
});

// --- Oude nagesprekken (van vóór de wandelingen) een eigen afgeronde route geven ---
// Zonder vastgelegde obstakels nemen we de obstakels die dezelfde dag vóór het nagesprek zijn gemeld
// (en na een eventueel eerder nagesprek die dag).

function koppelOudeNagesprekken() {
    const dag = (iso) => new Date(iso).toDateString();
    let vorige = null;
    let gewijzigd = false;
    for (const n of [...nagesprekken].sort((a, b) => (a.aangemaakt || "").localeCompare(b.aangemaakt || ""))) {
        if (!n.wandelingId && n.aangemaakt) {
            const vanaf = vorige && dag(vorige) === dag(n.aangemaakt) ? vorige : "";
            const obstakelIds = n.obstakelIds?.length
                ? n.obstakelIds
                : meldingen
                      .filter((m) => !m.wandelingId && m.aangemaakt && dag(m.aangemaakt) === dag(n.aangemaakt))
                      .filter((m) => m.aangemaakt > vanaf && m.aangemaakt <= n.aangemaakt)
                      .map((m) => m.id);
            const w = {
                id: nieuwId(),
                naam: n.wandeling || "Nagesprek",
                routeId: n.routeId || "",
                metWie: n.metWie || "",
                start: null,
                einde: n.aangemaakt,
                obstakelIds,
            };
            wandelingen.push(w);
            n.wandelingId = w.id;
            gewijzigd = true;
        }
        vorige = n.aangemaakt || vorige;
    }
    if (gewijzigd) {
        bewaarWandelingen();
        bewaarNagesprekken();
    }
}

// ---------- Afgeronde routes ----------
// Menu in de zijkolom met alle gelopen routes. Een route openen toont de obstakels ervan op de kaart
// (en in een lijst) en het nagesprek: opnames terugluisteren, aantekeningen bekijken en aanvullen.

const afgerondPaneel = document.getElementById("afgerond-paneel");
const afgerondLijst = document.getElementById("afgerond-lijst");
const wandelingPaneel = document.getElementById("wandeling-paneel");
const wandelingNagesprek = document.getElementById("wandeling-nagesprek");
const wandelingLaag = L.layerGroup().addTo(map);
let getoondeWandeling = null; // open afgeronde route: de kaart toont dan alleen de obstakels daarvan

/** Afgeronde wandelingen waarin iets is vastgelegd, nieuwste eerst. */
function afgerondeWandelingen() {
    const wanneer = (w) => w.start || w.einde || "";
    return wandelingen
        .filter((w) => w.einde && (obstakelsVan(w).length || nagesprekVan(w) || w.ervaring || w.aanvulling))
        .sort((a, b) => wanneer(b).localeCompare(wanneer(a)));
}

function nagesprekTag(n) {
    if (!n) return `<span class="tag">${t("Nog geen nagesprek")}</span>`;
    return n.gehouden
        ? `<span class="tag tag-actief">${t("✓ Nagesprek gehouden")}</span>`
        : `<span class="tag tag-gepland">${t("Nagesprek gepland")}</span>`;
}

function renderAfgerond() {
    const lijst = afgerondeWandelingen();
    document.getElementById("afgerond-aantal").textContent = lijst.length;
    document.getElementById("afgerond-leeg").hidden = lijst.length > 0;
    afgerondLijst.innerHTML = lijst
        .map((w) => {
            const n = nagesprekVan(w);
            const wie = n?.metWie || w.metWie;
            const aantal = obstakelsVan(w).length;
            return `
            <li>
                <button class="lijst-item" type="button" data-wandeling="${w.id}" style="--kleur:var(--actief)">
                    <span class="lijst-icoon">🏁</span>
                    <span class="lijst-tekst">
                        <strong>${escapeHtml(w.naam)}</strong>
                        ${wie ? `<small>${escapeHtml(t("Met {wie}", { wie }))}</small>` : ""}
                        <small>${escapeHtml(formatDatum(w.start || w.einde))}</small>
                        <span class="lijst-tags">
                            <span class="tag">${escapeHtml(t(aantal === 1 ? "{n} obstakel" : "{n} obstakels", { n: aantal }))}</span>
                            ${nagesprekTag(n)}
                        </span>
                    </span>
                </button>
            </li>`;
        })
        .join("");
}

/** Antwoorden als lijstje (alleen wat is ingevuld). */
function antwoordenHtml(regels) {
    const gevuld = regels.filter(([, waarde]) => waarde);
    if (!gevuld.length) return "";
    return `<dl>${gevuld.map(([label, waarde]) => `<dt>${escapeHtml(t(label))}</dt><dd>${escapeHtml(waarde)}</dd>`).join("")}</dl>`;
}

/** Vult het paneel van de geopende afgeronde route (obstakels en nagesprek). */
function renderWandeling() {
    const w = getoondeWandeling;
    if (!w) return;
    const n = nagesprekVan(w);
    const obstakels = obstakelsVan(w);
    const wie = n?.metWie || w.metWie;
    document.getElementById("wandeling-naam").textContent = w.naam;
    document.getElementById("wandeling-info").textContent = [wie && t("Met {wie}", { wie }), formatDatum(w.start || w.einde)]
        .filter(Boolean)
        .join(" · ");
    document.getElementById("wandeling-obstakels-aantal").textContent = obstakels.length;
    document.getElementById("wandeling-obstakels-leeg").hidden = obstakels.length > 0;
    document.getElementById("wandeling-obstakels").innerHTML = obstakelKnoppenHtml(obstakels, "data-wandeling-obstakel", "Toon op de kaart", "›");

    wandelingNagesprek.querySelectorAll("audio[src^='blob:']").forEach((a) => URL.revokeObjectURL(a.src));
    if (!n) {
        wandelingNagesprek.innerHTML = `
            <p>${t("Nog geen nagesprek.")}</p>
            ${antwoordenHtml([["Hoe was de route?", w.ervaring], ["Nog iets vergeten?", w.aanvulling]])}
            <div class="nagesprek-knoppen">
                <button class="btn btn-primary" type="button" data-wandeling-nagesprek="direct">${t("▶ Nu houden")}</button>
                <button class="btn btn-licht" type="button" data-wandeling-nagesprek="later">${t("Inplannen")}</button>
            </div>`;
        return;
    }
    const status = n.gehouden ? t("✓ Nagesprek gehouden") : [t("Nagesprek gepland"), afspraakTekst(n), n.plek].filter(Boolean).join(" · ");
    wandelingNagesprek.innerHTML = `
        <p><strong>${escapeHtml(status)}</strong></p>
        ${geluidenHtml(n)}
        ${antwoordenHtml([["Hoe was de route?", n.ervaring], ["Nog iets vergeten?", n.aanvulling], ["Eigen aantekeningen", n.notities]])}
        <button class="btn ${n.gehouden ? "btn-licht" : "btn-primary"}" type="button" data-wandeling-nagesprek="open">${t(
            n.gehouden ? "Nagesprek bekijken en bewerken" : "▶ Nu houden"
        )}</button>`;
    laadGeluidspelers(wandelingNagesprek);
}

/** Lijst en geopende route bijwerken na een wijziging (obstakel, nagesprek, wandeling). */
function werkAfgerondBij() {
    renderAfgerond();
    if (getoondeWandeling) renderWandeling();
}

/** De route en de obstakels van een afgeronde wandeling op de kaart. */
function toonWandelingOpKaart(w) {
    wandelingLaag.clearLayers();
    render();
    if (w.lijn?.length) {
        L.polyline(w.lijn, { color: "#fff", weight: 11, interactive: false }).addTo(wandelingLaag);
        L.polyline(w.lijn, { color: "#5a5aa0", weight: 6, opacity: 0.85, interactive: false }).addTo(wandelingLaag);
    }
    const punten = [...(w.lijn || []), ...obstakelsVan(w).map((m) => [m.lat, m.lng])];
    if (!punten.length) return;
    const opties =
        innerWidth > 760
            ? { paddingTopLeft: [410, 40], paddingBottomRight: [100, 40], maxZoom: 18 }
            : {
                  // markers steken 40px boven hun punt uit: onder de topbar blijven
                  paddingTopLeft: [20, document.querySelector(".topbar").getBoundingClientRect().bottom + 50],
                  paddingBottomRight: [20, wandelingPaneel.offsetHeight + 16],
                  maxZoom: 18,
              };
    map.fitBounds(L.latLngBounds(punten), opties);
}

function openAfgerondPaneel() {
    zetPlaatsModus(false);
    renderAfgerond();
    wandelingPaneel.hidden = true;
    afgerondPaneel.hidden = false;
    meldPaneel.hidden = true;
}

function sluitAfgerondPaneel() {
    afgerondPaneel.hidden = true;
    meldPaneel.hidden = false;
}

function openWandeling(w) {
    getoondeWandeling = w;
    map.closePopup();
    renderWandeling();
    afgerondPaneel.hidden = true;
    wandelingPaneel.hidden = false;
    wandelingPaneel.scrollTop = 0;
    toonWandelingOpKaart(w);
}

/** Sluit de geopende afgeronde route; de kaart toont weer alle obstakels. */
function sluitWandeling({ naarLijst = true } = {}) {
    if (!getoondeWandeling && wandelingPaneel.hidden) return;
    getoondeWandeling = null;
    wandelingLaag.clearLayers();
    map.closePopup();
    wandelingPaneel.hidden = true;
    wandelingNagesprek.querySelectorAll("audio[src^='blob:']").forEach((a) => URL.revokeObjectURL(a.src));
    render();
    if (naarLijst) openAfgerondPaneel();
    else meldPaneel.hidden = false;
}

/** Routepaneel gaat open (bijv. "Route" in een popup): de menu's van de afgeronde routes sluiten. */
function sluitAfgerondeMenus() {
    sluitWandeling({ naarLijst: false });
    afgerondPaneel.hidden = true;
}

document.getElementById("btn-afgerond").addEventListener("click", openAfgerondPaneel);
document.getElementById("btn-afgerond-sluit").addEventListener("click", sluitAfgerondPaneel);
document.getElementById("btn-wandeling-terug").addEventListener("click", () => sluitWandeling());
document.getElementById("btn-wandeling-sluit").addEventListener("click", () => sluitWandeling({ naarLijst: false }));

afgerondLijst.addEventListener("click", (e) => {
    const knop = e.target.closest("[data-wandeling]");
    const w = knop && wandelingen.find((x) => x.id === knop.dataset.wandeling);
    if (w) openWandeling(w);
});

// Obstakel in de lijst: op de kaart tonen met de popup (daar staan alle gegevens en de knop Bewerken)
document.getElementById("wandeling-obstakels").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-wandeling-obstakel]");
    const m = knop && meldingen.find((x) => x.id === knop.dataset.wandelingObstakel);
    if (!m) return;
    map.setView([m.lat, m.lng], Math.max(map.getZoom(), 17));
    markers.get(m.id)?.openPopup();
});

wandelingNagesprek.addEventListener("click", (e) => {
    const knop = e.target.closest("[data-wandeling-nagesprek]");
    const w = getoondeWandeling;
    if (!knop || !w) return;
    const n = nagesprekVan(w);
    if (knop.dataset.wandelingNagesprek === "open" && n) {
        openNagesprek(n);
        // Gepland gesprek dat je nu houdt: alvast als gehouden aanvinken
        if (!n.gehouden) {
            nagesprekForm.elements.gehouden.checked = true;
            nagesprekGewijzigd = true;
        }
        return;
    }
    openNagesprek(null, {
        moment: knop.dataset.wandelingNagesprek,
        wandelingId: w.id,
        wandeling: w.naam,
        routeId: w.routeId || "",
        metWie: w.metWie || "",
        ervaring: w.ervaring || "",
        aanvulling: w.aanvulling || "",
    });
    if (w.ervaring || w.aanvulling) nagesprekGewijzigd = true;
});

document.getElementById("btn-wandeling-verwijder").addEventListener("click", async () => {
    const w = getoondeWandeling;
    if (!w) return;
    const ja = await bevestig({
        titel: "Route uit de lijst verwijderen?",
        tekst: "De route en het nagesprek (met opnames) worden uit de lijst gehaald. De obstakels blijven op de kaart staan.",
        okTekst: "Ja, verwijderen",
        icoon: "🗑️",
        gevaar: true,
    });
    if (!ja) return;
    const n = nagesprekVan(w);
    if (n) {
        nagesprekken = nagesprekken.filter((x) => x !== n);
        bewaarNagesprekken();
        wisGeluiden((n.geluiden || []).map((g) => g.id));
    }
    wandelingen = wandelingen.filter((x) => x !== w);
    bewaarWandelingen();
    sluitWandeling();
    toast("Route uit de lijst verwijderd", "succes", 3000);
});

// Obstakelformulier dicht: de lijst bij een geopende afgeronde route bijwerken
dialoog.addEventListener("close", () => {
    if (getoondeWandeling) renderWandeling();
});

// --- Vanuit de afsluitende kaart door naar het nagesprek ---

const btnAfsluitOk = document.getElementById("btn-afsluit-ok");
afsluitDialoog.addEventListener("change", (e) => {
    if (e.target.name !== "nagesprek") return;
    btnAfsluitOk.textContent = e.target.value === "direct" ? "▶ Start nagesprek" : "Nagesprek inplannen";
});
afsluitDialoog.addEventListener("close", () => {
    const keuze = afsluitDialoog.querySelector('input[name="nagesprek"]:checked')?.value;
    const velden = afsluitDialoog.querySelector("form").elements;
    const ervaring = velden.ervaring.value.trim();
    const aanvulling = velden.aanvulling.value.trim();
    btnAfsluitOk.textContent = "Afronden ✓";
    stopDicteren();
    afsluitDialoog.querySelector(".dicteer-status").hidden = true;
    if (afsluitDialoog.returnValue !== "klaar") return;

    const w = laatsteWandeling;
    if (w) {
        w.ervaring = ervaring;
        w.aanvulling = aanvulling;
        bewaarWandelingen();
        werkAfgerondBij();
    }
    // Route afgerond: terug naar het hoofdmenu. Het nagesprek opent daar bovenop.
    sluitRoutePaneel();

    // Zonder keuze voor een nagesprek, maar wel antwoorden ingevuld: toch de nagesprekkaart openen,
    // zodat de antwoorden ook in het nagesprek komen.
    if (!keuze && !ervaring && !aanvulling) return;
    openNagesprek(null, {
        moment: keuze,
        wandelingId: w?.id,
        wandeling: w?.naam || "",
        routeId: w?.routeId || "",
        metWie: w?.metWie || "",
        ervaring,
        aanvulling,
    });
    // Antwoorden van de eindkaart nog niet opgeslagen: waarschuwen als je de nagesprekkaart zomaar sluit
    if (ervaring || aanvulling) nagesprekGewijzigd = true;
});

// ---------- Taal gewisseld (zie i18n.js) ----------
// Vaste teksten vertaalt i18n.js zelf; hier tekenen we opnieuw wat variabelen bevat.

document.addEventListener("taalgewijzigd", () => {
    document.querySelectorAll("#impact-keuze input").forEach((el) => el.setAttribute("aria-label", impactLabel(el.value)));
    render();
    renderStops();
    renderOpgeslagen();
    renderOpdrachten();
    werkAfgerondBij();
    renderNagesprekObstakels();
    werkOpslaanKnopBij();
    if (locatieMarker) {
        locatieMarker.getPopup().getContent().querySelector(".locatie-nauwkeurig").textContent = t("Nauwkeurig tot ± {m} m", {
            m: Math.round(nauwkeurigheidCirkel.getRadius()),
        });
    }
    if (actieveRoute) {
        tekenRoutes();
        toonRouteInfo();
        if (volgen) {
            huidigeStap = -1; // huidige aanwijzing opnieuw tonen (en uitspreken) in de nieuwe taal
            volgUpdate();
        }
    }
});

// ---------- Start ----------

// Vragen of de browser onze gegevens niet zomaar mag opruimen (zonder melding; mag mislukken)
navigator.storage?.persist?.().catch(() => {});

laadMeldingen().then((lijst) => {
    meldingen = lijst;
    meldingenGeladen = true;
    koppelOudeNagesprekken();
    render();
    renderAfgerond();
    // Liep er nog een wandeling toen de pagina opnieuw geladen werd? Dan verdergaan of afronden.
    const open = wandelingen.find((w) => !w.einde);
    if (open) vraagWandelingHervatten(open);
});

// ---------- Scroll-hint op de panelen ----------

// Laat onderin een paneel "↓ Scroll voor meer" zien zolang er nog inhoud onder de rand zit.
document.querySelectorAll(".paneel").forEach((paneel) => {
    const bijwerken = () => {
        const meer = paneel.scrollHeight - paneel.scrollTop - paneel.clientHeight > 8;
        paneel.classList.toggle("scroll-meer", meer);
    };
    paneel.addEventListener("scroll", bijwerken, { passive: true });
    new ResizeObserver(bijwerken).observe(paneel);
    // Inhoud die verandert (route gevonden, lijst bijgewerkt, onderdelen tonen/verbergen)
    new MutationObserver(() => requestAnimationFrame(bijwerken)).observe(paneel, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden", "class"],
    });
    bijwerken();
});
