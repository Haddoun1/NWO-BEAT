// Transect Walk – taal wisselen (Nederlands / Engels)
//
// Hoe het werkt:
// - Alle teksten in de code en in index.html zijn Nederlands. EN hieronder vertaalt ze naar het Engels.
// - Vaste teksten (in de HTML, of in de code zonder variabelen) worden automatisch vertaald:
//   een MutationObserver kijkt naar alles wat op de pagina verschijnt of verandert.
// - Teksten met variabelen gaan via t("Obstakel nr. {nr}", { nr: 3 }) in script.js.
// - Nieuwe tekst toevoegen? Zet de Nederlandse tekst als sleutel in EN, met de Engelse vertaling erbij.

const TAAL_SLEUTEL = "nwo-beat-taal";
let taal = localStorage.getItem(TAAL_SLEUTEL) === "en" ? "en" : "nl";

/** Locale voor datums, tijden en getallen. */
const taalLocale = () => (taal === "en" ? "en-GB" : "nl-NL");
/** Taal voor spraakherkenning en voorlezen. */
const spraakTaal = () => (taal === "en" ? "en-GB" : "nl-NL");

const EN = {
    // --- Kaart, topbar en zijkolom ---
    "Kaart": "Map",
    "Zoek een adres of plaats…": "Search for an address or place…",
    "Zoek adres of plaats": "Search address or place",
    "Soort obstakel": "Type of barrier",
    "Tijdelijk": "Temporary",
    "Onbekend": "Unknown",
    "Opgeslagen routes": "Saved routes",
    "Route plannen": "Plan a route",
    "Nog geen routes opgeslagen": "No saved routes yet",
    "Plan een route en tik op ☆ Opslaan om hem hier terug te vinden.": "Plan a route and tap ☆ Save to find it here later.",
    "Afgeronde routes": "Completed routes",
    "Inzoomen": "Zoom in",
    "Uitzoomen": "Zoom out",
    "-bijdragers": " contributors",
    "Toon mijn locatie": "Show my location",
    "Obstakel melden": "Report barrier",
    "Obstakel": "Barrier",
    "Obstakel hier": "Barrier here",
    "Obstakel melden op je huidige locatie": "Report barrier at your current location",
    "Tik op de kaart waar het obstakel is": "Tap the map where the barrier is",
    "Annuleer": "Cancel",
    "Jouw locatie": "Your location",
    "Obstakel hier melden": "Report barrier here",
    "Route hierheen": "Route to here",
    "Als tussenstop": "Add as stop",

    // --- Routepaneel ---
    "Route sluiten": "Close route",
    "▶ Route starten": "▶ Start route",
    "■ Stoppen": "■ Stop",
    "Eindpunt bereikt": "Destination reached",
    "Weet je zeker dat je deze route wil stoppen?": "Are you sure you want to stop this route?",
    "De obstakels blijven opgeslagen.": "The barriers will stay saved.",
    "Ja, stoppen": "Yes, stop",
    "Doorgaan": "Continue",
    "Route opslaan": "Save route",
    "☆ Opslaan": "☆ Save",
    "★ Opgeslagen": "★ Saved",
    "Gesproken aanwijzingen": "Spoken directions",
    "Mijn locatie": "My location",
    "Vertrekpunt (leeg = mijn locatie)": "Starting point (empty = my location)",
    "Waar wil je heen?": "Where do you want to go?",
    "Bestemming": "Destination",
    "Vertrek": "Start",
    "Vertrek en bestemming omdraaien": "Swap start and destination",
    "Omdraaien": "Swap",
    "＋ Tussenstop toevoegen": "＋ Add stop",
    "Tussenstop": "Stop",
    "Route zoeken": "Find route",
    "Adressen zoeken…": "Looking up addresses…",
    "Locatie bepalen…": "Finding your location…",
    "Route berekenen…": "Calculating route…",
    "Sleep om te verplaatsen": "Drag to move",
    "Geen obstakels op je route": "No barriers on your route",
    "Tik op een grijze lijn op de kaart voor een andere route.": "Tap a grey line on the map for a different route.",
    "Nu": "Now",
    "Lopen": "Walking",
    "Vaste route": "Fixed route",
    "Vaste route: staat voor iedereen in de lijst": "Fixed route: in the list for everyone",
    "Naam wijzigen": "Rename",
    "Opslaan": "Save",
    "Bijv. Naar mijn werk": "E.g. To work",
    "Geef je route een naam, zodat je hem makkelijk terugvindt.": "Give your route a name so you can easily find it again.",
    "Route verwijderen?": "Delete route?",
    "Route verwijderd": "Route deleted",
    "Route niet meer opgeslagen": "Route no longer saved",

    // --- Opdrachten ---
    "Opdrachten": "Tasks",
    "＋ Opdracht": "＋ Task",
    "Leg vooraf vast welke handelingen de expert op of rond de route doet.": "Record in advance which actions the expert will carry out on or near the route.",
    "Opdrachtkaart": "Task card",
    "Gebruik deze kaart voor een specifieke handeling op of rond de route. Vul het eerste deel vooraf in en de rest tijdens de route.":
        "Use this card for a specific action on or near the route. Fill in the first part beforehand and the rest during the route.",
    "Vooraf invullen": "Fill in beforehand",
    "Opdracht": "Task",
    "Wat moet de expert doen?": "What should the expert do?",
    "Bijv. een kaartje kopen bij de automaat": "E.g. buy a ticket from the machine",
    "Opdracht inspreken": "Dictate task",
    "Locatie opdracht": "Task location",
    "Bijv. hoofdingang Centraal Station": "E.g. main entrance of Central Station",
    "Locatie opdracht inspreken": "Dictate task location",
    "Tijdens de route": "During the route",
    "Start de opname voordat je de opdracht geeft.": "Start recording before you give the task.",
    "“Hier wil ik je vragen om": "“Here I'd like to ask you to",
    ". Doe het zoals je het normaal ook zou doen en vertel hardop wat je doet.”": ". Do it the way you normally would and say out loud what you're doing.”",
    "[opdracht]": "[task]",
    "Lukte het?": "Did it work out?",
    "Zelfstandig": "Independently",
    "✓ Zelfstandig": "✓ Independently",
    "Met hulp": "With help",
    "Niet gelukt": "Unsuccessful",
    "Nog te doen": "To do",
    "Hoe ging het?": "How did it go?",
    "Hoe ging het? inspreken": "Dictate: How did it go?",
    "Obstakel tijdens deze opdracht": "Barrier during this task",
    "Obstakel inspreken": "Dictate barrier",
    "Foto": "Photo",
    "met eigen camera": "with your own camera",
    "Foto gemaakt": "Photo taken",
    "Fotonr.": "Photo no.",
    "bijv. 12": "e.g. 12",
    "Beschrijf kort wat de expert moet doen.": "Briefly describe what the expert should do.",
    "Opdracht bijgewerkt": "Task updated",
    "Opdracht toegevoegd": "Task added",
    "Opdracht verwijderen?": "Delete task?",
    "Opdracht verwijderd": "Task deleted",

    // --- Obstakelkaart ---
    "Obstakelkaart": "Barrier card",
    "Gebruik deze kaart als de expert onderweg een obstakel ervaart. Je kunt de antwoorden hier opschrijven en tegelijkertijd opnemen met de opnameknop.":
        "Use this card when the expert experiences a barrier along the way. You can write down the answers here and record them at the same time with the record button.",
    "Sluiten": "Close",
    "Uitleg": "About this card",
    "Obstakel nr.": "Barrier no.",
    "Wat is het obstakel?": "What is the barrier?",
    "“Wat werkt hier niet voor jou?”": "“What’s not working for you here?”",
    "Wat is het obstakel? inspreken": "Dictate: What is the barrier?",
    "Inspreken": "Dictate",
    "Locatie": "Location",
    "Waar is het precies? Noteer een herkenningspunt of adres.": "Where exactly is it? Note a landmark or address.",
    "Locatie inspreken": "Dictate location",
    "Permanent of tijdelijk": "Permanent or temporary",
    "Waarom is het een obstakel?": "Why is it a barrier?",
    "“Waarom is dit een obstakel voor jou?”": "“Why is this a problem for you?”",
    "Waarom is het een obstakel? inspreken": "Dictate: Why is it a barrier?",
    "“Hoeveel last heb je hiervan?”": "“How much does this affect you?”",
    "1 = Een beetje lastig": "1 = A little difficult",
    "5 = Dit lukt me helemaal niet": "5 = I can't do this at all",
    "Een beetje lastig": "A little difficult",
    "Dit lukt me helemaal niet": "I can't do this at all",
    "Mogelijke oplossing": "Possible solution",
    "“Wat zou dit voor jou beter maken?”": "“What would make this better for you?”",
    "Mogelijke oplossing inspreken": "Dictate possible solution",
    "Foto's": "Photos",
    "Maken": "Take",
    "Uploaden": "Upload",
    "Annuleren": "Cancel",
    "Opslaan ✓": "Save ✓",
    "Adres zoeken…": "Looking up address…",
    "Bijv. bij de ingang van het station": "E.g. at the station entrance",
    "Beschrijf kort wat het obstakel is.": "Briefly describe the barrier.",
    "Kies hoeveel last je ervan hebt.": "Choose how much it bothers you.",
    "Wijzigingen weggooien?": "Discard changes?",
    "Je hebt dingen ingevuld die nog niet zijn opgeslagen.": "You've filled in things that haven't been saved yet.",
    "Weggooien": "Discard",
    "Verder invullen": "Keep editing",
    "Opslaan mislukt: de opslag in deze browser is vol. Verwijder een paar foto's of oude obstakels en probeer het opnieuw.":
        "Saving failed: this browser's storage is full. Delete some photos or old barriers and try again.",
    "Opslaan mislukt: de opslag in deze browser is vol.": "Saving failed: this browser's storage is full.",
    "Obstakel bijgewerkt": "Barrier updated",
    "Obstakel opgeslagen — bedankt!": "Barrier saved — thank you!",
    "Obstakel verwijderen?": "Delete barrier?",
    "Obstakel verwijderd": "Barrier deleted",
    "Foto verwijderen": "Delete photo",

    // --- Popup van een obstakel ---
    "Waarom": "Why",
    "Oplossing": "Solution",
    "Opname": "Recording",
    "Gemeld": "Reported",
    "Bewerken": "Edit",
    "Verwijderen": "Delete",
    "onbekend": "unknown",

    // --- Geluidsopnames ---
    "Geluidsopname": "Audio recording",
    "Start opname": "Start recording",
    "Nieuwe opname": "New recording",
    "Neem hier op wat de expert over deze plek vertelt.": "Record what the expert says about this place.",
    "Niet gevonden in deze browser": "Not found in this browser",
    "Opname verwijderen?": "Delete recording?",
    "Deze geluidsopname wordt verwijderd.": "This audio recording will be deleted.",
    "Ja, verwijderen": "Yes, delete",
    "Opnemen werkt alleen via een beveiligde verbinding (https of localhost). Via een http://192.168…-adres blokkeert de browser de microfoon.":
        "Recording only works over a secure connection (https or localhost). On an http://192.168… address the browser blocks the microphone.",
    "Deze browser kan geen geluid opnemen. Probeer Chrome, Edge of Safari.": "This browser can't record audio. Try Chrome, Edge or Safari.",
    "Geen toegang tot de microfoon. Tik op het slotje in de adresbalk en zet Microfoon op Toestaan.":
        "No access to the microphone. Tap the padlock in the address bar and set Microphone to Allow.",
    "De microfoon kon niet starten. Wordt hij door een andere app gebruikt?": "The microphone couldn't start. Is another app using it?",
    "De opname kon niet bewaard worden: de opslag van deze browser is vol.": "The recording couldn't be saved: this browser's storage is full.",
    "Geluid opgenomen": "Audio recorded",

    // --- Inspreken (spraak naar tekst) ---
    "Inspreken werkt niet als je het bestand direct opent. Start de site via Live Server (http://localhost of 127.0.0.1).":
        "Dictation doesn't work when you open the file directly. Start the site via Live Server (http://localhost or 127.0.0.1).",
    "Inspreken werkt niet in de ingebouwde browser van VS Code. Open de site in Chrome of Edge.":
        "Dictation doesn't work in VS Code's built-in browser. Open the site in Chrome or Edge.",
    "Brave ondersteunt inspreken niet. Gebruik Chrome, Edge of Safari.": "Brave doesn't support dictation. Use Chrome, Edge or Safari.",
    "Microfoon wordt gestart…": "Starting microphone…",
    "Ik luister… praat maar. Tik nog eens op de microfoon om te stoppen.": "Listening… go ahead and talk. Tap the microphone again to stop.",
    "Ik hoor je! Even verwerken…": "I can hear you! Processing…",
    "Ik luister… tik op de microfoon om te stoppen.": "Listening… tap the microphone to stop.",
    "Geen toegang tot de microfoon. Klik op het slotje links in de adresbalk, zet Microfoon op 'Toestaan' en probeer opnieuw.":
        "No access to the microphone. Click the padlock on the left of the address bar, set Microphone to 'Allow' and try again.",
    "Spraakherkenning is geblokkeerd in deze browser. Probeer Chrome.": "Speech recognition is blocked in this browser. Try Chrome.",
    "Er is geen microfoon gevonden. Controleer of je microfoon is aangesloten en geselecteerd.":
        "No microphone found. Check that your microphone is connected and selected.",
    "De spraakdienst is niet bereikbaar. Controleer je internetverbinding (of probeer Chrome).":
        "The speech service can't be reached. Check your internet connection (or try Chrome).",
    "Ik heb niets gehoord. Staat de goede microfoon aan? (Chrome: slotje in de adresbalk → Site-instellingen → Microfoon)":
        "I didn't hear anything. Is the right microphone on? (Chrome: padlock in the address bar → Site settings → Microphone)",
    "Nederlands wordt niet ondersteund door de spraakdienst van deze browser.": "English is not supported by this browser's speech service.",
    "Er is geen tekst herkend. Praat iets dichter bij de microfoon en probeer het nog eens.":
        "No text was recognised. Speak a little closer to the microphone and try again.",
    "Inspreken kon niet starten. Probeer het nog eens.": "Dictation couldn't start. Please try again.",

    // --- Camera en foto's ---
    "Camera": "Camera",
    "Foto maken": "Take a photo",
    "Wissel camera": "Switch camera",
    "Maak foto": "Take photo",
    "Foto vergroot": "Enlarged photo",
    "Foto bij melding": "Photo with report",
    "Geen toegang tot de camera. Geef toestemming in je browser (icoon links in de adresbalk) en probeer opnieuw.":
        "No access to the camera. Grant permission in your browser (icon on the left of the address bar) and try again.",
    "Er is geen camera gevonden of de camera is in gebruik. Je kunt wel een foto uploaden.":
        "No camera found, or the camera is in use. You can still upload a photo.",

    // --- Locatie en zoeken ---
    "Geef via de instellingen van je toestel de browser die je gebruikt toegang tot je locatie.":
        "Use your device's settings to give the browser you're using access to your location.",
    "Het duurde te lang om je locatie te bepalen. Probeer het nog eens.": "It took too long to determine your location. Please try again.",
    "Je locatie kon niet bepaald worden.": "Your location couldn't be determined.",
    "Je browser ondersteunt geen locatiebepaling.": "Your browser doesn't support location services.",
    "Zoeken mislukt. Controleer je internetverbinding.": "Search failed. Check your internet connection.",
    "Waar wil je heen? Vul een bestemming in of kies een punt op de kaart.": "Where do you want to go? Enter a destination or choose a point on the map.",
    "Er is geen route gevonden tussen deze punten.": "No route was found between these points.",
    "Het duurde te lang om de route op te halen: de server reageert niet of erg traag. Probeer het zo nog eens.":
        "It took too long to fetch the route: the server isn't responding or is very slow. Try again in a moment.",
    "De route kon niet berekend worden. Controleer je internetverbinding en probeer opnieuw.":
        "The route couldn't be calculated. Check your internet connection and try again.",
    "Vul eerst een vertrekpunt in, of zet je locatie aan.": "Enter a starting point first, or turn on your location.",
    "Je staat nog niet bij het startpunt. We leiden je er eerst naartoe.": "You're not at the starting point yet. We'll guide you there first.",
    "Je bent van de route af. We berekenen een nieuwe route…": "You're off the route. Calculating a new route…",
    "Zoek de route eerst opnieuw, de velden zijn aangepast.": "Find the route again first; the fields have changed.",
    "Dit is een vaste route en staat al voor iedereen in de lijst.": "This is a fixed route and is already in the list for everyone.",
    "Onbekende plek": "Unknown place",
    "Gekozen punt op de kaart": "Chosen point on the map",
    "Punt op de kaart": "Point on the map",

    // --- Aanwijzingen tijdens het lopen ---
    "Keer om": "Turn around",
    "Sla scherp rechtsaf": "Turn sharp right",
    "Sla rechtsaf": "Turn right",
    "Houd rechts aan": "Keep right",
    "Ga rechtdoor": "Go straight ahead",
    "Houd links aan": "Keep left",
    "Sla linksaf": "Turn left",
    "Sla scherp linksaf": "Turn sharp left",
    "naar {weg}": "onto {weg}",
    "Vertrek via {weg}": "Head off via {weg}",
    "Je bent op je bestemming": "You have arrived at your destination",
    "Je bent op je bestemming.": "You have arrived at your destination.",
    "Je bent op je bestemming. Tik op Eindpunt bereikt om de route af te ronden.":
        "You have arrived at your destination. Tap Destination reached to finish the route.",
    "Neem op de rotonde de {nr} afslag{naar}": "At the roundabout, take the {nr} exit{naar}",
    "Ga de rotonde op{naar}": "Enter the roundabout{naar}",
    "{actie} op de rotonde{naar}": "{actie} at the roundabout{naar}",
    "Verlaat de rotonde{naar}": "Exit the roundabout{naar}",
    "Neem de oprit{naar}": "Take the ramp{naar}",
    "Neem de afrit{naar}": "Take the exit{naar}",
    "Houd links aan bij de splitsing{naar}": "Keep left at the fork{naar}",
    "Houd rechts aan bij de splitsing{naar}": "Keep right at the fork{naar}",
    "Sla aan het einde van de weg linksaf{naar}": "At the end of the road, turn left{naar}",
    "Sla aan het einde van de weg rechtsaf{naar}": "At the end of the road, turn right{naar}",
    "Voeg in{naar}": "Merge{naar}",
    "Ga verder op {weg}": "Continue on {weg}",
    "{n} meter": "{n} metres",
    "{n} kilometer": "{n} kilometres",
    "{u} u {m} min": "{u} h {m} min",
    "aankomst {tijd}": "arrival {tijd}",
    "Over {afstand}": "In {afstand}",
    "Over {afstand}, {zin}.": "In {afstand}, {zin}.",
    "Hier": "Here",
    "Je bent ver van de route. Loop terug naar de route.": "You're far from the route. Walk back to the route.",
    "Je bent weer op de route.": "You're back on the route.",
    "Let op! Hier is een obstakel: {wat}.": "Caution! There's a barrier here: {wat}.",
    "Let op! Over {afstand} is een obstakel: {wat}.": "Caution! In {afstand} there's a barrier: {wat}.",
    "{waar}: obstakel {nr} – {wat} (impact {impact}/5)": "{waar}: barrier {nr} – {wat} (impact {impact}/5)",
    "Tussenstop bereikt: {naam}": "Stop reached: {naam}",
    "Je bent bij tussenstop {naam}.": "You've reached stop {naam}.",

    // --- Teksten met variabelen ---
    "Foto nr. {nr}": "Photo no. {nr}",
    "Foto {n}": "Photo {n}",
    "{n} geluidsopname": "{n} audio recording",
    "{n} geluidsopnames": "{n} audio recordings",
    "Geluid om {tijd}": "Audio at {tijd}",
    "Stop opname · {duur}": "Stop recording · {duur}",
    "Opname {n}": "Recording {n}",
    "Opname {n} verwijderen": "Delete recording {n}",
    "{n} opname": "{n} recording",
    "{n} opnames": "{n} recordings",
    "Obstakel nr. {nr}": "Barrier no. {nr}",
    "Obstakel {nr}": "Barrier {nr}",
    "Obstakel {nr}: {wat}": "Barrier {nr}: {wat}",
    "Obstakel {nr} · impact {impact}/5": "Barrier {nr} · impact {impact}/5",
    'Obstakel {nr} ("{wat}") wordt definitief verwijderd. Dit kun je niet ongedaan maken.':
        'Barrier {nr} ("{wat}") will be permanently deleted. This can\'t be undone.',
    "{n} obstakel op je route": "{n} barrier on your route",
    "{n} obstakels op je route": "{n} barriers on your route",
    'Kan "{naam}" niet lezen als afbeelding.': 'Can\'t read "{naam}" as an image.',
    "Je kunt maximaal {max} foto's toevoegen. Alleen de eerste {n} zijn gebruikt.": "You can add up to {max} photos. Only the first {n} were used.",
    "Inspreken mislukt ({fout}).": "Dictation failed ({fout}).",
    "Nauwkeurig tot ± {m} m": "Accurate to ± {m} m",
    'Geen plek in Nederland gevonden voor "{term}". Probeer een andere schrijfwijze.': 'No place in the Netherlands found for "{term}". Try a different spelling.',
    'Geen plek in Nederland gevonden voor tussenstop "{term}". Probeer een andere schrijfwijze.':
        'No place in the Netherlands found for stop "{term}". Try a different spelling.',
    "Tussenstop: {naam}": "Stop: {naam}",
    "Tussenstop {n}": "Stop {n}",
    "Tussenstop {n}: {naam}": "Stop {n}: {naam}",
    "Tussenstop {n} verwijderen": "Remove stop {n}",
    "Je kunt maximaal {n} tussenstops toevoegen.": "You can add up to {n} stops.",
    'Opgeslagen als "{naam}" — tik om niet meer op te slaan': 'Saved as "{naam}" — tap to unsave',
    "Naar {bestemming}": "To {bestemming}",
    "Opgeslagen {datum}": "Saved {datum}",
    "Route {naam} hernoemen": "Rename route {naam}",
    "Route {naam} verwijderen": "Delete route {naam}",
    '"{naam}" opgeslagen': '"{naam}" saved',
    '"{naam}" wordt uit je opgeslagen routes gehaald.': '"{naam}" will be removed from your saved routes.',
    "Opdrachtkaart {nr}": "Task card {nr}",
    '"{opdracht}" en alles wat je erbij hebt ingevuld wordt verwijderd.': '"{opdracht}" and everything you filled in for it will be deleted.',
    "Op deze route staat 1 opdracht: {lijst}.": "There is 1 task on this route: {lijst}.",
    "Op deze route staan {n} opdrachten: {lijst}.": "There are {n} tasks on this route: {lijst}.",
    "{n} obstakel vastgelegd": "{n} barrier recorded",
    "{n} obstakels vastgelegd": "{n} barriers recorded",
    "{klaar} van {n} opdrachten ingevuld": "{klaar} of {n} tasks filled in",
    "Onderweg: {delen}.": "Along the way: {delen}.",
    "Direct na de route · {datum}": "Straight after the route · {datum}",
    "Met {wie}": "With {wie}",
    "{datum} – naar {naar}": "{datum} – to {naar}",

    // --- Introductiekaart ---
    "Introductie wandeling": "Walk introduction",
    "Gebruik deze kaart voor de start om uit te leggen hoe de wandeling verloopt.": "Use this card before the start to explain how the walk will go.",
    "Zeg tegen de expert": "Say to the expert",
    "“Vandaag leggen we de route af die we hebben besproken. Jij gaat voorop en gaat van het startpunt naar het eindpunt zoals je dat normaal ook doet. Ik heb de route bij me, dus ik vertel je welke kant we op gaan.":
        "“Today we’ll travel the route we discussed. You lead the way and go from the start to the end point just as you normally would. I have the route with me, so I’ll tell you which way to go.",
    "Er zijn geen goede of foute antwoorden. Als iets lastig, onduidelijk of ongemakkelijk is, zeg je dat. Je mag ook gewoon hardop denken terwijl we onderweg zijn.":
        "There are no right or wrong answers. If something is difficult, confusing or uncomfortable, please tell me. I’ll note it down as a barrier on my phone. You can also just think out loud as we go.",
    "We kunnen altijd even pauzeren of stoppen. Laat het me gewoon weten.”": "We can take a break or stop at any time. Just let me know.”",
    "Voor je begint": "Before you start",
    "Vertel dat je een aantal vragen stelt wanneer de expert een obstakel ervaart, en dat je dit opneemt en op je telefoon opslaat.":
        "Explain that when the expert experiences a barrier, you’ll ask a few questions and record the answers on your phone.",
    "Vertel dat jullie op een aantal plekken tijdens de route opdrachten uitvoeren, en dat je dit noteert in je telefoon":
        "Explain that at a few places along the route, you’ll ask the expert to do a task and that you’ll note them down on your phone",
    "(optioneel)": "(optional)",
    "Vraag nog een keer toestemming voor de geluidsopnames. Je neemt alleen op bij obstakels en opdrachten.":
        "Ask permission to record audio. Explain that you only record at barriers, during tasks and in the follow-up interview.",
    "Vraag de expert of er nog vragen zijn voordat jullie beginnen.": "Ask the expert if they have any questions.",
    "▶ Start de wandeling": "▶ Start the walk",

    // --- Afsluitende kaart ---
    "Einde van de route": "End of the route",
    "Gebruik deze kaart als jullie de route hebben afgelegd.": "Use this card once you've completed the route.",
    "Vraag aan de expert": "Ask the expert",
    "Hoe was de route?": "How was the route?",
    "“Hoe heb je de route ervaren?”": "“How did you experience the route?”",
    "Hoe heb je de route ervaren?": "How did you experience the route?",
    "Ervaring inspreken": "Dictate experience",
    "Nog iets vergeten?": "Anything we missed?",
    "Obstakels van deze wandeling": "Barriers from this walk",
    "Loop ze samen nog even langs.": "Go through them together once more.",
    "Obstakel bewerken": "Edit barrier",
    "“Zijn er nog dingen die we onderweg niet hebben besproken?”": "“Is there anything we didn't discuss along the way?”",
    "Nog niet besproken": "Not yet discussed",
    "Aanvulling inspreken": "Dictate addition",
    "Direct na de route": "Straight after the route",
    "Ga samen naar een geschikte plek voor het nagesprek.": "Go together to a suitable place for the debrief.",
    "Op een later moment": "At a later time",
    "Spreek af wanneer het nagesprek is.": "Agree on when the debrief will be.",
    "Rond af": "Wrap up",
    "Bedank de expert voor de tijd en inzet.": "Thank the expert for their time and effort.",
    "Afronden ✓": "Finish ✓",
    "▶ Start nagesprek": "▶ Start debrief",
    "Nagesprek inplannen": "Schedule debrief",

    // --- Nagesprekken ---
    "Nagesprek": "Debrief",
    "▶ Nu houden": "▶ Conduct now",
    "Inplannen": "Schedule",
    "Praat samen na over hoe de route voor de expert was. Direct na de route, of later op een manier die de expert fijn vindt.":
        "Talk together about how the route was for the expert. Straight after the route, or later in a way the expert prefers.",
    "Wandeling": "Walk",
    "Kies een opgeslagen route": "Choose a saved route",
    "— Kies een opgeslagen route —": "— Choose a saved route —",
    "Zelf typen": "Type it yourself",
    "Naam van de wandeling": "Name of the walk",
    "Bijv. Route Centraal – Dam, expert 3": "E.g. Route Central – Dam, expert 3",
    "Met wie": "With whom",
    "Bijv. Sanne (ervaringsdeskundige)": "E.g. Sanne (expert by experience)",
    "Wanneer?": "When?",
    "Ga samen naar een geschikte plek.": "Go together to a suitable place.",
    "Spreek af wanneer en hoe.": "Agree on when and how.",
    "Datum": "Date",
    "Tijd": "Time",
    "Plek of manier": "Place or method",
    "Bijv. bellen, videobellen, café op de hoek": "E.g. phone call, video call, café on the corner",
    "Het nagesprek is gehouden": "The debrief has taken place",
    "Het gesprek": "The conversation",
    "Neem het nagesprek op (als jullie dat hebben afgesproken).": "Record the debrief (if you've agreed to).",
    "Eigen aantekeningen": "Your own notes",
    "Aantekeningen inspreken": "Dictate notes",
    "Stop de geluidsopname.": "Stop the audio recording.",
    "Vertel wat er met de resultaten gebeurt.": "Explain what will happen with the results.",
    "✓ Gehouden": "✓ Held",
    "Gepland": "Scheduled",
    "Nog geen datum": "No date yet",
    "Nagesprek opgeslagen": "Debrief saved",
    "Nagesprek ingepland": "Debrief scheduled",
    "Nagesprek verwijderen?": "Delete debrief?",
    "Het nagesprek, je aantekeningen en de opnames worden verwijderd.": "The debrief, your notes and the recordings will be deleted.",
    "Nagesprek verwijderd": "Debrief deleted",

    // --- Afgeronde routes ---
    "Afgeronde routes sluiten": "Close completed routes",
    "Afgeronde route": "Completed route",
    "Nog geen afgeronde routes": "No completed routes yet",
    "Start een route en rond hem af met 🏁 Eindpunt bereikt. Hij komt dan hier te staan.":
        "Start a route and finish it with 🏁 Destination reached. It will then appear here.",
    "Terug naar afgeronde routes": "Back to completed routes",
    "Terug": "Back",
    "Obstakels": "Barriers",
    "Tijdens deze route zijn geen obstakels vastgelegd.": "No barriers were recorded during this route.",
    "Toon op de kaart": "Show on the map",
    "Nog geen nagesprek": "No debrief yet",
    "Nog geen nagesprek.": "No debrief yet.",
    "✓ Nagesprek gehouden": "✓ Debrief conducted",
    "Nagesprek gepland": "Debrief scheduled",
    "Nagesprek bekijken en bewerken": "View and edit debrief",
    "{n} obstakel": "{n} barrier",
    "{n} obstakels": "{n} barriers",
    "Verwijderen uit de lijst": "Remove from the list",
    "Route uit de lijst verwijderen?": "Remove route from the list?",
    "De route en het nagesprek (met opnames) worden uit de lijst gehaald. De obstakels blijven op de kaart staan.":
        "The route and the debrief (with recordings) will be removed from the list. The barriers will stay on the map.",
    "Route uit de lijst verwijderd": "Route removed from the list",
    "Wandeling hervatten?": "Resume walk?",
    'De wandeling "{naam}" is nog niet afgerond. Wil je verdergaan waar je was?':
        'The walk "{naam}" hasn’t been finished yet. Do you want to continue where you left off?',
    "▶ Hervatten": "▶ Resume",
    "Afronden": "Finish",
    "De route kon niet opnieuw berekend worden. Probeer het zo nog eens.": "The route couldn’t be recalculated. Please try again in a moment.",
};

/** Engelse rangtelwoorden voor de rotonde-afslagen (index = nummer van de afslag). */
const RANGTELWOORDEN_EN = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];

/**
 * Vertaalt een Nederlandse tekst naar de gekozen taal en vult {variabelen} in.
 * Staat de tekst niet in EN, dan blijft hij Nederlands.
 */
function t(tekst, variabelen = {}) {
    const vertaald = taal === "en" && Object.hasOwn(EN, tekst) ? EN[tekst] : tekst;
    return vertaald.replace(/\{(\w+)\}/g, (heel, naam) => (naam in variabelen ? variabelen[naam] : heel));
}

// ---------- Vaste teksten op de pagina automatisch vertalen ----------

const normaliseer = (s) => s.trim().replace(/\s+/g, " ");
const ATTRIBUTEN = ["placeholder", "aria-label", "title", "alt"];
const OVERSLAAN = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT"]);

// Engels -> Nederlands, om weer terug te kunnen (alleen teksten zonder variabelen)
const TERUG = {};
for (const [nl, en] of Object.entries(EN)) {
    if (!nl.includes("{") && !Object.hasOwn(TERUG, normaliseer(en))) TERUG[normaliseer(en)] = nl;
}

// Per tekstknoop / attribuut: de Nederlandse brontekst. Zo komt bij terugzetten precies de
// oorspronkelijke tekst terug, ook als twee Nederlandse teksten dezelfde Engelse vertaling hebben.
const bronTekst = new WeakMap();
const bronAttribuut = new WeakMap();

/** Geeft de tekst in de gekozen taal terug, of null als er niets te veranderen valt. */
function vertaalWaarde(huidig, bron) {
    const kern = normaliseer(huidig);
    if (!kern) return null;
    let nl;
    if (bron && (kern === bron || kern === normaliseer(EN[bron] ?? ""))) nl = bron;
    else if (Object.hasOwn(EN, kern) && !kern.includes("{")) nl = kern;
    else if (Object.hasOwn(TERUG, kern)) nl = TERUG[kern];
    else return null;
    const doel = taal === "en" ? EN[nl] : nl;
    return { nl, nieuw: normaliseer(doel) === kern ? null : doel };
}

function vertaalTekstknoop(knoop) {
    if (OVERSLAAN.has(knoop.parentNode?.nodeName)) return;
    const uitkomst = vertaalWaarde(knoop.data, bronTekst.get(knoop));
    if (!uitkomst) return;
    bronTekst.set(knoop, uitkomst.nl);
    if (uitkomst.nieuw === null) return;
    // Witruimte eromheen laten staan (anders plakken woorden aan elkaar)
    const [, voor, , na] = knoop.data.match(/^(\s*)([\s\S]*?)(\s*)$/);
    knoop.data = voor + uitkomst.nieuw + na;
}

function vertaalAttribuut(el, naam) {
    const waarde = el.getAttribute(naam);
    if (waarde == null) return;
    const bronnen = bronAttribuut.get(el) || {};
    const uitkomst = vertaalWaarde(waarde, bronnen[naam]);
    if (!uitkomst) return;
    bronnen[naam] = uitkomst.nl;
    bronAttribuut.set(el, bronnen);
    if (uitkomst.nieuw !== null) el.setAttribute(naam, uitkomst.nieuw.trim());
}

function vertaalElement(el) {
    for (const naam of ATTRIBUTEN) if (el.hasAttribute(naam)) vertaalAttribuut(el, naam);
}

/** Vertaalt een knoop met alles erin. */
function vertaal(wortel) {
    if (wortel.nodeType === Node.TEXT_NODE) return vertaalTekstknoop(wortel);
    if (wortel.nodeType !== Node.ELEMENT_NODE) return;
    vertaalElement(wortel);
    wortel.querySelectorAll("*").forEach(vertaalElement);
    const loper = document.createTreeWalker(wortel, NodeFilter.SHOW_TEXT);
    while (loper.nextNode()) vertaalTekstknoop(loper.currentNode);
}

// Alles wat later op de pagina komt of verandert (lijsten, popups, meldingen) meteen vertalen.
// Onze eigen aanpassingen leveren bij de volgende ronde niets meer op, dus dit gaat niet rond in cirkels.
new MutationObserver((wijzigingen) => {
    for (const w of wijzigingen) {
        if (w.type === "childList") w.addedNodes.forEach(vertaal);
        else if (w.type === "characterData") vertaalTekstknoop(w.target);
        else if (w.type === "attributes") vertaalAttribuut(w.target, w.attributeName);
    }
}).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTEN,
});

// ---------- Taalknop ----------

const taalKnoppen = document.querySelectorAll("[data-taal]");

function werkTaalKnoppenBij() {
    document.documentElement.lang = taal;
    taalKnoppen.forEach((k) => k.setAttribute("aria-pressed", k.dataset.taal === taal));
}

function zetTaal(nieuw) {
    if (nieuw === taal) return;
    taal = nieuw;
    localStorage.setItem(TAAL_SLEUTEL, taal);
    werkTaalKnoppenBij();
    vertaal(document.body);
    // script.js tekent lijsten, popups en de route opnieuw met de nieuwe taal
    document.dispatchEvent(new Event("taalgewijzigd"));
}

taalKnoppen.forEach((k) => k.addEventListener("click", () => zetTaal(k.dataset.taal)));
werkTaalKnoppenBij();
if (taal === "en") vertaal(document.body);
