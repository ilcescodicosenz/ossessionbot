import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
export const BASE = { nome: 'Bot di Cesco', creatore: 'Cesco', instagram: 'ceschino5_', tiktok: 'ceschino5_', proprietari: [], fondatori: [], exFondatori: [], aggiornaDa: 'ilcescodicosenz/ossessionbot/v3', prefisso: '.', fuso: 'Europe/Rome', citta: 'Italia', rifiutaChiamate: true, autoAggiorna: true, tieniSveglio: true, archivia: true, privatoAltri: false, privatoRisposte: true, avvisaPosta: true, iaPrivato: false, porta: 3330, numeroBot: '', telegram: { token: '', chat: 0, segreto: '', nome: '' }, youtube: '', spotify: { clientId: '', clientSecret: '' }, github: '', ia: { groq: '', gemini: '', openrouter: '' } }
/* cambia chi comanda: almeno un fondatore resta sempre; chi viene tolto non rientra dal file fondatore.json */
export function cambiaProprietari(cfg, lista) {
  const p = [...new Set(lista)], resta = cfg.fondatori.filter(x => p.includes(x)), via = cfg.fondatori.filter(x => !p.includes(x)); if (cfg.fondatori.length && !resta.length) throw Error('Deve restare almeno un fondatore')
  cfg.exFondatori = [...new Set([...(cfg.exFondatori || []), ...via])].filter(x => !p.includes(x)); cfg.fondatori = resta; cfg.proprietari = [...resta, ...p.filter(x => !resta.includes(x))]
}
const VECCHIO = /ossession/i
/** il nome di prima non esce più: né dai testi salvati, né dall'IA che lo ripesca. Il comando di Termux (tutto minuscolo) resta */
export const nomeNuovo = (t, nome = BASE.nome) => typeof t === 'string' && /ossession/i.test(t) ? t.replace(/\bbot[ -]ossession\b|\b(?:Ossession|OSSESSION)(?:[ -]?(?:bot|Bot|BOT))?\b|\bossession bot\b/gi, x => x === 'ossession' || /^ossessionbot$/.test(x) ? x : nome) : t
export function apriConfig(file, fond) {
  let c = {}
  if (existsSync(file)) try { c = JSON.parse(readFileSync(file, 'utf8')) } catch { copyFileSync(file, file + '.rotto'); console.log('⚠️ Impostazioni illeggibili: riparto da quelle di base (copia in ' + file + '.rotto)') }
  if (VECCHIO.test(String(c.nome || '').normalize('NFKD'))) delete c.nome // il bot ha cambiato nome: «Ossession Bot», «Bot Ossession», con emoji o scritte strane
  if (c.tiktok === 'pergliamicicesco') delete c.tiktok // era quello sbagliato
  const cfg = { ...structuredClone(BASE), ...c, ia: { ...BASE.ia, ...c.ia }, spotify: { ...BASE.spotify, ...c.spotify }, telegram: { ...BASE.telegram, ...c.telegram } }
  // i numeri del fondatore stanno in un file a parte, che non va mai su GitHub
  if (fond && existsSync(fond)) try { const n = JSON.parse(readFileSync(fond, 'utf8')).numeri.map(x => String(x).replace(/\D/g, '')).filter(x => x.length > 8 && !(Array.isArray(cfg.exFondatori) && cfg.exFondatori.includes(x))); if (n.length) { cfg.fondatori = n; cfg.proprietari = [...new Set([...n, ...cfg.proprietari])] } } catch { console.log('⚠️ fondatore.json non si legge') }
  const salva = () => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file + '.tmp', JSON.stringify(cfg, null, 2), { mode: 0o600 }); renameSync(file + '.tmp', file) }
  if (!existsSync(file)) salva()
  /* un numero tolto sparisce davvero: riscrive fondatore.json senza di lui e poi non lo tiene scritto da nessuna parte */
  const pulisciFile = () => {
    if (!cfg.exFondatori?.length) return []; const via = [...cfg.exFondatori]
    try { if (fond && existsSync(fond)) { if (!cfg.fondatori.length) return []; writeFileSync(fond + '.tmp', JSON.stringify({ numeri: cfg.fondatori }) + '\n'); renameSync(fond + '.tmp', fond) } } catch { return [] }
    cfg.exFondatori = []; salva(); return via
  }
  return { cfg, salva, pulisciFile }
}
