import { join, dirname } from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import cluster from 'cluster';
import { watchFile, unwatchFile } from 'fs';
import cfonts from 'cfonts';
import { createInterface } from 'readline';
import yargs from 'yargs';

// Configurazioni percorsi e moduli
const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(__dirname);
const { name, author } = require(join(__dirname, './package.json'));

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
});

/**
 * Utility per stampare banner stilizzati
 */
const printBanner = (text, font = 'block', colors = ['cyan', 'blue'], align = 'center') => {
  cfonts.say(text, {
    font,
    align,
    gradient: colors,
    transitionGradient: true,
  });
};

// Intestazione avvio
console.clear();
printBanner('ossession\nBot', 'block', ['magenta', 'cyan']);
console.log('\n🔥 Sistema in avvio...');
console.log('⏳ Preparazione dei moduli...\n');

let isRunning = false;

/**
 * Avvia il file principale gestendo il ciclo di vita e i riavvii
 * @param {string} file - Nome del file da eseguire
 */
function start(file) {
  if (isRunning) return;
  isRunning = true;

  const targetFile = join(__dirname, file);
  const args = [targetFile, ...process.argv.slice(2)];

  printBanner('Ediz by cesco', 'console', ['red', 'blue']);
  console.log('🚀 Inizializzazione completata.\n');

  // Configurazione master per il cluster
  cluster.setupPrimary({
    exec: targetFile,
    args: process.argv.slice(2),
  });

  const worker = cluster.fork();

  // Gestione messaggi dal processo figlio
  worker.on('message', (data) => {
    console.log('[📩 RICEVUTO]', data);
    
    switch (data) {
      case 'reset':
        worker.kill();
        isRunning = false;
        start(file);
        break;
      case 'uptime':
        worker.send(process.uptime());
        break;
    }
  });

  // Gestione chiusura ed errori del processo
  worker.on('exit', (_, code) => {
    isRunning = false;
    console.error(`❌ Il processo è terminato (Codice: ${code})`);

    if (code !== 0) {
      console.log('🔄 Monitoraggio modifiche per auto-restart...');
      watchFile(targetFile, () => {
        unwatchFile(targetFile);
        start(file);
      });
    }
  });

  // Gestione input da console
  const opts = yargs(process.argv.slice(2)).exitProcess(false).parse();
  
  if (!opts.test && rl.listenerCount('line') === 0) {
    rl.on('line', (line) => {
      worker.send(line.trim());
    });
  }
}

// Avvio applicazione
start('main.js');
