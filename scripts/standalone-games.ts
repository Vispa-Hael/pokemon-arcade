/** Public browser distributions only; source tools, hosting config and archives stay private. */
export interface StandaloneProject {root:string;files:readonly string[];art?:boolean}
export const standaloneGames:Record<string,StandaloneProject>={
 'pokemon-tank':{root:'games/pokemon-tank/poke-tank/dist',files:['index.html','game.js','roster.js','style.css'],art:true},
 'pokemon-war':{root:'games/battle-shared/war-entry',files:['index.html']},
 'starting-eleven':{root:'games/starting-eleven/eleven/dist',files:['index.html','app.js','draft.js','engine.js','soccer.js','chemistry-tags.js','pokemon.json','style.css']},
};
export function standaloneFileAllowed(id:string,file:string):boolean{
 const project=Object.hasOwn(standaloneGames,id)?standaloneGames[id]:undefined;
 return !!project&&(project.files.includes(file)||(!!project.art&&/^art\/(?:\d+\.png|ASSET-SOURCES\.md|SPRITES-LICENSE\.txt)$/.test(file)));
}
