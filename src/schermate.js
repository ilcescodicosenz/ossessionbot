// Schermate verticali come il menu telefono: una sola grafica per profilo, classifiche e banca.
// Disegni nostri, solo tratto e testo: niente emoji grafiche di terzi. Se sharp manca o sbaglia,
// chi chiama riceve null e manda il testo completo, come sempre.
import { STILE_TELEFONO } from './telefono.js'

export const DIMENSIONI_SCHERMATA = { larghezza: 816, altezza: 1376, schermo: { x: 44, y: 44, larghezza: 728, altezza: 1288, raggio: 88 }, foto: { x: 584, y: 128, lato: 132 } }
/* gli stessi colori delle schede profilo, più il rosso del menu telefono */
export const TEMI_SCHERMATA = {
  rosso: { a: STILE_TELEFONO.rosso, b: STILE_TELEFONO.rossoScuro, fondo: '#160406' },
  azzurro: { a: '#35e0f2', b: '#0b6f86', fondo: '#04141a' }, arancio: { a: '#ff7a59', b: '#8a2f16', fondo: '#1a0b06' },
  viola: { a: '#a58bff', b: '#4b2f8a', fondo: '#100a22' }, verde: { a: '#5fe3a1', b: '#14704a', fondo: '#04160e' },
  oro: { a: '#ffd05c', b: '#8a5f0a', fondo: '#1a1204' }, rosa: { a: '#ff6fa5', b: '#8a2450', fondo: '#1a0612' },
  blu: { a: '#4da3ff', b: '#174a8a', fondo: '#050f22' }
}
const FONT_BASE = "'Segoe UI', 'Helvetica Neue', Arial, 'Liberation Sans', sans-serif"
const escBase = s => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
/* come in carta.js: via i simboli che diventerebbero quadratini, restano lettere, numeri e punteggiatura */
const puroBase = s => (String(s ?? '').normalize('NFKC').replace(/[^\p{Script=Latin}\p{N}\p{P}+ ]/gu, '').replace(/\s+/g, ' ').trim() || '')
const caratteri = s => [...String(s ?? '')]
export const tagliaSchermata = (s, n) => { const c = caratteri(s); return c.length > n ? c.slice(0, Math.max(1, n - 1)).join('').trimEnd() + '…' : String(s ?? '') }
/* larghezza stimata: basta per non far uscire il testo dalla cornice, senza misurare i caratteri uno a uno */
const larghezza = (s, dim) => caratteri(s).reduce((a, c) => a + (/[ilj.,:;|! ]/.test(c) ? .3 : /[mwMW@]/.test(c) ? .88 : /[A-Z0-9]/.test(c) ? .64 : .54), 0) * dim
const adatta = (s, max, dim, min = 20) => { let d = dim; while (d > min && larghezza(s, d) > max) d -= 2; return d }
const tronca = (s, max, dim) => { s = String(s ?? ''); if (larghezza(s, dim) <= max) return s; const c = caratteri(s); while (c.length > 1 && larghezza(c.join('') + '…', dim) > max) c.pop(); return c.join('').trimEnd() + '…' }
const spezza = (s, max, dim, righeMax = 2) => {
  const parole = String(s ?? '').split(/\s+/).filter(Boolean), righe = []; let r = ''
  for (const p of parole) { if (r && larghezza(r + ' ' + p, dim) > max) { righe.push(r); r = p; if (righe.length === righeMax) break } else r = r ? r + ' ' + p : p }
  if (righe.length < righeMax && r) righe.push(r)
  if (righe.length === righeMax) righe[righeMax - 1] = tronca(righe.slice(righeMax - 1).join(' ') + (parole.join(' ').length > righe.join(' ').length ? ' …' : ''), max, dim)
  return righe.length ? righe : ['']
}
const temaDi = t => TEMI_SCHERMATA[t] || Object.values(TEMI_SCHERMATA).find(x => x.a.toLowerCase() === String(t || '').toLowerCase()) || (/^#[0-9a-f]{6}$/i.test(t || '') ? { a: t, b: '#22242c', fondo: '#0b0c10' } : TEMI_SCHERMATA.rosso)
const numero = v => typeof v === 'number' && Number.isFinite(v) ? Math.floor(v).toLocaleString('it-IT', { useGrouping: 'always' }) : String(v ?? '')

/* icone nostre, 48 per 48, solo tratto, nella stessa mano di quelle del menu */
const ICONE = {
  gemma: '<path d="M14 10h20l8 11-18 19L6 21z"/><path d="M6 21h36M18 21l6 18 6-18-6-11z"/>',
  trofeo: '<path d="M15 9h18v11a9 9 0 0 1-18 0zM15 12H8c0 7 3 9 7 9M33 12h7c0 7-3 9-7 9M24 29v6M16 39h16"/>',
  banca: '<path d="M8 18L24 8l16 10M10 18v18M19 18v18M29 18v18M38 18v18M6 40h36M6 18h36"/>',
  scudo: '<path d="M24 6l15 6v11c0 10-7 16-15 19C16 39 9 33 9 23V12z"/><path d="M17 24l5 5 9-10"/>',
  stella: '<path d="M24 7l5 11 12 2-9 8 3 12-11-6-11 6 3-12-9-8 12-2z"/>',
  cuore: '<path d="M24 39S7 29 7 18a8.5 8.5 0 0 1 17-2 8.5 8.5 0 0 1 17 2c0 11-17 21-17 21z"/>',
  persona: '<circle cx="24" cy="17" r="8"/><path d="M7 41c2-9 9-13 17-13s15 4 17 13"/>',
  gruppo: '<circle cx="18" cy="17" r="7"/><path d="M5 39c0-8 6-12 13-12s13 4 13 12M31 11a7 7 0 0 1 0 13M35 28c5 1 8 5 8 11"/>'
}
const icona = (nome, x, y, lato, colore, spessore = 2.7) => ICONE[nome] ? `<g transform="translate(${x},${y}) scale(${lato / 48})" fill="none" stroke="${colore}" stroke-width="${spessore}" stroke-linecap="round" stroke-linejoin="round">${ICONE[nome]}</g>` : ''

/**
 * La schermata in SVG. dati: { occhiello, titolo, sottotitolo, icona, badge[], eroe:{etichetta,valore,nota},
 * righe:[{ etichetta, valore, nota, sinistra, evidenza, progresso (0-1), colore }], piede, tema, ora, marchio }
 * opz: { esc, puro, FONT, foto } — foto vera significa solo che il titolo lascia spazio al ritratto tondo.
 */
export function svgSchermata(dati = {}, opz = {}) {
  const esc = opz.esc || escBase, puro = opz.puro || puroBase, FONT = opz.FONT || FONT_BASE
  const { larghezza: W, altezza: H, schermo: S, foto: F } = DIMENSIONI_SCHERMATA, t = temaDi(dati.tema || dati.colore)
  const X = S.x + 40, L = S.larghezza - 80, destra = X + L, conFoto = !!opz.foto
  const testo = (x, y, dim, colore, v, altro = '') => `<text x="${x}" y="${y}" font-size="${dim}" fill="${colore}" font-family="${FONT}" ${altro}>${esc(v)}</text>`
  const pulito = (v, n = 90) => tagliaSchermata(puro(v), n)
  const s = [`<defs><linearGradient id="fondo" x2="0" y2="1"><stop stop-color="${t.fondo}"/><stop offset=".55" stop-color="#07080c"/><stop offset="1" stop-color="${t.b}"/></linearGradient><linearGradient id="accento" x2="1" y2="1"><stop stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient><clipPath id="schermo"><rect x="${S.x}" y="${S.y}" width="${S.larghezza}" height="${S.altezza}" rx="${S.raggio}"/></clipPath></defs>`]
  s.push(`<rect width="${W}" height="${H}" fill="${STILE_TELEFONO.cornice}"/><rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="104" fill="#000" stroke="${STILE_TELEFONO.bordo}" stroke-width="5"/>`)
  s.push(`<g clip-path="url(#schermo)"><rect x="${S.x}" y="${S.y}" width="${S.larghezza}" height="${S.altezza}" fill="url(#fondo)"/><ellipse cx="${S.x + 90}" cy="${S.y + 150}" rx="330" ry="260" fill="${t.a}" fill-opacity=".16"/><ellipse cx="${S.x + S.larghezza - 40}" cy="${S.y + S.altezza - 90}" rx="300" ry="240" fill="${t.a}" fill-opacity=".12"/>`)
  /* barra di stato e tacca, come nel menu */
  s.push(testo(X + 8, S.y + 52, 27, '#fff', pulito(dati.ora || 'Ossession', 18), 'font-weight="700"'))
  s.push(`<rect x="${W / 2 - 82}" y="${S.y + 18}" width="164" height="34" rx="17" fill="#000"/><g fill="#fff"><rect x="${destra - 118}" y="${S.y + 40}" width="6" height="10" rx="2"/><rect x="${destra - 108}" y="${S.y + 35}" width="6" height="15" rx="2"/><rect x="${destra - 98}" y="${S.y + 30}" width="6" height="20" rx="2"/><rect x="${destra - 88}" y="${S.y + 25}" width="6" height="25" rx="2"/></g><rect x="${destra - 68}" y="${S.y + 27}" width="52" height="24" rx="7" fill="none" stroke="#fff" stroke-width="2.2"/><rect x="${destra - 63}" y="${S.y + 32}" width="32" height="14" rx="3" fill="#fff"/><rect x="${destra - 13}" y="${S.y + 34}" width="4" height="10" rx="2" fill="#fff"/>`)
  let y = S.y + 118
  if (dati.occhiello) { s.push(testo(X, y, 24, t.a, tronca(pulito(dati.occhiello, 42).toLocaleUpperCase('it'), conFoto ? L - F.lato - 24 : L, 24), 'font-weight="800" letter-spacing="2"')); y += 18 }
  const titoloL = conFoto ? L - F.lato - 28 : L - (dati.icona ? 92 : 0)
  const titolo = pulito(dati.titolo || 'Ossession Bot', 64), dimTitolo = adatta(titolo, titoloL, 58, 34)
  const righeTitolo = spezza(titolo, titoloL, dimTitolo, 2)
  righeTitolo.forEach((r, i) => s.push(testo(X, y + 52 + i * (dimTitolo + 8), dimTitolo, '#fff', r, 'font-weight="800"')))
  y += 52 + (righeTitolo.length - 1) * (dimTitolo + 8) + 16
  if (dati.icona && !conFoto) s.push(`<rect x="${destra - 78}" y="${S.y + 104}" width="78" height="78" rx="22" fill="url(#accento)"/>` + icona(dati.icona, destra - 63, S.y + 119, 48, '#fff'))
  if (conFoto) s.push(`<circle cx="${F.x + F.lato / 2}" cy="${F.y + F.lato / 2}" r="${F.lato / 2 + 5}" fill="none" stroke="${t.a}" stroke-width="5"/>`)
  if (dati.sottotitolo) { const sub = pulito(dati.sottotitolo, 110); spezza(sub, conFoto ? L - F.lato - 28 : L, 27, 2).forEach((r, i) => s.push(testo(X, y + 30 + i * 34, 27, '#c3ccd6', r))); y += 30 + (spezza(sub, conFoto ? L - F.lato - 28 : L, 27, 2).length - 1) * 34 + 18 }
  const badge = (Array.isArray(dati.badge) ? dati.badge : []).map(x => pulito(x, 26)).filter(Boolean).slice(0, 6)
  if (badge.length) {
    let bx = X, by = y + 12, file = 1
    for (const b of badge) { const w = Math.min(L, larghezza(b, 23) + 38); if (bx + w > destra && bx > X) { if (file === 2) break; file++; bx = X; by += 56 } s.push(`<rect x="${bx}" y="${by}" width="${w}" height="44" rx="22" fill="${t.a}" fill-opacity=".18" stroke="${t.a}" stroke-opacity=".65" stroke-width="2"/>` + testo(bx + w / 2, by + 30, 23, '#fff', tronca(b, w - 28, 23), 'font-weight="700" text-anchor="middle"')); bx += w + 12 }
    y = by + 62
  }
  if (dati.eroe) {
    const e = dati.eroe, valore = pulito(numero(e.valore), 34)
    s.push(`<rect x="${X}" y="${y + 10}" width="${L}" height="154" rx="30" fill="url(#accento)"/><rect x="${X + 1}" y="${y + 11}" width="${L - 2}" height="152" rx="29" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`)
    s.push(testo(X + 30, y + 56, 24, '#fff', tronca(pulito(e.etichetta, 40).toLocaleUpperCase('it'), L - 150, 24), 'font-weight="800" letter-spacing="1.5" fill-opacity=".88"'))
    s.push(testo(X + 28, y + 126, adatta(valore, L - 150, 64, 34), '#fff', valore, 'font-weight="800"'))
    if (e.nota) s.push(testo(destra - 28, y + 126, adatta(pulito(e.nota, 30), 190, 26, 19), '#fff', tronca(pulito(e.nota, 30), 190, 26), 'font-weight="700" text-anchor="end" fill-opacity=".9"'))
    if (dati.icona) s.push(icona(dati.icona, destra - 92, y + 34, 58, '#fff'))
    y += 182
  }
  const righe = (Array.isArray(dati.righe) ? dati.righe : []).slice(0, 12).map(r => typeof r === 'string' ? { etichetta: r } : r || {})
  const fondoRighe = S.y + S.altezza - 118, spazio = Math.max(0, fondoRighe - y - 8)
  const altezzaRiga = righe.length ? Math.max(54, Math.min(92, Math.floor((spazio - (righe.length - 1) * 10) / righe.length))) : 0
  righe.forEach((r, i) => {
    const ry = y + 8 + i * (altezzaRiga + 10), evidenziata = !!r.evidenza, colore = /^#[0-9a-f]{6}$/i.test(r.colore || '') ? r.colore : t.a
    s.push(`<rect x="${X}" y="${ry}" width="${L}" height="${altezzaRiga}" rx="24" fill="${evidenziata ? t.a : '#ffffff'}" fill-opacity="${evidenziata ? .24 : .07}" stroke="${evidenziata ? t.a : '#ffffff'}" stroke-opacity="${evidenziata ? .9 : .1}" stroke-width="2"/>`)
    let tx = X + 26
    if (r.sinistra !== undefined && r.sinistra !== '') {
      const lato = Math.min(48, altezzaRiga - 14), cy = ry + altezzaRiga / 2
      s.push(`<circle cx="${X + 24 + lato / 2}" cy="${cy}" r="${lato / 2}" fill="${i < 3 && r.podio ? ['#ffd05c', '#cfd9e2', '#e39a5f'][i] : colore}" fill-opacity="${i < 3 && r.podio ? 1 : .9}"/>`)
      s.push(testo(X + 24 + lato / 2, cy + 10, adatta(pulito(r.sinistra, 5), lato - 10, 27, 17), '#101318', pulito(r.sinistra, 5), 'font-weight="800" text-anchor="middle"'))
      tx = X + 40 + lato
    }
    const valore = r.valore === undefined || r.valore === '' ? '' : pulito(numero(r.valore), 36)
    const dimValore = valore ? adatta(valore, 230, 31, 20) : 0, spazioValore = valore ? Math.min(238, larghezza(valore, dimValore) + 18) : 0
    const etichetta = pulito(r.etichetta, 64), nota = r.nota ? pulito(r.nota, 72) : ''
    const centro = ry + altezzaRiga / 2
    if (nota && altezzaRiga >= 72) {
      s.push(testo(tx, centro - 4, adatta(etichetta, destra - 24 - spazioValore - tx, 29, 20), '#fff', tronca(etichetta, destra - 24 - spazioValore - tx, 29), 'font-weight="700"'))
      s.push(testo(tx, centro + 27, 22, '#aeb9c6', tronca(nota, destra - 24 - spazioValore - tx, 22)))
    } else s.push(testo(tx, centro + 10, adatta(etichetta, destra - 24 - spazioValore - tx, 29, 20), '#fff', tronca(etichetta, destra - 24 - spazioValore - tx, 29), 'font-weight="700"'))
    if (valore) s.push(testo(destra - 24, centro + 11, dimValore, evidenziata ? '#fff' : t.a, tronca(valore, 230, dimValore), 'font-weight="800" text-anchor="end"'))
    if (typeof r.progresso === 'number' && Number.isFinite(r.progresso)) {
      const p = Math.max(0, Math.min(1, r.progresso)), bw = L - 52
      s.push(`<rect x="${X + 26}" y="${ry + altezzaRiga - 16}" width="${bw}" height="7" rx="3.5" fill="#fff" fill-opacity=".16"/><rect x="${X + 26}" y="${ry + altezzaRiga - 16}" width="${Math.max(7, bw * p)}" height="7" rx="3.5" fill="${colore}"/>`)
    }
  })
  const piede = pulito(dati.piede, 120)
  if (piede) spezza(piede, L, 24, 2).forEach((r, i) => s.push(testo(W / 2, S.y + S.altezza - 72 + i * 30, 24, '#c3ccd6', r, 'text-anchor="middle"')))
  s.push(testo(W / 2, S.y + S.altezza - 24, 20, '#8d99a8', tronca(pulito(dati.marchio || 'Ossession Bot · di Cesco', 48), L, 20), 'font-weight="700" text-anchor="middle" letter-spacing="1"'))
  s.push(`<rect x="${W / 2 - 92}" y="${S.y + S.altezza - 12}" width="184" height="6" rx="3" fill="#fff" fill-opacity=".55"/></g>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT}">${s.join('')}</svg>`
}

/* lo stesso contenuto in testo: è la riserva quando la figura non parte, e serve a chi integra la banca */
export function testoSchermata(dati = {}) {
  const righe = []
  if (dati.occhiello) righe.push(String(dati.occhiello).toLocaleUpperCase('it'))
  if (dati.titolo) righe.push(`*${dati.titolo}*`)
  if (dati.sottotitolo) righe.push(String(dati.sottotitolo))
  if (dati.badge?.length) righe.push(dati.badge.filter(Boolean).join(' · '))
  if (dati.eroe) righe.push('', `${dati.eroe.etichetta}: *${numero(dati.eroe.valore)}*${dati.eroe.nota ? ' · ' + dati.eroe.nota : ''}`)
  const voci = (dati.righe || []).map(r => typeof r === 'string' ? { etichetta: r } : r).filter(r => r?.etichetta)
  if (voci.length) righe.push('', ...voci.map(r => `${r.sinistra !== undefined && r.sinistra !== '' ? r.sinistra + '. ' : '▸ '}${r.etichetta}${r.valore !== undefined && r.valore !== '' ? ': *' + numero(r.valore) + '*' : ''}${r.nota ? ' · ' + r.nota : ''}${r.evidenza ? ' 👈' : ''}`))
  if (dati.piede) righe.push('', String(dati.piede))
  return righe.join('\n')
}

/* i dati della banca, senza segreti: del PIN si dice solo se c'è, mai il valore */
export function datiBancaSchermata(d = {}) {
  const pin = d.pin === true || (typeof d.pin === 'string' && d.pin.trim() && !/^false$/i.test(d.pin.trim())) ? (typeof d.pin === 'string' && !/^\d+$/.test(d.pin.trim()) && !/^true$/i.test(d.pin.trim()) ? d.pin.trim() : 'Attivo') : 'Non impostato'
  const prestito = d.prestito && typeof d.prestito === 'object' ? d.prestito : d.prestito ? { q: d.prestito } : null
  const righe = [
    { etichetta: 'In tasca', valore: numero(d.tasca ?? d.soldi ?? 0) + ' gemme', nota: (d.tasca ?? d.soldi ?? 0) >= 500 ? 'Te le possono rubare' : '' },
    { etichetta: 'In banca', valore: numero(d.banca ?? 0) + ' gemme', nota: d.interessi ? `Interessi ${d.interessi}` : '' },
    { etichetta: 'Prestito', valore: prestito ? numero(prestito.q ?? prestito.importo ?? 0) + ' gemme' : 'Nessuno', nota: prestito ? (prestito.scaduto ? 'Scaduto' : prestito.scadenza ? 'Entro ' + prestito.scadenza : 'Da restituire') : 'Sei a posto', evidenza: !!prestito?.scaduto },
    { etichetta: 'Limite prestito', valore: d.limitePrestito !== undefined ? numero(d.limitePrestito) + ' gemme' : '—' },
    { etichetta: 'PIN banca', valore: pin, nota: pin === 'Non impostato' ? 'Consigliato per proteggere il conto' : 'Il valore non si mostra mai' }
  ]
  if (d.vincolate) righe.push({ etichetta: 'Vincolate', valore: numero(d.vincolate) + ' gemme' })
  if (d.salvadanaio) righe.push({ etichetta: 'Salvadanaio', valore: typeof d.salvadanaio === 'string' ? d.salvadanaio : `${numero(d.salvadanaio.q || 0)} su ${numero(d.salvadanaio.m || 0)}`, nota: d.salvadanaio.n || '' })
  if (d.antifurto) righe.push({ etichetta: 'Antifurto', valore: typeof d.antifurto === 'string' ? d.antifurto : 'Acceso' })
  return {
    occhiello: 'Banca Ossession', titolo: d.nome || 'Il tuo conto', icona: 'banca', tema: d.tema || 'oro',
    sottotitolo: d.conto ? `Conto ${String(d.conto).replace(/^[^\p{L}\p{N}]+/u, '')}` : 'Saldo, prestiti e sicurezza',
    badge: [pin === 'Non impostato' ? 'PIN da impostare' : 'PIN attivo', prestito?.scaduto ? 'Prestito scaduto' : ''].filter(Boolean),
    eroe: { etichetta: 'Patrimonio', valore: numero(d.totale ?? (Number(d.tasca ?? d.soldi ?? 0) + Number(d.banca ?? 0))) + ' gemme', nota: d.domani ? `Domani +${numero(d.domani)}` : '' },
    righe, piede: d.piede || 'Deposita, preleva e ripaga dai comandi della banca.', ora: d.ora, marchio: d.marchio
  }
}

/**
 * Chi disegna davvero. S è il caricatore di sharp di carta.js (pigro e opzionale), tondo fa il ritratto tondo.
 * Ogni funzione torna un Buffer JPEG oppure null: mai un errore verso chi ha scritto il comando.
 */
export function creaSchermate({ S, esc, puro, FONT, tondo, marchio, ora } = {}) {
  const cache = new Map() /* poche figure già fatte: classifiche uguali non si ridisegnano sul telefono lento */
  const schermataTelefono = async (dati = {}, opz = {}) => {
    try {
      if (!S) return null
      const d = { marchio, ora: dati.ora || (opz.ora ? ora?.() : undefined), ...dati }
      const chiave = opz.cache === false ? '' : JSON.stringify(d) + '|' + (opz.foto ? opz.foto.length : 0)
      if (chiave && cache.has(chiave)) { const v = cache.get(chiave); cache.delete(chiave); cache.set(chiave, v); return v }
      const s = await S(), svg = Buffer.from(svgSchermata(d, { esc, puro, FONT, foto: !!opz.foto }))
      let disegno = s(svg)
      if (opz.foto) disegno = disegno.composite([{ input: opz.foto, left: DIMENSIONI_SCHERMATA.foto.x, top: DIMENSIONI_SCHERMATA.foto.y }])
      const figura = await disegno.jpeg({ quality: 82, chromaSubsampling: '4:2:0' }).toBuffer()
      if (chiave) { cache.set(chiave, figura); if (cache.size > 24) cache.delete(cache.keys().next().value) }
      return figura
    } catch { return null }
  }
  const profiloTelefono = async (d = {}) => {
    let foto = null
    if (tondo) try { foto = await tondo(d.foto, DIMENSIONI_SCHERMATA.foto.lato, d.id || d.nome || 'utente', d.nome || 'Utente') } catch { foto = null }
    const serve = Number(d.serve) || 0, fatti = Number(d.fatti) || 0
    return schermataTelefono({
      occhiello: 'Profilo', titolo: d.nome || 'Utente', icona: 'persona', tema: d.tema || d.colore,
      sottotitolo: [d.titolo, d.zona].filter(Boolean).join(' · '),
      badge: [...(d.badge || []), ...(d.interessi || []).slice(0, 4)].filter(Boolean).slice(0, 6),
      eroe: { etichetta: `Livello ${d.livello ?? 0}`, valore: `${numero(fatti)} su ${numero(serve)} punti`, nota: serve ? Math.round(Math.max(0, Math.min(1, fatti / serve)) * 100) + '%' : '' },
      righe: [
        { etichetta: 'Avanzamento livello', valore: serve ? Math.round(Math.max(0, Math.min(1, fatti / serve)) * 100) + '%' : '—', progresso: serve ? fatti / serve : 0 },
        { etichetta: 'Gemme', valore: numero(d.gemme ?? 0), nota: 'Tasca e banca insieme' },
        { etichetta: 'Messaggi', valore: numero(d.messaggi ?? 0) },
        { etichetta: 'Trofei', valore: numero(d.trofei ?? 0) },
        ...(d.ruolo ? [{ etichetta: 'Ruolo nel gruppo', valore: d.ruolo }] : []),
        ...(d.extra || [])
      ],
      piede: d.piede, ora: d.ora
    }, { foto, cache: false })
  }
  const classificaTelefono = async (d = {}) => {
    const voci = (d.voci || []).slice(0, 10).map((v, i) => ({
      sinistra: v.posto ?? i + 1, podio: true, etichetta: v.nome || '—', nota: v.nota || '',
      valore: numero(v.valore ?? v.punti ?? 0) + (d.unita ? ' ' + d.unita : ''), evidenza: !!v.evidenza, colore: v.colore
    }))
    if (d.posizione && d.posizione.posto > 10) voci.push({ sinistra: d.posizione.posto, etichetta: d.posizione.nome || 'Voi', nota: d.posizione.nota || 'La vostra posizione', valore: numero(d.posizione.valore ?? 0) + (d.unita ? ' ' + d.unita : ''), evidenza: true })
    return schermataTelefono({
      occhiello: d.occhiello || 'Classifica', titolo: d.titolo || 'Classifica', sottotitolo: d.sottotitolo,
      icona: d.icona || 'trofeo', tema: d.tema || 'oro', badge: d.badge || [], righe: voci,
      piede: d.piede, ora: d.ora
    })
  }
  const bancaTelefono = d => schermataTelefono(datiBancaSchermata(d), { cache: false })
  return { schermataTelefono, profiloTelefono, classificaTelefono, bancaTelefono, svgSchermata: (d, o) => svgSchermata({ marchio, ...d }, { esc, puro, FONT, ...o }), testoSchermata }
}
