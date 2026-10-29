import {expect,it} from 'vitest';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';

function files(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(path.join(dir,entry.name)):entry.name.endsWith('.ts')?[path.join(dir,entry.name)]:[]);}
it('keeps game source independent of other games and shared platform code independent of games',()=>{
 const root=path.resolve('src');
 for(const file of files(root)){
  const relative=path.relative(root,file).replaceAll('\\','/'),owner=/^games\/([^/]+)/.exec(relative)?.[1];
  for(const [,imported] of readFileSync(file,'utf8').matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)){
   if(!imported.startsWith('.'))continue;
   const target=path.relative(root,path.resolve(path.dirname(file),imported)).replaceAll('\\','/'),game=/^games\/([^/]+)/.exec(target)?.[1];
   if(owner&&game)expect(game,file+' imports another game').toBe(owner);
   if(relative.startsWith('shared/')&&game)throw Error(file+' imports game-owned code');
  }
 }
});
it('has no runtime import cycles in the shared platform foundation',()=>{
 const graph=new Map<string,string[]>();
 for(const file of files(path.resolve('src/shared'))){
  const dependencies:string[]=[];
  for(const [,clause,module] of readFileSync(file,'utf8').matchAll(/^\s*import\s+(?!type\b)([^;\r\n]+?)\s+from\s+['"]([^'"]+)['"]/gm)){
   if(clause.replace(/[{}]/g,'').split(',').every(part=>part.trim().startsWith('type ')))continue;
   if(!module.startsWith('.'))continue;
   const base=path.resolve(path.dirname(file),module),target=[base+'.ts',path.join(base,'index.ts')].find(existsSync);
   if(target)dependencies.push(target);
  }
  graph.set(file,dependencies);
 }
 const active=new Set<string>(),done=new Set<string>();
 function visit(file:string){if(done.has(file))return;if(active.has(file))throw Error('Runtime import cycle: '+file);active.add(file);for(const dependency of graph.get(file)??[])visit(dependency);active.delete(file);done.add(file);}
 for(const file of graph.keys())visit(file);
});
