import { stop } from '../core.js'
import { CATEGORIE } from './info.js'

const estraiViewOnce = msg => {
  if (!msg) return null
  const inner =
    msg.viewOnceMessageV2Extension?.message ||
    msg.viewOnceMessageV2?.message ||
    msg.viewOnceMessage?.message ||
    msg

  if (inner?.imageMessage?.viewOnce || msg.viewOnceMessageV2 || msg.viewOnceMessage) {
    if (inner.imageMessage) return { tipo: 'image', media: inner.imageMessage }
    if (inner.videoMessage) return { tipo: 'video', media: inner.videoMessage }
    if (inner.audioMessage) return { tipo: 'audio', media: inner.audioMessage }
  }
  return null
}

const scaricaStream = async (downloadContentFromMessage, media, tipo) => {
  const stream = await downloadContentFromMessage(media, tipo)
  const pezzi = []
  for await (const chunk of stream) pezzi.push(chunk)
  return Buffer.concat(pezzi)
}

export default bot => {
  CATEGORIE.utilita ??= ['🛠️', 'Utilità', 'Strumenti e comandi rapidi']

  bot.cmd(['rivela', 'rv', 'readviewonce'], {
    cat: 'utilita',
    pausa: 5,
    desc: 'Rivela una foto, video o audio visualizzabile una sola volta (rispondi al messaggio)',
    uso: '(rispondi al messaggio)'
  }, async m => {
    const rawQuoted =
      m.citato?.msg ||
      m.citato?.message ||
      m.citato ||
      m.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
      m.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage

    if (!rawQuoted) {
      stop(`👁️ Rispondi a una foto o video visualizzabile una sola volta con *${bot.cfg.prefisso}rivela*`)
    }

    const trovato = estraiViewOnce(rawQuoted)
    if (!trovato) {
      stop('⚠️ Il messaggio a cui hai risposto non è un media visualizzabile una sola volta.')
    }

    let buffer = null
    if (typeof m.citato?.scarica === 'function') {
      buffer = await m.citato.scarica()
    } else if (typeof bot.scarica === 'function') {
      buffer = await bot.scarica(rawQuoted)
    } else {
      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys')
      buffer = await scaricaStream(downloadContentFromMessage, trovato.media, trovato.tipo)
    }

    if (!buffer?.length) stop('⚠️ Non sono riuscito a scaricare questo media (potrebbe essere scaduto o non più disponibile).')

    const caption = trovato.media.caption || '◈ 𝗥𝗜𝗩𝗘𝗟𝗔𝗧𝗢 ◈'

    if (trovato.tipo === 'image') {
      await m.scrivi({ image: buffer, caption })
    } else if (trovato.tipo === 'video') {
      await m.scrivi({ video: buffer, caption })
    } else {
      await m.scrivi({ audio: buffer, mimetype: trovato.media.mimetype || 'audio/mp4', ptt: false })
    }
  })
}
