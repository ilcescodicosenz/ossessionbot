// Il menu come lo schermo di un telefono: l'occhio del logo per sfondo, le parti del bot come app. Il fondo si disegna una volta sola, nome, gemme e ora ogni volta.
import { anton } from './risorse.js'
const W = 900, H = 1640, B = 64, TW = W + B * 2, TH = H + B * 2
/* la cornice e il rosso del menu, riusati dalle schermate di profilo, classifiche e banca */
export const STILE_TELEFONO = { cornice: '#1a1a1c', bordo: '#6b6b70', rosso: '#e0202c', rossoScuro: '#7a0a12' }
/* icone nostre, 48 per 48, solo tratto */
const ICONE = {
Quiz:'<circle cx="24" cy="24" r="17"/><path d="M18 19a6 6 0 1 1 8 6c-2 1-2 2-2 4"/><path d="M24 34v.5"/>',
Horror:'<path d="M10 40V22a14 14 0 0 1 28 0v18l-5-4-4.5 4-4.5-4-4.5 4-4.5-4z"/><path d="M19 22v1M29 22v1"/>',
Sfide:'<path d="M9 9l22 22M39 9L17 31M12 30l6 6M36 30l-6 6M9 39l5-5M39 39l-5-5"/>',
IA:'<rect x="11" y="15" width="26" height="22" rx="7"/><path d="M24 15V8M19 25v2M29 25v2M20 32h8M7 24v6M41 24v6"/>',
Gemme:'<path d="M14 10h20l8 11-18 19L6 21z"/><path d="M6 21h36M18 21l6 18 6-18-6-11z"/>',
'Casinò':'<rect x="9" y="9" width="30" height="30" rx="7"/><path d="M17 17v.5M31 17v.5M24 24v.5M17 31v.5M31 31v.5"/>',
Coppie:'<path d="M24 39S7 29 7 18a8.500 8.500 0 0 1 17-2 8.500 8.500 0 0 1 17 2c0 11-17 21-17 21z"/>',
Classifiche:'<path d="M15 9h18v11a9 9 0 0 1-18 0zM15 12H8c0 7 3 9 7 9M33 12h7c0 7-3 9-7 9M24 29v6M16 39h16"/>',
Musica:'<path d="M18 35V12l20-4v23"/><circle cx="13" cy="35" r="5"/><circle cx="33" cy="31" r="5"/>',
Foto:'<path d="M8 16h8l3-5h10l3 5h8v22H8z"/><circle cx="24" cy="26" r="7"/>',
Sticker:'<path d="M10 9h28v19L28 39H10z"/><path d="M28 39V28h10M18 19v1M29 19v1M18 25c2 3 6 3 8 1"/>',
Voce:'<rect x="18" y="6" width="12" height="22" rx="6"/><path d="M11 23a13 13 0 0 0 26 0M24 36v6"/>',
Menu:'<path d="M10 14h28M10 24h28M10 34h28"/>',Gruppo:'<circle cx="18" cy="17" r="7"/><path d="M5 39c0-8 6-12 13-12s13 4 13 12M31 11a7 7 0 0 1 0 13M35 28c5 1 8 5 8 11"/>',Admin:'<path d="M24 6l15 6v11c0 10-7 16-15 19C16 39 9 33 9 23V12z"/><path d="M17 24l5 5 9-10"/>',Idee:'<path d="M17 32a13 13 0 1 1 14 0v5H17zM19 42h10"/>'}
/* nome sotto l'icona, comando che apre */
export const APP = [['Quiz', 'menuquiz'], ['Horror', 'menuhorror'], ['Sfide', 'sfide'], ['IA', 'menuai'], ['Gemme', 'menusoldi'], ['Casinò', 'menucasino'], ['Coppie', 'menucoppie'], ['Classifiche', 'menuclassifiche'], ['Musica', 'menumusica'], ['Foto', 'menufoto'], ['Sticker', 'menusticker'], ['Voce', 'menuvoce'], ['Menu', 'menu'], ['Gruppo', 'menugruppo'], ['Admin', 'menuadmin'], ['Idee', 'idea']]
const svg = x => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${x}</svg>`)
export const telefono = ({ S, esc, puro, FONT }) => {
  const fatti = new Map()
  const app = (n, x, y, giu) => `<g transform="translate(${x},${y})"><rect width="136" height="136" rx="32" fill="url(#ic)"/><rect x="1" y="1" width="134" height="134" rx="31" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/><g transform="translate(29,29) scale(1.63)" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${ICONE[n]}</g>${giu ? '' : `<text x="68" y="174" text-anchor="middle" font-size="25" fill="#fff" font-family="${FONT}">${n}</text>`}</g>`
  /* tutto quello che non cambia: cornice, occhio, scritta, icone */
  const fondo = async (nome, testata) => {
    const s = await S(), occhio = await s(testata).extract({ left: 0, top: 0, width: 720, height: 425 }).resize(860).png().toBuffer(), tb = await s({ text: { text: `<span foreground="#fff" letter_spacing="2600">${esc(nome.toLocaleUpperCase('it'))}</span>`, font: 'Anton 60', fontfile: anton(), rgba: true, dpi: 150 } }).png().toBuffer(), tz = await s(tb).trim().resize({ width: 640, height: 100, fit: 'inside' }).png().toBuffer(), tm = await s(tz).metadata()
    const sopra = svg(`<defs><linearGradient id="ic" x2="0" y2="1"><stop stop-color="${STILE_TELEFONO.rosso}"/><stop offset="1" stop-color="${STILE_TELEFONO.rossoScuro}"/></linearGradient><linearGradient id="f" x2="0" y2="1"><stop stop-color="#050102" stop-opacity="0"/><stop offset="1" stop-color="#050102"/></linearGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#050102"/><stop offset="1" stop-color="#050102" stop-opacity="0"/></linearGradient></defs><rect y="455" width="${W}" height="130" fill="url(#f)"/><rect y="584" width="${W}" height="50" fill="#050102"/><rect y="633" width="${W}" height="60" fill="url(#g)"/><g fill="#fff"><rect x="690" y="60" width="7" height="12" rx="2"/><rect x="701" y="54" width="7" height="18" rx="2"/><rect x="712" y="48" width="7" height="24" rx="2"/><rect x="723" y="42" width="7" height="30" rx="2"/></g><rect x="752" y="44" width="60" height="28" rx="8" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="757" y="49" width="38" height="18" rx="4" fill="#fff"/><rect x="815" y="53" width="4" height="10" rx="2" fill="#fff"/><rect x="44" y="690" width="812" height="104" rx="30" fill="#fff" fill-opacity=".1"/>${APP.slice(0, 12).map(([n], i) => app(n, 62 + i % 4 * 211, 834 + Math.floor(i / 4) * 204)).join('')}<rect x="34" y="1444" width="832" height="166" rx="52" fill="#fff" fill-opacity=".12"/>${APP.slice(12).map(([n], i) => app(n, 62 + i * 211, 1459, 1)).join('')}`)
    const schermo = await s(svg(`<defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#000"/><stop offset=".42" stop-color="#070102"/><stop offset="1" stop-color="#3a0408"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#b)"/>`)).composite([{ input: occhio, left: 20, top: 120 }, { input: sopra, left: 0, top: 0 }, { input: tz, left: Math.round((W - tm.width) / 2), top: 665 - tm.height }]).png().toBuffer()
    const tondo = await s(schermo).composite([{ input: svg(`<rect width="${W}" height="${H}" rx="108" fill="#fff"/>`), blend: 'dest-in' }]).png().toBuffer()
    return s(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="${TH}"><rect width="${TW}" height="${TH}" fill="${STILE_TELEFONO.cornice}"/><rect x="40" y="40" width="${TW - 80}" height="${TH - 80}" rx="130" fill="#000" stroke="${STILE_TELEFONO.bordo}" stroke-width="6"/></svg>`)).composite([{ input: tondo, left: B, top: B }]).png().toBuffer()
  }
  return async ({ bot, testata, nome, livello, gemme, comandi, ora }) => {
    const s = await S(); let p = fatti.get(bot); if (!p) { p = fondo(bot, testata); fatti.set(bot, p); p.catch(() => fatti.delete(bot)); if (fatti.size > 3) fatti.delete(fatti.keys().next().value) }
    const n = [...puro(nome)], corto = n.length > 20 ? n.slice(0, 19).join('') + '…' : n.join(''), t = (x, y, d, col, v, altro = '') => `<text x="${x}" y="${y}" font-size="${d}" fill="${col}" font-family="${FONT}" ${altro}>${esc(v)}</text>`
    return s(await p).composite([{ input: svg(t(78, 72, 34, '#fff', ora, 'font-weight="700"') + t(78, 733, 25, '#ff8d94', `${corto} · livello ${livello}`) + t(78, 774, 33, '#fff', `${gemme} gemme`, 'font-weight="700"') + t(822, 757, 27, '#fff', comandi, 'text-anchor="end"')), left: B, top: B }]).jpeg({ quality: 86 }).toBuffer()
  }
}
