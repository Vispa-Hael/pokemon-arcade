export const UNITS_PER_METRE=40;
export function speciesHeight(heightM?:number){return (typeof heightM==='number'&&Number.isFinite(heightM)&&heightM>0?heightM:1)*UNITS_PER_METRE;}
export function battleScale(heightM:number|undefined,mode:'war'|'trainer'|'raid'='trainer'){
 const height=speciesHeight(heightM),floor=mode==='war'?.6:1.2;
 return {height,visualHeight:Math.max(height,floor*UNITS_PER_METRE),r:Math.max(5,height*.24),reach:height*.35,agility:Math.max(.55,Math.min(1.4,Math.sqrt(40/height)))};
}
