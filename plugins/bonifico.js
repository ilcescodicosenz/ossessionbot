let handler = async (m, { conn, args, mentionedJid }) => {
    const mittente = m.sender;
    const destinatario = mentionedJid?.[0] || m.quoted?.sender;

    if (!destinatario) {
        return m.reply("❌ Devi menzionare qualcuno o rispondere a un messaggio per inviare soldi!\n📌 Esempio: .bonifico @utente 500");
    }
    if (destinatario === mittente) {
        return m.reply("❌ Non puoi trasferire denaro a te stesso.");
    }

    const importoText = args.find(arg => /^\d+$/.test(arg));
    const importo = Number(importoText);
    if (!Number.isSafeInteger(importo) || importo <= 0) {
        return m.reply("❌ Inserisci un importo valido! \n📌 Esempio: .bonifico @utente 500");
    }

    const users = global.db.data.users;
    const sender = users[mittente];
    const receiver = users[destinatario];
    sender.money = Number.isFinite(sender.money) ? sender.money : 0;
    if (receiver) {
        receiver.money = Number.isFinite(receiver.money) ? receiver.money : 0;
    } else {
        users[destinatario] = { money: 0 };
    }

    if (sender.money < importo) {
        return m.reply("💰 Non hai abbastanza soldi per effettuare il bonifico!");
    }

    sender.money -= importo;
    users[destinatario].money += importo;

    const messaggio = `🏦 *Bonifico effettuato con successo!*\n\n💸 *Mittente:* @${mittente.split('@')[0]}\n💰 *Destinatario:* @${destinatario.split('@')[0]}\n💲 *Importo:* ${importo} €\n\n📊 *Nuovo saldo:* ${sender.money} €`;

    await conn.sendMessage(m.chat, { text: messaggio, mentions: [mittente, destinatario] }, { quoted: m });
};

handler.command = ["bonifico"];
handler.category = "economia";
handler.desc = "Invia soldi virtuali a un altro utente 💸";

export default handler;
