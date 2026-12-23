import { readFileSync } from "node:fs";

const menuCover = readFileSync(new URL("../menu/ossessionbot.jpeg", import.meta.url));

const handler = async (message, { conn, usedPrefix, isAdmin, isOwner, isROwner }) => {
    const senderName = await conn.getName(message.sender);
    const prefix = usedPrefix || global.prefix || ".";
    const botName = global.db?.data?.nomedelbot || global.nomebot || "Ossession Bot";
    const version = global.vs || "2.0";
    const activeModules = Object.values(global.plugins || {})
        .filter(plugin => typeof plugin === "function" && !plugin.disabled)
        .length;

    const shortcuts = [
        `${prefix}menuaudio`,
        `${prefix}menugruppo`,
        `${prefix}funzioni`
    ];
    if (isAdmin) shortcuts.push(`${prefix}menuadm`);
    if (isOwner || isROwner) shortcuts.push(`${prefix}menuowner`);

    const menuText = [
        `╭━━━〔 ⚡ ${botName.toUpperCase()} // NEXUS 〕━━━╮`,
        `┃ 👋 Ciao, ${senderName}`,
        `┃ 🟢 ONLINE  •  v${version}`,
        `┃ 🧩 ${activeModules} moduli attivi`,
        "┣━━━━━━━〔 🎧 MUSIC ZONE 〕━━━━━━━",
        `┃ ${prefix}play <brano>  ·  audio completo`,
        `┃ ${prefix}ytinfo <brano>  ·  titolo e durata`,
        `┃ ${prefix}ytmp4 <video>  ·  video`,
        "┣━━━━━━━〔 🚀 QUICK ACCESS 〕━━━━━━",
        `┃ ${shortcuts.join("  •  ")}`,
        `┃ ${prefix}ping  ·  stato e latenza`,
        "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
        "✦ Scegli un pannello per esplorare i comandi."
    ].join("\n");

    await conn.sendMessage(message.chat, {
        image: menuCover,
        caption: menuText,
        mentions: [message.sender]
    }, { quoted: message });
};

handler.help = ["menu"];
handler.tags = ["menu"];
handler.command = /^(menu|comandi)$/i;

export default handler;
