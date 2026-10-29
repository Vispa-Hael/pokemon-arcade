// @vitest-environment jsdom
import {expect,it} from 'vitest';
import {createModelByteLoader} from '../games/battle-shared/model-bytes';

it('loads a requested model once, decodes its bytes, then releases payload/script state',async()=>{
 const load=createModelByteLoader(document),first=load(54),second=load(54);expect(first).toBe(second);
 const script=document.head.querySelector('script')!;expect(script.src).toContain('assets/models/54.js');
 Object.assign(window,{__pokemonModelPayloads:{54:btoa('glTF')}});script.dispatchEvent(new Event('load'));
 expect(Array.from(await first)).toEqual([103,108,84,70]);expect(document.head.querySelector('script')).toBeNull();expect(Object.values((window as unknown as {__pokemonModelPayloads:Record<string,string>}).__pokemonModelPayloads)).toEqual([]);
});
it('cleans up failed requests and allows retry without injecting arbitrary paths',async()=>{
 const load=createModelByteLoader(document),request=load(336),failure=expect(request).rejects.toThrow('336');document.head.querySelector('script')!.dispatchEvent(new Event('error'));await failure;
 const retry=load(336);expect(document.head.querySelectorAll('script').length).toBe(1);const rejection=expect(retry).rejects.toThrow();document.head.querySelector('script')!.dispatchEvent(new Event('error'));await rejection;
 await expect(load(-1)).rejects.toThrow();expect(document.head.querySelector('script')).toBeNull();
});
