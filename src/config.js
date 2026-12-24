import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
export const BASE = { nome: 'Ossession Bot', creatore: 'Cesco', proprietari: [], fondatori: [], aggiornaDa: 'ilcescodicosenz/ossessionbot/v3', prefisso: '.', fuso: 'Europe/Rome', citta: 'Cosenza', rifiutaChiamate: true, autoAggiorna: true, tieniSveglio: true, privatoAltri: false, iaPrivato: false, porta: 3330, numeroBot: '', telegram: { token: '', chat: 0, segreto: '', nome: '' }, youtube: '', github: '', ia: { groq: '', gemini: '', openrouter: '' } }
export function apriConfig(file, fond) {
  let c = {}
  if (existsSync(file)) try { c = JSON.parse(readFileSync(file, 'utf8')) } catch { copyFileSync(file, file + '.rotto'); console.log('⚠️ Impostazioni illeggibili: riparto da quelle di base (copia in ' + file + '.rotto)') }
  const cfg = { ...structuredClone(BASE), ...c, ia: { ...BASE.ia, ...c.ia }, telegram: { ...BASE.telegram, ...c.telegram } }
  // i numeri del fondatore stanno in un file a parte, che non va mai su GitHub
  if (fond && existsSync(fond)) try { const n = JSON.parse(readFileSync(fond, 'utf8')).numeri.map(x => String(x).replace(/\D/g, '')).filter(x => x.length > 8); if (n.length) { cfg.fondatori = n; cfg.proprietari = [...new Set([...n, ...cfg.proprietari])] } } catch { console.log('⚠️ fondatore.json non si legge') }
  const salva = () => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file + '.tmp', JSON.stringify(cfg, null, 2), { mode: 0o600 }); renameSync(file + '.tmp', file) }
  if (!existsSync(file)) salva()
  return { cfg, salva }
}
