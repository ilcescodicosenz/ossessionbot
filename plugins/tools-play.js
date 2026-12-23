import ytSearch from "yt-search";
import axios from "axios";

const audioFormats = ["mp3", "m4a", "webm", "aac", "flac", "opus", "ogg", "wav"];
const videoResolutions = ["360", "480", "720", "1080"];
const progressInterval = 3000;
const maxProgressChecks = 120;
const maxMediaSize = 100 * 1024 * 1024;
const minimumSongDuration = 60;

function extractYouTubeId(input) {
    const match = String(input).match(
        /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
    );
    return match?.[1] || null;
}

function durationInSeconds(video) {
    if (Number.isFinite(video.seconds)) return video.seconds;

    const timestamp = video.timestamp || video.duration?.timestamp;
    if (!timestamp || timestamp === "—") return null;

    const parts = timestamp.split(":").map(Number);
    if (parts.some(part => !Number.isFinite(part))) return null;
    return parts.reduce((total, part) => total * 60 + part, 0);
}

function hasMp3Signature(buffer) {
    if (buffer.subarray(0, 3).toString("ascii") === "ID3") return true;

    const scanLimit = Math.min(buffer.length - 1, 128 * 1024);
    for (let index = 0; index < scanLimit; index++) {
        if (buffer[index] === 0xff && (buffer[index + 1] & 0xe0) === 0xe0) {
            return true;
        }
    }
    return false;
}

const downloader = {
    async download(url, format) {
        if (!audioFormats.includes(format) && !videoResolutions.includes(format)) {
            throw new Error("Formato non supportato.");
        }
        const apiKey = process.env.OCEANSAVER_API_KEY;
        if (!apiKey) {
            throw new Error("Configura OCEANSAVER_API_KEY per usare il downloader.");
        }

        const { data } = await axios.get(
            `https://p.oceansaver.in/ajax/download.php?format=${format}&url=${encodeURIComponent(url)}&api=${encodeURIComponent(apiKey)}`,
            {
                headers: { "User-Agent": "Mozilla/5.0" },
                timeout: 15000
            }
        );

        if (!data?.success || !data.id) {
            throw new Error("Errore nel recupero dei dettagli del video.");
        }

        return {
            id: data.id,
            downloadUrl: await downloader.checkProgress(data.id)
        };
    },

    async checkProgress(id) {
        for (let attempt = 0; attempt < maxProgressChecks; attempt++) {
            const { data } = await axios.get(
                `https://p.oceansaver.in/ajax/progress.php?id=${encodeURIComponent(id)}`,
                {
                    headers: { "User-Agent": "Mozilla/5.0" },
                    timeout: 15000
                }
            );

            if (data?.success && data.progress >= 1000 && data.download_url) {
                return data.download_url;
            }
            if (data?.error) {
                throw new Error(`Download non riuscito: ${data.error}`);
            }

            await new Promise(resolve => setTimeout(resolve, progressInterval));
        }

        throw new Error("Il download sta impiegando troppo tempo. Riprova più tardi.");
    },

    async fetchMedia(url, isAudio) {
        const response = await axios.get(url, {
            responseType: "arraybuffer",
            headers: { "User-Agent": "Mozilla/5.0" },
            timeout: 120000,
            maxContentLength: maxMediaSize,
            maxBodyLength: maxMediaSize
        });
        const contentType = response.headers["content-type"] || "";
        const buffer = Buffer.from(response.data);

        if (!buffer.length || buffer.length > maxMediaSize) {
            throw new Error("Il file scaricato è vuoto o supera il limite consentito.");
        }
        if (/text\/html|application\/json/i.test(contentType)) {
            throw new Error("Il servizio ha restituito una pagina di errore al posto del file.");
        }
        if (isAudio && !hasMp3Signature(buffer)) {
            throw new Error("Il servizio non ha restituito un file MP3 valido.");
        }

        return buffer;
    }
};

const formatViews = views => new Intl.NumberFormat().format(views || 0);

const handleCommand = async (msg, { conn, text, command, usedPrefix }) => {
    try {
        if (!text?.trim()) {
            return conn.reply(
                msg.chat,
                `Inserisci il nome o il link del video. Esempio: ${usedPrefix}play nome canzone`,
                msg
            );
        }

        const videoId = extractYouTubeId(text.trim());
        const searchResults = await ytSearch(videoId ? { videoId } : text.trim());
        const videos = searchResults.videos ||
            searchResults.all?.filter(result => result.type === "video") ||
            (searchResults.videoId ? [searchResults] : []);
        const isAudio = command === "play";
        const video = videoId
            ? videos.find(result => result.videoId === videoId) || videos[0]
            : isAudio
                ? videos.find(result => durationInSeconds(result) >= minimumSongDuration) || videos[0]
                : videos[0];
        if (!video) {
            return msg.reply("Nessun video trovato.");
        }
        if (isAudio && durationInSeconds(video) !== null &&
            durationInSeconds(video) < minimumSongDuration) {
            return msg.reply("Il risultato trovato è solo un estratto breve. Cerca il brano completo o invia il link corretto.");
        }

        const {
            title,
            timestamp,
            views,
            ago,
            author
        } = video;
        const url = video.url || `https://www.youtube.com/watch?v=${videoId || video.videoId}`;
        if (!url || url.endsWith("undefined")) {
            return msg.reply("Non riesco a recuperare il link del video.");
        }
        const info = [
            "╭━━〔🎵 INFO VIDEO〕━━┈⊷",
            `┃• Titolo: ${title}`,
            `┃• Durata: ${timestamp || "sconosciuta"}`,
            `┃• Visualizzazioni: ${formatViews(views)}`,
            `┃• Canale: ${author?.name || "Sconosciuto"}`,
            `┃• Pubblicato: ${ago || "sconosciuto"}`,
            `┃• Link: ${url}`,
            "╰━━━━━━━━━━━━━┈·๏"
        ].join("\n");

        if (command === "ytinfo") {
            return conn.sendMessage(msg.chat, { text: info }, { quoted: msg });
        }

        const isVideo = command === "play2" || command === "ytmp4";
        await conn.sendMessage(msg.chat, {
            text: `${info}\n\n${isVideo ? "Sto preparando il video..." : "Sto preparando l'audio completo..."}`
        }, { quoted: msg });

        const downloadData = await downloader.download(url, isVideo ? "360" : "mp3");
        const media = await downloader.fetchMedia(downloadData.downloadUrl, !isVideo);

        if (isVideo) {
            await conn.sendMessage(msg.chat, {
                video: media,
                mimetype: "video/mp4",
                caption: "🎥 Video scaricato con successo!"
            }, { quoted: msg });
        } else {
            await conn.sendMessage(msg.chat, {
                audio: media,
                mimetype: "audio/mpeg",
                fileName: `${String(title || "OssessionBot").replace(/[\\/:*?"<>|]/g, "_")}.mp3`
            }, { quoted: msg });
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return msg.reply(`⚠ Errore: ${message}`);
    }
};

handleCommand.command = handleCommand.help = ["play", "ytmp4", "play2", "ytinfo"];
export default handleCommand;
