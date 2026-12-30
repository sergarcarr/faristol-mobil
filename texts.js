// Every word on the screen. Valencian first: docs/GLOSSARI.md is binding.
export const LANGUAGES = [["ca", "Valencià"], ["es", "Castellano"], ["en", "English"]];

const T = {
  // key: [ca, es, en]
  attendance: ["Assistència", "Asistencia", "Attendance"],
  back: ["Tornar", "Volver", "Back"],
  close: ["Tancar", "Cerrar", "Close"],
  cancel: ["Cancel·lar", "Cancelar", "Cancel"],
  undo: ["Desfer", "Deshacer", "Undo"],
  settings: ["Ajustos", "Ajustes", "Settings"],
  more: ["Més opcions", "Más opciones", "More options"],
  loading: ["Un moment…", "Un momento…", "One moment…"],
  // first time
  scanTitle: ["Escaneja el codi QR", "Escanea el código QR", "Scan the QR code"],
  scan: ["En l'ordinador de la banda, obri Faristol i entra en «Assistència»: voràs un codi QR. Apunta-li amb la càmera d'este mòbil i obri l'enllaç que t'ix.",
    "En el ordenador de la banda, abre Faristol y entra en «Asistencia»: verás un código QR. Apúntale con la cámara de este móvil y abre el enlace que aparece.",
    "On the band's computer, open Faristol and go to “Attendance”: you will see a QR code. Point this phone's camera at it and open the link that appears."],
  scanOnce: ["Només cal fer-ho una vegada.", "Solo hace falta hacerlo una vez.", "You only need to do this once."],
  connectTitle: ["Ja quasi està", "Ya casi está", "Almost there"],
  connectText: ["Falta portar els músics a este mòbil. Després podràs passar llista encara que no hi haja cobertura.",
    "Falta traer los músicos a este móvil. Después podrás pasar lista aunque no haya cobertura.",
    "The musicians still have to come to this phone. After that you can take attendance even without a signal."],
  connect: ["Connectar", "Conectar", "Connect"],
  notNow: ["Ara no", "Ahora no", "Not now"],
  wifi: ["Connecta't a la Wi-Fi de la banda, amb l'ordinador encés i Faristol obert.", "Conéctate a la Wi-Fi de la banda, con el ordenador encendido y Faristol abierto.",
    "Connect to the band's Wi-Fi, with the computer on and Faristol open."],
  // home
  take: ["Passar llista", "Pasar lista", "Take attendance"],
  recent: ["Llistes", "Listas", "Lists"],
  noLists: ["Encara no hi ha cap llista. Prem «Passar llista» quan comence l'assaig.", "Todavía no hay ninguna lista. Pulsa «Pasar lista» cuando empiece el ensayo.",
    "There are no lists yet. Press “Take attendance” when the rehearsal starts."],
  rehearsal: ["Assaig", "Ensayo", "Rehearsal"],
  act: ["Acte", "Acto", "Act"],
  today: ["Hui", "Hoy", "Today"],
  yesterday: ["Ahir", "Ayer", "Yesterday"],
  of: ["{n} de {total}", "{n} de {total}", "{n} of {total}"],
  onlyHere: ["Només en el mòbil", "Solo en el móvil", "Only on the phone"],
  saved: ["Guardat en l'ordinador", "Guardado en el ordenador", "Saved on the computer"],
  send: ["Enviar a l'ordinador", "Enviar al ordenador", "Send to the computer"],
  unsent1: ["Hi ha una llista que només està en este mòbil", "Hay una lista que solo está en este móvil", "One list is only on this phone"],
  unsentN: ["Hi ha {n} llistes que només estan en este mòbil", "Hay {n} listas que solo están en este móvil", "{n} lists are only on this phone"],
  unsentOld: ["Fa dies que esperen. Envia-les prompte: si passa molt de temps, el mòbil les podria esborrar.", "Llevan días esperando. Envíalas pronto: si pasa mucho tiempo, el móvil podría borrarlas.",
    "They have been waiting for days. Send them soon: after a long time the phone could delete them."],
  unsentGone: ["Falta enviar a l'ordinador una llista suprimida", "Falta enviar al ordenador una lista eliminada", "A deleted list still has to be sent to the computer"],
  keepTitle: ["Guarda esta pàgina en els marcadors", "Guarda esta página en los marcadores", "Keep this page in your bookmarks"],
  keepText: ["Així la trobaràs el pròxim dia, també sense cobertura.", "Así la encontrarás el próximo día, también sin cobertura.", "You will find it next time, even without a signal."],
  keepIos: ["En Safari: Compartir i «Afegir marcador». No la poses en la pantalla d'inici: allí no tindria les teues llistes.",
    "En Safari: Compartir y «Añadir marcador». No la pongas en la pantalla de inicio: allí no tendría tus listas.",
    "In Safari: Share, then “Add Bookmark”. Do not put it on the home screen: your lists would not be there."],
  understood: ["Entesos", "Entendido", "Got it"],
  // new list
  what: ["Què és?", "¿Qué es?", "What is it?"],
  day: ["Dia", "Día", "Day"],
  title: ["Nom de l'acte", "Nombre del acto", "Name of the act"],
  titleHint: ["Concert de Santa Cecília", "Concierto de Santa Cecilia", "Saint Cecilia concert"],
  titleNeeded: ["Escriu el nom de l'acte.", "Escribe el nombre del acto.", "Write the name of the act."],
  dayNeeded: ["Tria el dia.", "Elige el día.", "Choose the day."],
  who: ["Qui ha de vindre?", "¿Quién tiene que venir?", "Who is expected?"],
  everybody: ["Tots els músics", "Todos los músicos", "All the musicians"],
  start: ["Començar", "Empezar", "Start"],
  goOn: ["Esta llista ja estava començada: pots continuar-la.", "Esta lista ya estaba empezada: puedes continuarla.", "This list was already started: you can go on with it."],
  // the list
  search: ["Buscar músic", "Buscar músico", "Search musician"],
  clear: ["Esborrar la busca", "Borrar la búsqueda", "Clear the search"],
  help: ["Toca el nom si ha vingut. Toca {j} si la falta està justificada.", "Toca el nombre si ha venido. Toca {j} si la falta está justificada.",
    "Touch the name if they came. Touch {j} if the absence is explained."],
  j: ["J", "J", "J"],
  came: ["Ha vingut", "Ha venido", "Came"],
  excused: ["Falta justificada", "Falta justificada", "Absence explained"],
  absent: ["No ha vingut", "No ha venido", "Did not come"],
  excusedN: ["{n} faltes justificades", "{n} faltas justificadas", "{n} absences explained"],
  excused1: ["1 falta justificada", "1 falta justificada", "1 absence explained"],
  guestsN: ["{n} convidats", "{n} invitados", "{n} guests"],
  guests1: ["1 convidat", "1 invitado", "1 guest"],
  all: ["Tots", "Todos", "All"],
  allOf: ["Han vingut tots: {name}", "Han venido todos: {name}", "Everybody came: {name}"],
  allDone: ["{name}: {n} marcats", "{name}: {n} marcados", "{name}: {n} marked"],
  others: ["Altres", "Otros", "Others"],
  outside: ["no s'esperava", "no se esperaba", "not expected"],
  gone: ["Ja no està en la banda", "Ya no está en la banda", "No longer in the band"],
  noVoice: ["Sense instrument", "Sin instrumento", "No instrument"],
  nobody: ["Ningú es diu «{text}».", "Nadie se llama «{text}».", "Nobody is called “{text}”."],
  guests: ["Convidats", "Invitados", "Guests"],
  addGuest: ["Afegir algú", "Añadir a alguien", "Add somebody"],
  addThis: ["Afegir «{name}»", "Añadir «{name}»", "Add “{name}”"],
  guestText: ["Per a qui toca hui i no és de la banda.", "Para quien toca hoy y no es de la banda.", "For somebody who plays today and is not in the band."],
  guestName: ["Nom", "Nombre", "Name"],
  add: ["Afegir", "Añadir", "Add"],
  already: ["Ja és de la banda. Marca'l així:", "Ya es de la banda. Márcalo así:", "Already in the band. Mark them here:"],
  done: ["Fet", "Hecho", "Done"],
  atOnce: ["Tot es guarda a l'instant en este mòbil.", "Todo se guarda al instante en este móvil.", "Everything is saved on this phone at once."],
  remove: ["Suprimir la llista", "Eliminar la lista", "Delete the list"],
  removed: ["S'ha suprimit la llista", "Se ha eliminado la lista", "List deleted"],
  share: ["Compartir per a Excel", "Compartir para Excel", "Share for Excel"],
  shareTitle: ["Compartir la llista", "Compartir la lista", "Share the list"],
  shareText: ["És un fitxer que s'obri amb Excel, per si no pots enviar-la a l'ordinador.", "Es un archivo que se abre con Excel, por si no puedes enviarla al ordenador.",
    "It is a file that opens in Excel, in case you cannot send it to the computer."],
  shareWarn: ["Porta els noms dels músics: envia'l només a qui l'haja de tindre.", "Lleva los nombres de los músicos: envíalo solo a quien deba tenerlo.",
    "It contains the musicians' names: send it only to those who should have it."],
  shareGo: ["Compartir", "Compartir", "Share"],
  downloaded: ["Fitxer guardat en les descàrregues", "Archivo guardado en las descargas", "File saved in your downloads"],
  csvDay: ["Dia", "Día", "Day"], csvWhat: ["Assaig o acte", "Ensayo o acto", "Rehearsal or act"], csvVoice: ["Veu", "Voz", "Voice"], csvSection: ["Corda", "Cuerda", "Section"], guest: ["Convidat", "Invitado", "Guest"],
  // sending
  sending: ["Connectant amb l'ordinador…", "Conectando con el ordenador…", "Connecting to the computer…"],
  permission: ["Si el mòbil pregunta si pot buscar dispositius en la xarxa local, digues que sí.", "Si el móvil pregunta si puede buscar dispositivos en la red local, di que sí.",
    "If the phone asks to find devices on the local network, say yes."],
  okSaved: ["Guardat en l'ordinador ✓", "Guardado en el ordenador ✓", "Saved on the computer ✓"],
  okFresh: ["Músics al dia ✓", "Músicos al día ✓", "Musicians up to date ✓"],
  known: ["Este mòbil ja estava connectat ✓", "Este móvil ya estaba conectado ✓", "This phone was already connected ✓"],
  noPeopleTitle: ["Encara no hi ha músics", "Todavía no hay músicos", "There are no musicians yet"],
  noPeople: ["Afig els músics en Faristol, en l'ordinador, i torna a connectar.", "Añade los músicos en Faristol, en el ordenador, y vuelve a conectar.", "Add the musicians in Faristol, on the computer, and connect again."],
  okPart: ["Encara queda alguna cosa per enviar", "Todavía queda algo por enviar", "Something still has to be sent"],
  failTitle: ["No ha pogut ser?", "¿No ha podido ser?", "Did it not work?"],
  failSafe: ["No s'ha perdut res: tot continua guardat en este mòbil.", "No se ha perdido nada: todo sigue guardado en este móvil.", "Nothing is lost: everything is still on this phone."],
  check: ["Comprova que:", "Comprueba que:", "Check that:"],
  check1: ["el mòbil està en la Wi-Fi de la banda, no en dades", "el móvil está en la Wi-Fi de la banda, no en datos", "the phone is on the band's Wi-Fi, not on mobile data"],
  check2: ["l'ordinador està encés", "el ordenador está encendido", "the computer is on"],
  check3: ["Faristol està obert en l'ordinador", "Faristol está abierto en el ordenador", "Faristol is open on the computer"],
  again: ["Tornar-ho a provar", "Volver a probar", "Try again"],
  otherWay: ["Provar per un altre camí:", "Probar por otro camino:", "Try another way:"],
  notKnown: ["Si l'ordinador diu que no coneix este mòbil, torna a escanejar el codi QR de Faristol.", "Si el ordenador dice que no conoce este móvil, vuelve a escanear el código QR de Faristol.",
    "If the computer says it does not know this phone, scan Faristol's QR code again."],
  keyTitle: ["L'ordinador no reconeix este mòbil", "El ordenador no reconoce este móvil", "The computer does not know this phone"],
  keyText: ["El codi QR ha canviat. Torna a escanejar el que mostra Faristol en l'ordinador i envia les llistes: continuen totes ací.",
    "El código QR ha cambiado. Vuelve a escanear el que muestra Faristol en el ordenador y envía las listas: siguen todas aquí.",
    "The QR code has changed. Scan the one Faristol shows on the computer again and send the lists: they are all still here."],
  busyTitle: ["L'ordinador no ho ha pogut guardar", "El ordenador no lo ha podido guardar", "The computer could not save it"],
  busyText: ["Mira en l'ordinador si Faristol pot obrir l'arxiu, i torna-ho a provar.", "Mira en el ordenador si Faristol puede abrir el archivo, y vuelve a probar.", "Check on the computer that Faristol can open the archive, and try again."],
  // problems
  badQrTitle: ["Este codi QR no va bé", "Este código QR no funciona", "This QR code does not work"],
  badQr: ["L'enllaç ha arribat incomplet o no és de Faristol. Torna a escanejar el codi que mostra l'ordinador.", "El enlace ha llegado incompleto o no es de Faristol. Vuelve a escanear el código que muestra el ordenador.",
    "The link arrived incomplete or is not from Faristol. Scan the code on the computer again."],
  badAnswerTitle: ["La resposta ha arribat malament", "La respuesta ha llegado mal", "The answer arrived damaged"],
  badAnswer: ["Torna a enviar les llistes. No s'ha perdut res.", "Vuelve a enviar las listas. No se ha perdido nada.", "Send the lists again. Nothing is lost."],
  versionTitle: ["Cal tornar a obrir la pàgina", "Hay que volver a abrir la página", "Open the page again"],
  version: ["Faristol s'ha actualitzat en l'ordinador. Amb internet, tanca esta pàgina i torna-la a obrir.", "Faristol se ha actualizado en el ordenador. Con internet, cierra esta página y vuelve a abrirla.",
    "Faristol has been updated on the computer. With internet, close this page and open it again."],
  fullTitle: ["El mòbil no ha pogut guardar", "El móvil no ha podido guardar", "The phone could not save"],
  full: ["No queda espai o el navegador està en mode privat. L'últim canvi no s'ha guardat.", "No queda espacio o el navegador está en modo privado. El último cambio no se ha guardado.",
    "There is no space left or the browser is in private mode. The last change was not saved."],
  homeTitle: ["Obri-la en Safari", "Ábrela en Safari", "Open it in Safari"],
  homeText: ["Esta icona obri una còpia a banda, que no veu les teues llistes ni pot enviar-les.", "Este icono abre una copia aparte, que no ve tus listas ni puede enviarlas.", "This icon opens a separate copy that cannot see your lists or send them."],
  home1: ["Obri Safari.", "Abre Safari.", "Open Safari."],
  home2: ["Ves al marcador de Faristol, o torna a escanejar el codi QR de l'ordinador.", "Ve al marcador de Faristol, o vuelve a escanear el código QR del ordenador.", "Go to the Faristol bookmark, or scan the QR code on the computer again."],
  home3: ["Ja pots suprimir esta icona.", "Ya puedes eliminar este icono.", "You can delete this icon."],
  oldTitle: ["Este mòbil és massa antic", "Este móvil es demasiado antiguo", "This phone is too old"],
  old: ["Actualitza el navegador, o passa llista amb un altre mòbil.", "Actualiza el navegador, o pasa lista con otro móvil.", "Update the browser, or take attendance with another phone."],
  // settings
  language: ["Llengua", "Idioma", "Language"],
  musicians: ["Músics", "Músicos", "Musicians"],
  musiciansAt: ["{n} músics, al dia el {day}", "{n} músicos, al día el {day}", "{n} musicians, up to date on {day}"],
  refresh: ["Actualitzar els músics", "Actualizar los músicos", "Update the musicians"],
  thisPhone: ["Este mòbil", "Este móvil", "This phone"],
  privacy: ["Els noms i les llistes només estan en este mòbil i en l'ordinador de la banda. No passen per internet.", "Los nombres y las listas solo están en este móvil y en el ordenador de la banda. No pasan por internet.",
    "Names and lists are only on this phone and on the band's computer. They never go through the internet."],
  wipe: ["Esborrar-ho tot d'este mòbil", "Borrarlo todo de este móvil", "Delete everything from this phone"],
  wipeTitle: ["Esborrar-ho tot?", "¿Borrarlo todo?", "Delete everything?"],
  wipeText: ["S'esborraran d'este mòbil els músics i les llistes. El que ja està guardat en l'ordinador no es toca.", "Se borrarán de este móvil los músicos y las listas. Lo que ya está guardado en el ordenador no se toca.",
    "The musicians and lists will be deleted from this phone. What is already saved on the computer is not touched."],
  wipeLose1: ["Hi ha una llista sense enviar: es perdrà per a sempre.", "Hay una lista sin enviar: se perderá para siempre.", "One list has not been sent: it will be lost for ever."],
  wipeLoseN: ["Hi ha {n} llistes sense enviar: es perdran per a sempre.", "Hay {n} listas sin enviar: se perderán para siempre.", "{n} lists have not been sent: they will be lost for ever."],
  wipeGo: ["Esborrar-ho tot", "Borrarlo todo", "Delete everything"],
  wiped: ["Tot esborrat", "Todo borrado", "Everything deleted"],
  edition: ["Versió {v}", "Versión {v}", "Version {v}"],
};

const DAYS = [
  ["diumenge", "dilluns", "dimarts", "dimecres", "dijous", "divendres", "dissabte"],
  ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
  ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]];
const MONTHS = [
  ["de gener", "de febrer", "de març", "d'abril", "de maig", "de juny", "de juliol", "d'agost", "de setembre", "d'octubre", "de novembre", "de desembre"],
  ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"].map(m => "de " + m),
  ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]];

let at = 0;
export const language = () => LANGUAGES[at][0];
export function setLanguage(code) { at = Math.max(0, LANGUAGES.findIndex(l => l[0] === code)); }

export function t(key, values = {}) {
  return T[key][at].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}
/** One or many: key + "1" / key + "N". */
export const tn = (key, n) => t(key + (n === 1 ? "1" : "N"), { n });

export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "dimarts, 12 de gener", with "Hui" and "Ahir", and the year only when it is another one. */
export function dayName(iso, relative = true) {
  const [y, m, d] = iso.split("-").map(Number), now = new Date(), before = new Date();
  before.setDate(now.getDate() - 1);
  const date = `${d} ${MONTHS[at][m - 1]}` + (y === now.getFullYear() ? "" : at === 0 ? ` del ${y}` : at === 1 ? ` de ${y}` : ` ${y}`);
  if (relative && iso === isoDay(now)) return `${t("today")}, ${date}`;
  if (relative && iso === isoDay(before)) return `${t("yesterday")}, ${date}`;
  const name = DAYS[at][new Date(y, m - 1, d).getDay()];
  return `${name[0].toUpperCase()}${name.slice(1)}, ${date}`;
}

export const allTexts = T;           // for the tests
