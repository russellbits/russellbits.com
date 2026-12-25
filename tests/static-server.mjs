// A blocking static file server for `dist/`.
//
// `astro preview` daemonizes in this version: it starts a background server and
// the foreground process exits, so Playwright's webServer reports "exited early"
// and never runs the tests. This serves the same directory in the foreground.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

// ROOT lets the same server serve the frozen build for route-by-route comparison.
const root = process.env.ROOT
	? fileURLToPath(new URL(process.env.ROOT, 'file:///'))
	: fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.env.PORT ?? 4321)

const types = {
	'.html': 'text/html',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.mjs': 'text/javascript',
	'.json': 'application/json',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2'
}

async function resolve(urlPath) {
	const clean = decodeURIComponent((urlPath ?? '/').split('?')[0])
	const candidate = normalize(join(root, clean))
	if (!candidate.startsWith(root)) return null
	try {
		const info = await stat(candidate)
		return info.isDirectory() ? join(candidate, 'index.html') : candidate
	} catch {
		return null
	}
}

createServer(async (req, res) => {
	const file = await resolve(req.url)
	if (!file) {
		res.writeHead(404, { 'Content-Type': 'text/plain' })
		res.end('Not found')
		return
	}
	try {
		const body = await readFile(file)
		res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' })
		res.end(body)
	} catch {
		res.writeHead(404, { 'Content-Type': 'text/plain' })
		res.end('Not found')
	}
}).listen(port, () => {
	console.log(`static server serving ${root} at http://localhost:${port}`)
})
