// Prepara versione.json prima di pubblicare: node prove/versione.js 3.1.0 "novità"
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { FILE_OK, impronta } from '../src/aggiorna.js'
const [, , versione, novita = ''] = process.argv; if (!versione) throw Error('manca la versione')
const tutti = readdirSync('.', { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => FILE_OK.test(f)).sort()
writeFileSync('versione.json', JSON.stringify({ versione, novita, file: Object.fromEntries(tutti.map(f => [f, impronta(readFileSync(f))])) }, null, 1)); console.log(versione, tutti.length, 'file')
