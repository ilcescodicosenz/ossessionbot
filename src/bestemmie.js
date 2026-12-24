// Riconosce le bestemmie vere: ci vuole il nome sacro. «Porco cane», «oddio» e «porca miseria» non contano; allungate, attaccate o mascherate sì.
const SACRO = '(?:d[i*]o|madona|cristo|gesu(?: ?cristo)?|padre ?pio)', DOPO = '(?:porco|porca|cane|cano|maiale|maiala|bestia|ladro|boia|merda|infame|bastardo|bastarda|stronzo|schifoso|serpente|lurido|lurida|putana|troia|zocola|maledeto|maledeta|impestato|animale|cornuto|fauso|fausa|assasino)'
const RE = new RegExp(`\\b(?:(?:porco|porca|maiale|maiala|brutto|bruto) ?${SACRO}|${SACRO} ?${DOPO}|managia ?(?:a |al |ala |la |il |l )?${SACRO})(?: ?${DOPO}(?! ?${SACRO}))?\\b`, 'g')
const liscia = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/https?:\S+|@\d+/g, ' ').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/@/g, 'a').replace(/([a-z*])\1+/g, '$1').replace(/[^a-z*]+/g, ' ').trim()
export const conta = t => (liscia(t).match(RE) || []).length
