// (V130a) Los textos de la app viven en shared/textos: esto los devuelve al código fuente leído, para que las comprobaciones de texto sigan mirando lo que ve la gente.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { t } from '../../shared/textos/index.js'

const DIR = 'shared/textos/idiomas/es'
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.js')) await import(pathToFileURL(path.resolve(DIR, f)).href)

export const conTextos = (src) =>
  src
    .replace(/=\{tx?\('([\w.]+)'\)\}/g, (_, k) => `="${t(k)}"`)
    .replace(/\{\s*tx?\('([\w.]+)'\)\s*\}/g, (_, k) => t(k))
    .replace(/\btx?\('([\w.]+)'\)/g, (_, k) => JSON.stringify(t(k)))
    .replace(/\btx?\('([\w.]+)',\s*\{[^{}]*\}\)/g, (_, k) => JSON.stringify(t(k)))
