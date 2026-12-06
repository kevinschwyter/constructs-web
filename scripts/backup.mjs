// Backup: kopiert Datenbank (SQLite) und Medien-Ordner in backups/<datum>/
// Aufruf: npm run backup   (z. B. täglich per Cron beim Hoster)
import fs from 'fs'
import path from 'path'
import 'dotenv/config'

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const dir = path.resolve('backups', stamp)
fs.mkdirSync(dir, { recursive: true })
const db = (process.env.DATABASE_URI || 'file:./constructs.db').replace(/^file:/, '')
if (fs.existsSync(db)) fs.copyFileSync(db, path.join(dir, path.basename(db)))
const media = process.env.MEDIA_DIR || 'media'
if (fs.existsSync(media)) fs.cpSync(media, path.join(dir, 'media'), { recursive: true })
// nur die letzten 14 Backups behalten
const all = fs.readdirSync('backups').sort()
for (const old of all.slice(0, Math.max(0, all.length - 14))) fs.rmSync(path.join('backups', old), { recursive: true, force: true })
console.log('Backup erstellt:', dir)
