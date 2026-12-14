import { readFile, readdir, writeFile } from 'node:fs/promises'
import { relative, join } from 'node:path'
import { createHash } from 'node:crypto'
const files=(await readdir('dist',{recursive:true,withFileTypes:true}))
  .filter(f=>f.isFile()&&f.name!=='sw.js')
  .map(f=>relative('dist',join(f.parentPath,f.name)).replaceAll('\\','/')).sort()
const digest=createHash('sha256')
for(const file of files)digest.update(await readFile('dist/'+file))
const version=digest.digest('hex').slice(0,14)
await writeFile('dist/sw.js',[
  'const prefix="atlas-physics:"+self.registration.scope+":";',
  'const version=prefix+'+JSON.stringify(version)+';',
  'const files='+JSON.stringify(files.map(file=>'./'+file))+';',
  'self.addEventListener("install",event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));',
  'self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));',
  'self.addEventListener("fetch",event=>{',
  ' const req=event.request, url=new URL(req.url);',
  ' if(req.method!=="GET"||!url.href.startsWith(self.registration.scope))return;',
  ' if(req.mode==="navigate"){event.respondWith(caches.open(version).then(cache=>cache.match("./index.html")).then(hit=>hit||fetch(req)));return;}',
  ' event.respondWith(caches.open(version).then(cache=>cache.match(req,{ignoreVary:true})).then(hit=>hit||fetch(req)));',
  '});',
].join('\n'))
console.log('PWA: cache',version,files.join(', '))
