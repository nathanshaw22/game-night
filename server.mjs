// Optional. Serves the site and runs your own connection service, so nothing depends on the public one.
//   npm install && npm start      then open http://localhost:3000
import express from 'express'; import { ExpressPeerServer } from 'peer'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site'), port = +process.env.PORT || 3000, app = express(), server = app.listen(port, () => console.log('Open http://localhost:' + port));
app.set('trust proxy', true);
app.get('/config.js', (q, r) => r.type('js').set('Cache-Control', 'no-cache').send(fs.readFileSync(path.join(dir, 'config.js'), 'utf8') + "\nwindow.HUB.peer = { host: location.hostname, port: +location.port || (location.protocol === 'https:' ? 443 : 80), path: '/connect', secure: location.protocol === 'https:' };\n"));
app.use('/connect', ExpressPeerServer(server, { path: '/', allow_discovery: false, expire_timeout: 2500 }));
app.use(express.static(dir, { setHeaders: (r, f) => r.set('Cache-Control', /\.(html|js)$/.test(f) ? 'no-cache' : 'public, max-age=86400') }));
