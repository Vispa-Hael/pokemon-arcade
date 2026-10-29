import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import ts from 'typescript';
const root=path.resolve('dist'),html=await readFile(path.join(root,'index.html'),'utf8');
const initialAsset=url=>{const offset=url.lastIndexOf('assets/');assert.ok(offset>=0,'Expected local build asset');return path.resolve(root,url.slice(offset));};
const scripts=[...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(match=>initialAsset(match[1]));
scripts.push(...[...html.matchAll(/<link(?=[^>]*rel="modulepreload")[^>]*href="([^"]+)"/g)].map(match=>initialAsset(match[1])));
const styles=[...html.matchAll(/<link[^>]*href="([^"]+\.css)"/g)].map(match=>initialAsset(match[1]));
const visited=new Set();let jsBytes=0,gzipBytes=0,cssBytes=0;
async function visit(file){
 assert.ok(file.startsWith(root+path.sep),'Startup import escaped dist');if(visited.has(file))return;visited.add(file);
 const source=await readFile(file,'utf8');jsBytes+=Buffer.byteLength(source);gzipBytes+=gzipSync(source).length;
 const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 // Follow static imports only. Dynamic gameplay imports are intentionally deferred.
 for(const statement of parsed.statements){if((ts.isImportDeclaration(statement)||ts.isExportDeclaration(statement))&&statement.moduleSpecifier&&ts.isStringLiteral(statement.moduleSpecifier)){
  const specifier=statement.moduleSpecifier.text;assert.ok(specifier.startsWith('.'),'Unexpected external startup import');await visit(path.resolve(path.dirname(file),specifier));
 }}
}
assert.ok(scripts.length>0,'Missing startup script');for(const file of scripts)await visit(file);
for(const file of styles)cssBytes+=(await readFile(file)).length;
assert.ok(jsBytes<=150000,'Initial JavaScript exceeds 150 kB; check for eager catalog/gameplay imports');
assert.ok(gzipBytes<=50000,'Initial gzip JavaScript exceeds 50 kB');
assert.ok(cssBytes<=40000,'Initial CSS exceeds 40 kB; check for eager game styles');
console.log(`Startup verified: ${visited.size} initial JS file(s), ${jsBytes} JS bytes (${gzipBytes} gzip), ${cssBytes} CSS bytes.`);
