// Autoadmin: nei gruppi dove il proprietario lo accende, il bot lo rimette admin da solo appena può.
import { stop } from '../core.js'
import { pulisci } from '../util.js'
export default bot => {
  const P = () => bot.cfg.prefisso, fermo = new Map(), nome = c => bot.gruppi.get(c)?.subject || 'questo gruppo', capo = c => bot.membri(c).find(i => bot.isOwner(i) && !bot.isIo(i))
  /** prova una volta: 'fatto', 'gia', 'assente', 'ionoadmin', 'no' */
  const metti = async (c, subito) => {
    const i = capo(c); if (!i) return 'assente'; if (bot.parte(c, i)?.admin) return 'gia'; if (!bot.ioAdmin(c)) return 'ionoadmin'; if (!subito && fermo.get(c) > Date.now()) return 'no'
    try { await bot.azione(c, i, 'promote'); const p = bot.parte(c, i); if (p) p.admin ||= 'admin'; return 'fatto' } catch (e) { fermo.set(c, Date.now() + 18e5); bot.log('autoadmin', `${nome(c)}: ${e.message}`); return 'no' }
  }
  const accesi = () => [...bot.gruppi.keys()].filter(c => bot.db.leggi('chat', c)?.autoAdmin && !bot.bacheca(c))
  bot.giroAutoadmin = async () => { for (const c of accesi()) if (await metti(c) === 'fatto') await bot.avvisaOwner?.(`👑 Sei di nuovo admin in *${nome(c)}*.`)?.catch?.(() => { }) }
  bot.ogniMinuto(() => bot.giroAutoadmin())
  bot.su('entrato', async (c, i) => { if (bot.isOwner(i) && bot.db.leggi('chat', c)?.autoAdmin) await metti(c, true) })
  const DETTO = { fatto: '👑 E ti ho appena fatto admin.', gia: '👑 Adesso lo sei già.', assente: 'Adesso non sei nel gruppo: appena entri ti faccio admin.', ionoadmin: '⚠️ Prima devo essere admin io: appena mi ci mettono, faccio admin anche te.', no: '⚠️ WhatsApp adesso non me lo permette. Riprovo io tra mezz’ora.' }
  bot.cmd(['autoadmin', 'adminauto', 'mettimiadmin'], { cat: 'proprietario', owner: 1, gruppo: 1, desc: 'Il bot ti fa admin da solo in questo gruppo, appena entri o appena può', uso: 'on' }, async m => {
    const a = pulisci(m.arg[0] || 'on'); if (!['on', 'off'].includes(a)) stop(`*${P()}autoadmin on* oppure *off*`); if (!m.lontano && bot.ioAdmin(m.chat)) await bot.cancella(m)
    if (a === 'off') { delete m.c.autoAdmin; bot.db.tocca('chat', m.chat); return m.rispondi(`👑 Autoadmin *spento* in *${nome(m.chat)}*.`) } m.c.autoAdmin = true; bot.db.tocca('chat', m.chat); const r = await metti(m.chat, true), l = accesi()
    return m.rispondi(`👑 Autoadmin *acceso* in *${nome(m.chat)}*.\n${DETTO[r]}${l.length > 1 ? `\n\n*Acceso in*\n${l.slice(0, 20).map(c => `▸ ${nome(c)}`).join('\n')}` : ''}\n\nPer un altro gruppo scrivi qui *${P()}autoadmin* e scegli quale.`)
  })
}
