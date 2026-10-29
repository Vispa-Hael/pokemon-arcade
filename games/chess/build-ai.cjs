const fs=require('fs');
const game=fs.readFileSync('game.js','utf8');
const core=game.slice(game.indexOf('const color='),game.indexOf('function result('));
const source=core+'\n'+fs.readFileSync('ai-search.js','utf8');
fs.writeFileSync('ai-worker-source.js','window.CHESS_WORKER_SOURCE='+JSON.stringify(source)+';\n');
console.log('Offline chess computer worker built.');
