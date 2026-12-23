// Icona sul desktop e accensione insieme al computer (solo quando lo chiedi dal pannello)
import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
const avviaCon = () => join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'Ossession Bot.lnk')
export const possibile = process.platform === 'win32'
export const acceso = () => possibile && existsSync(avviaCon())
const PS = `$ErrorActionPreference='Stop';$w=New-Object -ComObject WScript.Shell;$d=$env:OSS_DOVE;if($d -eq 'desktop'){$d=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Ossession Bot.lnk'};$s=$w.CreateShortcut($d);$s.TargetPath=$env:OSS_NODE;$s.Arguments=$env:OSS_ARG;$s.WorkingDirectory=$env:OSS_DIR;$s.WindowStyle=7;$s.IconLocation="$env:SystemRoot\\System32\\shell32.dll,18";$s.Description='Ossession Bot';$s.Save()`
const crea = (dove, radice, zitto) => new Promise((ok, ko) => { const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, stdio: 'ignore', env: { ...process.env, OSS_DOVE: dove, OSS_NODE: process.execPath, OSS_DIR: radice, OSS_ARG: `"${join(radice, 'avvio.js')}"${zitto ? ' --silenzioso' : ''}` } }); p.on('error', () => ko(Error('Windows non me lo permette'))); p.on('close', c => c === 0 ? ok() : ko(Error('Windows non me lo permette'))) })
export const icona = radice => crea('desktop', radice, false)
export const insieme = async (radice, si) => { if (si) await crea(avviaCon(), radice, true); else rmSync(avviaCon(), { force: true }) }
