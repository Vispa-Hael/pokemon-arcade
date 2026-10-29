'use strict';
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
const result=spawnSync(require('electron'),[path.join(__dirname,process.argv.includes('--bridge')?'bridge-check.cjs':'mobile-check.cjs')],{cwd:path.join(__dirname,'..'),env,encoding:'utf8',timeout:170000,windowsHide:true});
process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');
if(result.error)console.error(result.error.message);
process.exit(result.status??1);
