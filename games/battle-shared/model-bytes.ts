type ModelWindow=Window&{__pokemonModelPayloads?:Record<string,string>};

/** Local script payloads work with HTTP, static hosting, Electron and direct file:// play. */
export function createModelByteLoader(doc:Document=document){
 const pending=new Map<number,Promise<Uint8Array>>(),host=doc.defaultView as ModelWindow;
 return function load(id:number):Promise<Uint8Array>{
  if(!Number.isSafeInteger(id)||id<1||id>1025)return Promise.reject(new Error('Invalid model ID'));
  const current=pending.get(id);if(current)return current;
  const promise=new Promise<Uint8Array>((resolve,reject)=>{
   const script=doc.createElement('script');script.src=new URL(`assets/models/${id}.js`,doc.baseURI).href;
   const cleanup=()=>{script.remove();pending.delete(id);if(host.__pokemonModelPayloads)delete host.__pokemonModelPayloads[id];};
   script.onload=()=>{try{const payload=host.__pokemonModelPayloads?.[id];if(!payload)throw Error('Missing local payload');const binary=host.atob(payload),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);cleanup();resolve(bytes);}catch(error){cleanup();reject(new Error(`Could not decode model ${id}: ${String(error)}`));}};
   script.onerror=()=>{cleanup();reject(new Error(`Could not load local model ${id}`));};
   doc.head.append(script);
  });pending.set(id,promise);return promise;
 };
}
