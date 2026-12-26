// Escribe en el README la última versión de cada repositorio público.
import { readFileSync, writeFileSync } from 'node:fs'

const usuario = process.env.GITHUB_REPOSITORY_OWNER || 'Aza81'
const cabeceras = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}

async function pedir(ruta) {
  const r = await fetch('https://api.github.com' + ruta, { headers: cabeceras })
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`)
  return r.json()
}

const repos = (await pedir(`/users/${usuario}/repos?per_page=100&type=owner`)).filter(r => !r.fork && !r.private)
const versiones = (await Promise.all(repos.map(r => pedir(`/repos/${r.full_name}/releases?per_page=5`))))
  .map(vs => vs.find(v => !v.draft && !v.prerelease))
  .filter(Boolean)
  .sort((a, b) => b.published_at.localeCompare(a.published_at))
  .slice(0, 5)

const fecha = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Madrid' })
const lista = versiones.map(v => `- [${v.name || v.tag_name}](${v.html_url}) · <sub>${fecha(v.published_at)}</sub>`).join('\n')
const antes = readFileSync('README.md', 'utf8')
const despues = antes.replace(/(<!-- versiones:inicio -->)[\s\S]*(<!-- versiones:fin -->)/, (_, a, b) => `${a}\n${lista}\n${b}`)
if (versiones.length && despues !== antes) writeFileSync('README.md', despues)
