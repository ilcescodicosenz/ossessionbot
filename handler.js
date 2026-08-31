import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { smsg } from './lib/simple.js'
import { format } from 'util'
import path, { join } from 'path'
import { fileURLToPath } from 'url'
import { unwatchFile, watchFile } from 'fs'
import fs from 'fs'
import chalk from 'chalk'

const { proto } = (await import('@whiskeysockets/baileys')).default
const isNumber = x => typeof x === 'number' && !isNaN(x)
const delay = ms => isNumber(ms) && new Promise(resolve => setTimeout(resolve, ms))

// Inizializzazione sicura delle strutture globali
global.ignoredUsersGlobal = global.ignoredUsersGlobal || new Set()
global.ignoredUsersGroup = global.ignoredUsersGroup || {}
global.groupSpam = global.groupSpam || {}

/**
 * Handle messages upsert
 * @param {import('@whiskeysockets/baileys').BaileysEventMap<unknown>['messages.upsert']} chatUpdate 
 */
export async function handler(chatUpdate) {
    if (!chatUpdate || !chatUpdate.messages || !chatUpdate.messages.length) return
    
    // Assegnazione sicura del contesto
    const conn = this
    conn.msgqueque = conn.msgqueque || []
    
    conn.pushMessage(chatUpdate.messages).catch(console.error)
    let m = chatUpdate.messages[chatUpdate.messages.length - 1]
    if (!m) return
    
    // Inizializzazione controllata del DB
    if (global.db.data == null) await global.loadDatabase()
    if (!global.db.data.stats) global.db.data.stats = {}
    const stats = global.db.data.stats

    // Verifica dinamica Owner
    const isOwner = (() => {
        try {
            const botJid = conn.decodeJid(conn.user?.id || conn.user?.jid || '')
            const owners = (global.owner || []).map(([number]) => number).filter(Boolean)
            const isROwner = [botJid, ...owners]
                .map(v => String(v).replace(/[^0-9]/g, '') + '@s.whatsapp.net')
                .includes(m.sender)
            return isROwner || m.fromMe
        } catch { 
            return false 
        }
    })()

    // Controllo prefissi robusto
    const hasValidPrefix = (text, prefixes) => {
        if (!text || typeof text !== 'string') return false
        if (prefixes instanceof RegExp) return prefixes.test(text)
        
        const prefixList = Array.isArray(prefixes) ? prefixes : [prefixes]
        return prefixList.some(p => {
            if (p instanceof RegExp) return p.test(text)
            if (typeof p === 'string') return text.startsWith(p)
            return false
        })
    }

    // Gestione Anti-Spam nei Gruppi con pulizia automatica
    if (m.isGroup && !isOwner && typeof m.text === 'string' && hasValidPrefix(m.text, conn.prefix || global.prefix)) {
        const now = Date.now()
        if (!global.groupSpam[m.chat]) {
            global.groupSpam[m.chat] = { count: 0, firstCommandTimestamp: now, isSuspended: false }
        }

        const groupData = global.groupSpam[m.chat]
        if (groupData.isSuspended) return

        if (now - groupData.firstCommandTimestamp > 60000) {
            groupData.count = 1
            groupData.firstCommandTimestamp = now
        } else {
            groupData.count++
        }
        
        if (groupData.count > 2) {
            groupData.isSuspended = true
            await conn.sendMessage(m.chat, {
                text: '『 ⚠ 』 Anti-spam comandi\n\nRilevati troppi comandi in un minuto, attendi 10 secondi prima di riprovare.',
                mentions: [m.sender]
            }).catch(() => {})
            
            setTimeout(() => {
                if (global.groupSpam[m.chat]) {
                    global.groupSpam[m.chat].isSuspended = false
                    global.groupSpam[m.chat].count = 0
                    global.groupSpam[m.chat].firstCommandTimestamp = Date.now()
                }
            }, 10000)
            return
        }
    }

    try {
        m = smsg(conn, m) || m
        if (!m) return
        m.exp = 0
        m.limit = false
        
        // Setup Schema Utente / Chat / Settings
        try {
            let user = global.db.data.users[m.sender]
            if (typeof user !== 'object' || user === null) {
                global.db.data.users[m.sender] = {}
                user = global.db.data.users[m.sender]
            }
            
            user.messaggi = isNumber(user.messaggi) ? user.messaggi : 0
            user.blasphemy = isNumber(user.blasphemy) ? user.blasphemy : 0
            user.exp = isNumber(user.exp) ? user.exp : 0
            user.money = isNumber(user.money) ? user.money : 0 
            user.warn = isNumber(user.warn) ? user.warn : 0
            user.joincount = isNumber(user.joincount) ? user.joincount : 2   
            user.limit = isNumber(user.limit) ? user.limit : 20
            user.premium = typeof user.premium === 'boolean' ? user.premium : false
            user.premiumDate = isNumber(user.premiumDate) ? user.premiumDate : -1
            user.name = user.name || m.name || ''
            user.muto = typeof user.muto === 'boolean' ? user.muto : false

            let chat = global.db.data.chats[m.chat]
            if (typeof chat !== 'object' || chat === null) {
                global.db.data.chats[m.chat] = {}
                chat = global.db.data.chats[m.chat]
            }
            
            chat.isBanned = typeof chat.isBanned === 'boolean' ? chat.isBanned : false
            chat.detect = typeof chat.detect === 'boolean' ? chat.detect : true
            chat.delete = typeof chat.delete === 'boolean' ? chat.delete : false
            chat.antiLink = typeof chat.antiLink === 'boolean' ? chat.antiLink : true
            chat.antiTraba = typeof chat.antiTraba === 'boolean' ? chat.antiTraba : true
            chat.expired = isNumber(chat.expired) ? chat.expired : 0
            chat.messaggi = isNumber(chat.messaggi) ? chat.messaggi : 0
            chat.name = chat.name || conn.getName(m.chat) || ''
            chat.antispamcomandi = typeof chat.antispamcomandi === 'boolean' ? chat.antispamcomandi : true

            let settings = global.db.data.settings[conn.user.jid]
            if (typeof settings !== 'object' || settings === null) {
                global.db.data.settings[conn.user.jid] = {}
                settings = global.db.data.settings[conn.user.jid]
            }
            
            settings.self = typeof settings.self === 'boolean' ? settings.self : false
            settings.autoread = typeof settings.autoread === 'boolean' ? settings.autoread : false
            settings.restrict = typeof settings.restrict === 'boolean' ? settings.restrict : true

        } catch (e) {
            console.error('Errore inizializzazione schema DB:', e)
        }

        if (opts['nyimak']) return
        if (!m.fromMe && opts['self']) return
        if (opts['pconly'] && m.chat.endsWith('g.us')) return
        if (opts['gconly'] && !m.chat.endsWith('g.us')) return

        if (typeof m.text !== 'string') m.text = ''

        const botJid = conn.decodeJid(conn.user?.id || conn.user?.jid || '')
        const isROwner = [botJid, ...(global.owner || []).map(([number]) => number)]
            .map(v => String(v).replace(/[^0-9]/g, '') + '@s.whatsapp.net')
            .includes(m.sender)
        const isMods = isROwner || isOwner || (global.mods || []).map(v => String(v).replace(/[^0-9]/g, '') + '@s.whatsapp.net').includes(m.sender)
        const isPrems = isROwner || isOwner || isMods || global.db.data.users[m.sender]?.premiumDate > 0

        if (opts['queque'] && m.text && !(isMods || isPrems)) {
            let queque = conn.msgqueque, time = 1000 * 5
            const previousID = queque[queque.length - 1]
            queque.push(m.id || m.key.id)
            setInterval(async function () {
                if (queque.indexOf(previousID) === -1) clearInterval(this)
                await delay(time)
            }, time)
        }

        if (m.isBaileys) return
        m.exp += Math.ceil(Math.random() * 10)

        let usedPrefix
        let _user = global.db.data?.users?.[m.sender]

        // Gestione efficiente metadata gruppi
        const groupMetadata = (m.isGroup ? ((conn.chats[m.chat] || {}).metadata || await conn.groupMetadata(m.chat).catch(() => null)) : {}) || {}
        const participants = (m.isGroup ? groupMetadata.participants : []) || []
        const user = (m.isGroup ? participants.find(u => conn.decodeJid(u.id) === m.sender) : {}) || {}
        const bot = (m.isGroup ? participants.find(u => conn.decodeJid(u.id) === botJid) : {}) || {}
        const isRAdmin = user?.admin === 'superadmin' || false
        const isAdmin = isRAdmin || user?.admin === 'admin' || false
        const isBotAdmin = bot?.admin || false

        const ___dirname = path.join(path.dirname(fileURLToPath(import.meta.url)), './plugins')
        
        for (let name in global.plugins) {
            let plugin = global.plugins[name]
            if (!plugin || plugin.disabled) continue
            const __filename = join(___dirname, name)
            
            if (typeof plugin.all === 'function') {
                try {
                    await plugin.all.call(conn, m, { chatUpdate, __dirname: ___dirname, __filename })
                } catch (e) {
                    console.error(`Errore nel metodo all() di ${name}:`, e)
                }
            }

            if (!opts['restrict'] && plugin.tags?.includes('admin')) continue

            const str2Regex = str => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
            let _prefix = plugin.customPrefix ? plugin.customPrefix : conn.prefix ? conn.prefix : global.prefix
            let match = (_prefix instanceof RegExp ? 
                [[_prefix.exec(m.text), _prefix]] :
                Array.isArray(_prefix) ? 
                    _prefix.map(p => {
                        let re = p instanceof RegExp ? p : new RegExp(str2Regex(p))
                        return [re.exec(m.text), re]
                    }) :
                    typeof _prefix === 'string' ? 
                        [[new RegExp(str2Regex(_prefix)).exec(m.text), new RegExp(str2Regex(_prefix))]] :
                        [[[], new RegExp()]]
            ).find(p => p[1])

            if (typeof plugin.before === 'function') {
                if (await plugin.before.call(conn, m, {
                    match, conn, participants, groupMetadata, user, bot,
                    isROwner, isOwner, isRAdmin, isAdmin, isBotAdmin, isPrems,
                    chatUpdate, __dirname: ___dirname, __filename
                })) continue
            }

            if (typeof plugin !== 'function') continue

            if ((usedPrefix = (match[0] || '')[0])) {
                let noPrefix = m.text.replace(usedPrefix, '')
                let [command, ...args] = noPrefix.trim().split` `.filter(v => v)
                args = args || []
                let _args = noPrefix.trim().split` `.slice(1)
                let text = _args.join` `
                command = (command || '').toLowerCase()
                let fail = plugin.fail || global.dfail
                
                let isAccept = plugin.command instanceof RegExp ? 
                    plugin.command.test(command) :
                    Array.isArray(plugin.command) ? 
                        plugin.command.some(cmd => cmd instanceof RegExp ? cmd.test(command) : cmd === command) :
                        typeof plugin.command === 'string' ? 
                            plugin.command === command :
                            false

                if (!isAccept) continue
                
                m.plugin = name
                if (m.chat in global.db.data.chats || m.sender in global.db.data.users) {
                    let chat = global.db.data.chats[m.chat]
                    let user = global.db.data.users[m.sender]
                    if (name !== 'owner-unbanchat.js' && chat?.isBanned) return
                    if (name !== 'owner-unbanuser.js' && user?.banned) return
                }

                let hl = _prefix 
                let adminMode = global.db.data.chats[m.chat]?.soloadmin
                let mystica = `${plugin.botAdmin || plugin.admin || plugin.group || plugin || noPrefix || hl || m.text.slice(0, 1) === hl || plugin.command}`
                if (adminMode && !isOwner && !isROwner && m.isGroup && !isAdmin && mystica) return

                if (plugin.rowner && plugin.owner && !(isROwner || isOwner)) {
                    fail('owner', m, conn)
                    continue
                }
                if (plugin.rowner && !isROwner) {
                    fail('rowner', m, conn)
                    continue
                }
                if (plugin.owner && !isOwner) {
                    fail('owner', m, conn)
                    continue
                }
                if (plugin.mods && !isMods) {
                    fail('mods', m, conn)
                    continue
                }
                if (plugin.premium && !isPrems) {
                    fail('premium', m, conn)
                    continue
                }
                if (plugin.group && !m.isGroup) {
                    fail('group', m, conn)
                    continue
                } else if (plugin.botAdmin && !isBotAdmin) {
                    fail('botAdmin', m, conn)
                    continue
                } else if (plugin.admin && !isAdmin) {
                    fail('admin', m, conn)
                    continue
                }
                if (plugin.private && m.isGroup) {
                    fail('private', m, conn)
                    continue
                }
                if (plugin.register === true && _user?.registered === false) {
                    fail('unreg', m, conn)
                    continue
                }

                m.isCommand = true
                let xp = 'exp' in plugin ? parseInt(plugin.exp) : 17
                if (xp > 2000) m.reply('Limit exp raggiunto')
                else if (plugin.money && global.db.data.users[m.sender]?.money < plugin.money * 1) {
                    fail('senzasoldi', m, conn)
                    continue
                }
                m.exp += xp

                if (!isPrems && plugin.limit && global.db.data.users[m.sender]?.limit < plugin.limit * 1) {
                    conn.reply(m.chat, `Diamanti terminati`, m)
                    continue
                }
                if (plugin.level > _user?.level) {
                    conn.reply(m.chat, `Livello troppo basso per usare questo comando`, m)
                    continue
                }

                let extra = {
                    match, usedPrefix, noPrefix, _args, args, command, text, conn,
                    participants, groupMetadata, user, bot, isROwner, isOwner,
                    isRAdmin, isAdmin, isBotAdmin, isPrems, chatUpdate,
                    __dirname: ___dirname, __filename
                }

                try {
                    await plugin.call(conn, m, extra)
                    if (!isPrems) {
                        m.limit = m.limit || plugin.limit || false
                        m.money = m.money || plugin.money || false 
                    }
                } catch (e) {
                    m.error = e
                    console.error(`Errore durante l'esecuzione di ${name}:`, e)
                    if (e) {
                        let text = format(e)
                        for (let key of Object.values(global.APIKeys || {})) {
                            text = text.replace(new RegExp(key, 'g'), '#HIDDEN#')
                        }
                        m.reply(text)
                    }
                } finally {
                    if (typeof plugin.after === 'function') {
                        try {
                            await plugin.after.call(conn, m, extra)
                        } catch (e) {
                            console.error(`Errore nel metodo after() di ${name}:`, e)
                        }
                    }
                    if (m.limit) m.reply(+m.limit + ' diamante usato')
                }
                break
            }
        }
    } catch (e) {
        console.error('Critical Handler Error:', e)
    } finally {
        if (opts['queque'] && m.text) {
            const quequeIndex = conn.msgqueque.indexOf(m.id || m.key.id)
            if (quequeIndex !== -1) conn.msgqueque.splice(quequeIndex, 1)
        }

        if (m?.sender) {
            let user = global.db.data?.users?.[m.sender]
            let chat = global.db.data?.chats?.[m.chat]
            
            if (user?.muto) {
                await conn.sendMessage(m.chat, {
                    delete: {
                        remoteJid: m.chat,
                        fromMe: false,
                        id: m.key.id,
                        participant: m.key.participant
                    }
                }).catch(() => {})
            }
            
            if (user) {
                user.exp = (user.exp || 0) + (m.exp || 0)
                if (m.limit) user.limit = (user.limit || 0) - (m.limit * 1)
                if (m.money) user.money = (user.money || 0) - (m.money * 1)
                user.messaggi = (user.messaggi || 0) + 1
            }
            if (chat) chat.messaggi = (chat.messaggi || 0) + 1
        }

        if (m?.plugin) {
            let now = Date.now()
            if (!stats[m.plugin]) {
                stats[m.plugin] = { total: 0, success: 0, last: 0, lastSuccess: 0 }
            }
            const stat = stats[m.plugin]
            stat.total += 1
            stat.last = now
            if (!m.error) {
                stat.success += 1
                stat.lastSuccess = now
            }
        }

        try {
            if (!opts['noprint']) await (await import(`./lib/print.js`)).default(m, conn)
        } catch (e) {
            console.error('Print Error:', e)
        }
        if (opts['autoread']) await conn.readMessages([m.key]).catch(() => {})
    }
}

export async function participantsUpdate({ id, participants, action }) {
    if (opts['self'] || this.isInit) return
    if (global.db.data == null) await global.loadDatabase()
}

export async function groupsUpdate(groupsUpdate) {
    if (opts['self']) return
    for (const groupUpdate of groupsUpdate) {
        const id = groupUpdate.id
        if (!id) continue
        let chats = global.db.data?.chats?.[id], text = ''
        if (groupUpdate.icon) text = (chats?.sIcon || this.sIcon || '```Immagine modificata```').replace('@icon', groupUpdate.icon)
        if (groupUpdate.revoke) text = (chats?.sRevoke || this.sRevoke || '```Link reimpostato, nuovo link:```\n@revoke').replace('@revoke', groupUpdate.revoke)
        if (!text) continue
        await this.sendMessage(id, { text, mentions: this.parseMention(text) }).catch(() => {})
    }
}

export async function callUpdate(callUpdate) {
    let isAnticall = global.db.data?.settings?.[this.user.jid]?.antiCall
    if (!isAnticall) return
    for (let nk of callUpdate) {
        if (nk.isGroup === false && nk.status === "offer") {
            let callmsg = await this.reply(nk.from, `Ciao @${nk.from.split('@')[0]}, l'anti-chiamata è attivo.`, false, { mentions: [nk.from] }).catch(() => {})
            let vcard = `BEGIN:VCARD\nVERSION:2.0\nN:;⟆ 𝑶𝑺𝑺𝑬𝑺𝑺𝑰𝑶𝑵𝑩𝑶𝑻 ⟇ ✦;;;\nFN:⟆ 𝑶𝑺𝑺𝑬𝑺𝑺𝑰𝑶𝑵𝑩𝑶𝑻 ⟇ ✦\nORG:⟆ 𝑶𝑺𝑺𝑬𝑺𝑺𝑰𝑶𝑵𝑩𝑶𝑻 ⟇ ✦\nTITLE:\nitem1.TEL;waid=393508364499:+39 3508364499\nitem1.X-ABLabel:⟆ 𝑶𝑺𝑺𝑬𝑺𝑺𝑰𝑶𝑵𝑩𝑶𝑻 ⟇ ✦\nX-WA-BIZ-DESCRIPTION:ofc\nX-WA-BIZ-NAME:⟆ 𝑶𝑺𝑺𝑬𝑺𝑺𝑰𝑶𝑵𝑩𝑶𝑻 ⟇ ✦\nEND:VCARD`
            await this.sendMessage(nk.from, { contacts: { displayName: 'Unlimited', contacts: [{ vcard }] }}, { quoted: callmsg }).catch(() => {})
            await this.updateBlockStatus(nk.from, 'block').catch(() => {})
        }
    }
}

export async function deleteUpdate(message) {
    try {
        const { fromMe, id } = message
        if (fromMe) return
        let msg = this.serializeM(this.loadMessage(id))
        if (!msg) return
    } catch (e) {
        console.error('DeleteUpdate Error:', e)
    }
}

global.dfail = (type, m, conn) => {
    let msg = {
        rowner: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐞̀ 𝐬𝐨𝐥𝐨 𝐩𝐞𝐫 𝐨𝐰𝐧𝐞𝐫 🕵🏻‍♂️',
        owner: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐞̀ 𝐬𝐨𝐥𝐨 𝐩𝐞𝐫 𝐨𝐰𝐧𝐞𝐫 🕵🏻‍♂️',
        mods: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐥𝐨 𝐩𝐨𝐬𝐬𝐨𝐧𝐨 𝐮𝐭𝐢𝐥𝐢𝐳𝐳𝐚𝐫𝐞 𝐬𝐨𝐥𝐨 𝐚𝐝𝐦𝐢𝐧 𝐞 𝐨𝐰𝐧𝐞𝐫 ⚙️',
        premium: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐞̀ 𝐩𝐞𝐫 𝐦𝐞𝐦𝐛𝐫𝐢 𝐩𝐫𝐞𝐦𝐢𝐮𝐦 ✅',
        group: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐩𝐮𝐨𝐢 𝐮𝐭𝐢𝐥𝐢𝐳𝐳𝐚𝐫𝐥𝐨 𝐢𝐧 𝐮𝐧 𝐠𝐫𝐮𝐩𝐩𝐨 👥',
        private: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐩𝐮𝐨𝐢 𝐮𝐭𝐢𝐥𝐢𝐳𝐳𝐚𝐫𝐥𝐨 𝐢𝐧 𝐜𝐡𝐚𝐭 𝐩𝐫𝐢𝐯𝐚𝐭𝐚 👤',
        admin: '𝐐𝐮𝐞𝐬𝐭𝐨 𝐜𝐨𝐦𝐚𝐧𝐝𝐨 𝐞̀ 𝐩𝐞𝐫 𝐬𝐨𝐥𝐢 𝐚𝐝𝐦𝐢𝐧 👑',
        botAdmin: '𝐃𝐞𝐯𝐢 𝐝𝐚𝐫𝐞 𝐚𝐝𝐦𝐢𝐧 𝐚𝐥 𝐛𝐨𝐭 👑',
        restrict: '🔐 𝐑𝐞𝐬𝐭𝐫𝐢𝐜𝐭 𝐞 𝐝𝐢𝐬𝐚𝐭𝐭𝐢𝐯𝐚𝐭𝐨 🔐'
    }[type]
    
    if (msg) {
        let imagePath = './accessdenied2.png'
        let hasImage = fs.existsSync(imagePath)
        
        let content = { text: msg }
        if (hasImage) {
            content = {
                text: ' ',
                contextInfo: {
                    externalAdReply: {
                        title: msg,
                        body: '',
                        previewType: "PHOTO",
                        thumbnail: fs.readFileSync(imagePath),
                        mediaType: 1,
                        renderLargerThumbnail: true
                    }
                }
            }
        }
        return conn.sendMessage(m.chat, content, { quoted: m }).catch(() => {})
    }
}

const file = global.__filename(import.meta.url, true)
watchFile(file, async () => {
    unwatchFile(file)
    console.log(chalk.redBright("Update 'handler.js'"))
    if (global.reloadHandler) console.log(await global.reloadHandler())
})
