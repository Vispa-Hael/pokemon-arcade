import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const projects=[['chess','build'],['arena','build:renderer'],['pokemon-skate','build']];
const action=process.argv[2];
if(!['install','build','test'].includes(action))throw Error('Use game-projects.mjs install|build|test');
for(const [id,build] of projects){
 const args=action==='install'?['ci','--ignore-scripts']:action==='build'?['run',build]:['test',...(id==='pokemon-skate'?['--','--maxWorkers=1','--pool=threads']:[])];
 console.log(`\n${action}: games/${id}`);
 // Calling npm through Node avoids Windows shell interpolation.
 const npm=process.env.npm_execpath;
 if(!npm)throw Error('Run through npm run install:games, build:games or test:games.');
 const result=spawnSync(process.execPath,[npm,...args],{cwd:path.join(root,'games',id),stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}

if(action==='build'){
 const result=spawnSync(process.execPath,[path.join(root,'games/starting-eleven/eleven/build-chemistry.cjs')],{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}

