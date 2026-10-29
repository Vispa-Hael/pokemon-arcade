import {expect,it,vi} from 'vitest';
import raw from '../src/data/catalog.json';
import {createCharacterLoader} from '../src/data/loader';
import {catalogCounts} from '../src/data/counts';
it('does not import data until requested, shares in-flight loads, and reuses the validated database',async()=>{
 const load=vi.fn().mockResolvedValue({default:raw}),provider=createCharacterLoader(load);expect(load).not.toHaveBeenCalled();
 const first=provider.load(),second=provider.load();expect(first).toBe(second);const db=await first;expect(load).toHaveBeenCalledOnce();expect(await provider.load()).toBe(db);expect(db.getSpecies(25,['name'])?.name).toBe('pikachu');
});
it('retries failed imports and invalid catalogs without caching partial data',async()=>{
 const load=vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce({default:{schemaVersion:99}}).mockResolvedValueOnce({default:raw}),provider=createCharacterLoader(load);
 await expect(provider.load()).rejects.toThrow('offline');await expect(provider.load()).rejects.toThrow('Unsupported character catalog');expect((await provider.load()).getForm(25,['speciesId'])).toEqual({speciesId:25});expect(load).toHaveBeenCalledTimes(3);
});
it('derives lightweight About counts from the current canonical catalog',()=>{expect(catalogCounts).toEqual({species:raw.species.length,forms:raw.forms.length});});
