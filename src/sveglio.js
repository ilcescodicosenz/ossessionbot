// Finché il bot è acceso, Windows non va in sospensione da solo. Lo schermo può spegnersi. Quando il bot si chiude, il PC torna come prima.
import { spawn } from 'node:child_process'
let p = null, voluto = false, cadute = 0
/* 0x80000001 = «tieni acceso il sistema» finché vive questo processo; muore insieme al bot */
const PS = `$ErrorActionPreference='Stop';Add-Type -Name P -Namespace W -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);';$b=Get-Process -Id $env:OSS_PID;while(-not $b.HasExited){[void][W.P]::SetThreadExecutionState([uint32]2147483649);Start-Sleep -Seconds 30}`
const parti = log => {
  if (!voluto || p) return; p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', PS], { windowsHide: true, stdio: 'ignore', env: { ...process.env, OSS_PID: String(process.pid) } })
  const io = p, giu = () => { if (p !== io) return; p = null; if (voluto && ++cadute < 5) setTimeout(() => parti(log), 6e4).unref(); else if (voluto) log('non riesco a tenere sveglio il PC') }; p.on('error', giu); p.on('exit', giu); p.unref()
}
export const attivo = () => !!p
export const tieni = (si, log = () => { }) => { if (process.platform !== 'win32') return false; voluto = !!si; if (si) { cadute = 0; parti(log) } else { const x = p; p = null; x?.kill() } return true }
