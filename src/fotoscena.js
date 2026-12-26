// Le foto dei giochi horror: fotografie vere e libere da diritti (Wikimedia Commons), guardate e scelte una per una.
// Si scaricano una volta sola, con calma, e restano sul computer. Se manca la rete il bot disegna lui la scena.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { scegli as pesca, pulisci } from './util.js'
const scegli = l => l.length ? pesca(l) : undefined
export const FOTO = {
  casa: ['The_Abandoned_Castle_(Explore)_-_Flickr_-_Bert_Kaufmann.jpg', 'The_Abandoned_Castle_(Explore)_-_Flickr_-_Bert_Kaufmann_(1).jpg', '301-365_Geisterhaus_in_Emmerich_-_Flickr_-_Maarten_Takens.jpg'],
  corridoio: ['Window_at_the_of_the_dark_hallway_at_the_old_abandoned_building.jpg', 'Sjögunnarsbo_sanatorium_2.jpg', 'Gálfi_Béla_Kórház,_budakalászi_részleg,_17.jpg', 'Hallway_at_the_now-abandoned_Eastern_State_Penitentiary,_Philadelphia,_Pennsylvania_LCCN2011634512.tif'],
  scale: ['Staircase_of_the_abandoned_Central_Hotel_in_Annan,_Scotland_(DSCF8956).jpg', 'Staircase_to_the_basement_in_the_old_abandoned_building.jpg', 'Staircase_inside_abandoned_Fort_Ord_barracks.jpg', 'Sjögunnarsbo_sanatorium_3.jpg', 'Sjögunnarsbo_sanatorium_6.jpg', 'NYC_abandoned_staircase_vc.jpg'],
  bosco: ['Foggy_autumn_forest_(40577076433).jpg', 'Moody,_foggy_black_forest_-_Flickr_-_Tannenschleicher.jpg', 'Foggy_forest.jpg', 'Lights_in_The_dark.jpg', 'Dark_Green_(138267807).jpeg', 'Leafs_in_the_winter_fog_-_Flickr_-_Gael_Varoquaux.jpg'],
  tunnel: ['Dark_Tunnel.png', 'Dark_Empty_Tunnel.jpg', 'Dark_Underground_(16639121227).jpg', 'Tunnel_(153741349).jpeg'],
  bambola: ['Creepy_Doll,_Barnaul,_Russia_(21454199012).jpg', 'Creepy_doll_(12862039163).jpg', 'Creepy_doll_(22612774545).jpg', 'Creepy_kid_with_a_piano_-_sepia.jpg'],
  candela: ['A_Candle_in_the_Dark.jpeg', 'Flames_in_the_dark.jpg', 'Burning_In_Wind_(19536039).jpeg', 'Like_a_candle_flame_(233107630).jpg'],
  giostra: ['AMUSEMENT_PARK_AT_PRIPYAT_NEAR_THE_CHERNOBYL_PLANT_NOW_ABANDONED_UKRAINE_SEP_2013_(10070220843).jpg', 'Pripyat_Amusement_park_abandoned_carts_2018.jpg', 'Lake_Shawnee_Amusement_Park_(10512182783).jpg'],
  ospedale: ['Pripyat_abandoned_hospital_interior_medical_lamp_fixture_2018.jpg', 'Pripyat_abandoned_hospital_interior_liquid_filled_flasks_and_other_utensils_2018.jpg', 'PCH2014ward4.jpg', 'Gálfi_Béla_Kórház,_budakalászi_részleg,_16.jpg', 'Dentist\'s_Chair_-_Flickr_-_Thomas_James_Caldwell.jpg'],
  chiesa: ['Interior_urbex.jpg', 'Chapel_at_Pembury_Hospital.jpg'],
  quaderno: ['Pripyat_abandoned_hospital_interior_left_behind_notebook_with_writings_2018.jpg']
}
/* il menu: foto NASA famose, una per sezione */
export const SPAZIO = { CASA: 'ISS-40_Night_View_of_Italy_(1).jpg', SFIDE: 'STS120LaunchHiRes-edit1.jpg', PROVOCA: 'Jupiter_and_its_shrunken_Great_Red_Spot.jpg', MEDIA: 'M104_ngc4594_sombrero_galaxy_hi-res.jpg', GRUPPO: 'STS-134_International_Space_Station_after_undocking.jpg', GEMME: 'Crab_Nebula.jpg', CERVELLO: 'Pillars_of_creation_2014_HST_WFC3-UVIS_full-res_denoised.jpg', SERATE: 'ISS-45_Italy_night_view_(2).jpg', CONTROLLO: 'Bruce_McCandless_II_during_EVA_in_1984.jpg', FONDATORE: 'NASA-Apollo8-Dec24-Earthrise.jpg' }
const LIBERE = new Set(Object.values(SPAZIO))
/* dalle parole della scena si capisce che posto far vedere */
const PAROLE = [['bambola', /\bbambol|giocattol|pupazz|carillon|manichin/], ['quaderno', /quadern|diario|pagina|lettera scritta|registro/], ['giostra', /giostr|luna ?park|altalen|autoscontr|ruota panoramica/], ['ospedale', /ospedal|corsia|lettin|barell|infermier|clinica|medic|dentist|siring|bilancia/], ['chiesa', /chies|cappell[ae]\b|altare|confession|organo|statua/], ['candela', /candel|accendin|fiamm|lumin|luce va via|al buio|lanterna|ombre/], ['scale', /\bscal[ae]\b|gradin|piano di s|soffitt|cantin|ascensor|rampe/], ['tunnel', /tunnel|galleri|binar|treno|vagon|sotterrane|cunicol|stazione|pozzo|acqua sale/], ['bosco', /bosc|\balber|sentier|giardin|foglie|nebbia|radic|gatto/], ['casa', /cancell|portone|castell|facciata|villa\b|giardino davanti/], ['corridoio', /corridoi|porta\b|stanza|specchio|parete|muro|finestr/]]
export const temaDi = (t, luogo = '') => { const s = pulisci(t); for (const [k, r] of PAROLE) if (r.test(s)) return k; const l = pulisci(luogo); return /bosco/.test(l) ? 'bosco' : /treno/.test(l) ? 'tunnel' : /luna/.test(l) ? 'giostra' : /contagio|ospedal/.test(l) ? 'ospedale' : scegli(['corridoio', 'scale', 'corridoio', 'candela']) }
const indirizzo = f => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=960'
export function FotoScena(bot) {
  let pausa = 0, falliti = 0; const inCorso = new Map(), viste = new Map(), dove = () => { if (!bot.cartella) return ''; const c = join(bot.cartella, 'dati', 'foto'); mkdirSync(c, { recursive: true }); return c }, file = f => { const c = dove(); return c && join(c, createHash('sha1').update(f).digest('hex').slice(0, 16) + '.jpg') }
  const c = { tutte: [...Object.values(SPAZIO), ...Object.values(FOTO).flat()] }; c.ho = f => { const p = file(f); return !!p && existsSync(p) }
  c.sblocca = () => { pausa = 0; falliti = 0 }; bot.archivioFoto = c
  c.prendi = f => { if (inCorso.has(f)) return inCorso.get(f); const p = (async () => {
    if (!file(f) || Date.now() < pausa) return false
    try {
      const r = await fetch(indirizzo(f), { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'OssessionBot/3 (https://github.com/ilcescodicosenz/ossessionbot)' } }); if (r.status === 429 || r.status >= 500) throw Error('servizio occupato (' + r.status + ')'); if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw Error('non è un’immagine (' + r.status + ')')
      const b = Buffer.from(await r.arrayBuffer()); if (b.length < 2000 || b.length > 2e7) throw Error('immagine strana'); const pronta = await bot.carta[LIBERE.has(f) ? 'preparaLibera' : 'preparaFoto'](b); writeFileSync(file(f), pronta); falliti = 0; return true
    } catch (e) { if (++falliti >= 3) { falliti = 0; pausa = Date.now() + 36e5 } bot.log('foto', 'Foto horror: ' + e.message); return false }
  })().finally(() => inCorso.delete(f)); inCorso.set(f, p); return p }
  c.leggi = k => { try { return SPAZIO[k] && c.ho(SPAZIO[k]) ? readFileSync(file(SPAZIO[k])) : null } catch { return null } }
  /* una alla volta ogni minuto finché ci sono tutte: nessuno se ne accorge */
  bot.ogniMinuto(async () => { if (!bot.lib.reale) return; const f = c.tutte.find(x => !c.ho(x)); if (f) await c.prendi(f) })
  /* presenza: da 0 a 1, quanto si è avvicinato quello che non dovrebbe esserci */
  bot.fotoHorror = async (testo, { luogo = '', tema, chat = '', presenza = 0, titolo = '', sotto = '', angolo = '', propria = null } = {}) => {
    if (!bot.carta?.horror) return null; const k = tema || temaDi(testo, luogo), v = viste.get(chat) || [], pronte = (FOTO[k] || []).filter(c.ho); let f = scegli(pronte.filter(x => !v.includes(x))) || scegli(pronte)
    if (!f && FOTO[k]) { const x = scegli(FOTO[k]); if (await Promise.race([c.prendi(x), new Promise(r => setTimeout(() => r(false), bot.attesaFotoHorror ?? 9000).unref?.())])) f = x }
    /* prima una foto inventata dall'IA per questa volta sola; se non ce n'è una pronta, quelle vere */
    let b = null; const nuova = propria || bot.fotoIA?.prendi(k); if (nuova) try { b = await bot.carta.preparaFoto(nuova) } catch { /* si usa l'altra */ }
    if (!b && f) { viste.set(chat, [...v, f].slice(-14)); if (viste.size > 300) viste.delete(viste.keys().next().value); try { b = readFileSync(file(f)) } catch { /* sparita: si disegna */ } }
    try { return await bot.carta.horror(b, { tema: k, seme: testo + chat + Date.now(), presenza, titolo, sotto, angolo }) } catch (e) { bot.log('errore', 'foto horror: ' + e.message); return b ? bot.carta.horror(null, { tema: k, seme: testo, presenza, titolo, sotto, angolo }).catch(() => null) : null }
  }
  return c
}
