const handler = async (m, { conn }) => {
    const who = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
    const user = global.db.data.users[who];
    if (!user) return m.reply("❌ Non trovo i dati dell'utente.");

    const casse = Array.isArray(user.casse) ? user.casse : [];
    const comandi = Array.isArray(user.comandi) ? user.comandi : [];
    const name = await conn.getName(who);
    const inventory = `══════•⊰✰⊱•══════
👤 Utente: ${name} (@${who.split("@")[0]})
══════•⊰✰⊱•══════
📦 Casse comuni: ${casse[0] || 0}
📦 Casse non comuni: ${casse[1] || 0}
📦 Casse rare: ${casse[2] || 0}
📦 Casse epiche: ${casse[3] || 0}
📦 Casse leggendarie: ${casse[4] || 0}
══════•⊰✰⊱•══════
⚠️ Unwarn: ${comandi[0] || 0}
💷 Gratta e vinci: ${user.grattaevinci || 0}
🗝️ Chiavi: ${user.chiavi || 0}
══════•⊰✰⊱•══════`;

    await conn.sendMessage(m.chat, {
        text: inventory,
        mentions: [who]
    }, { quoted: m });
};

handler.help = ["inventario", "inventory", "zaino"];
handler.tags = ["rpg"];
handler.command = /^(inventario|inventory|zaino|inv)$/i;

export default handler;
