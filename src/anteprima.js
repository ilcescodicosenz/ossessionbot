// Quando il bot manda il link di un gruppo, sotto si vede il riquadro con la foto e il nome, come quando lo manda una persona.
const LINK = /(?:https?:\/\/)?chat\.whatsapp\.com\/(?:invite\/)?([\w-]{10,40})[^\s]*/i, ORE = 6 * 36e5
const entro = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error('tempo scaduto')), ms) })]).finally(() => clearTimeout(t)) }
export class Anteprima {
  constructor(bot) { this.bot = bot; this.fatte = new Map() }
  async _crea(codice) {
    const { bot } = this; let g = null; try { g = await entro(bot.sock.groupGetInviteInfo(codice), 5000) } catch { /* si prova con quello che il bot sa già */ }
    if (!g?.id) { const noti = bot.db.leggi('sistema', 'inviti') || {}, id = Object.keys(noti).find(k => noti[k]?.c === codice); g = id && bot.gruppi.get(id) || null } if (!g) return null
    let foto = null; try { const f = await entro(bot.foto(g.id), 6000); if (f) { const sharp = (await import('sharp')).default; foto = await sharp(f).resize(192, 192, { fit: 'cover' }).jpeg({ quality: 78 }).toBuffer() } } catch (e) { bot.log('anteprima', 'foto del gruppo: ' + e.message) }
    return { nome: g.subject || 'Gruppo WhatsApp', foto }
  }
  /** il riquadro per il primo link di gruppo nel testo; se non riesce, il messaggio parte lo stesso senza */
  async per(testo) {
    const m = LINK.exec(testo || ''); if (!m) return null; let x = this.fatte.get(m[1])
    if (!x || Date.now() - x.t > (x.v?.foto ? ORE : 3e5)) { const v = await this._crea(m[1]).catch(() => null); x = { t: Date.now(), v }; this.fatte.set(m[1], x); if (this.fatte.size > 50) this.fatte.delete(this.fatte.keys().next().value) }
    const url = m[0].replace(/[.,;:!?)*_~]+$/, ''); return x.v ? { 'canonical-url': url, 'matched-text': url, title: x.v.nome, description: 'Invito al gruppo WhatsApp', ...(x.v.foto ? { jpegThumbnail: x.v.foto } : {}) } : null
  }
}
