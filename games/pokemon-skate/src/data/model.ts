export interface Stats {hp:number;attack:number;defense:number;specialAttack:number;specialDefense:number;speed:number}
interface Form {id:number;displayName:string;stats:Stats|null}
export interface Catalog {forms:Form[]}
/** Independent, four-species offline snapshot of the canonical arcade catalog. */
export class CharacterDatabase {
 constructor(private data:Catalog){}
 getForm<K extends keyof Form>(id:number,fields:readonly K[]):Pick<Form,K>|undefined {const form=this.data.forms.find(f=>f.id===id);return form?Object.fromEntries(fields.map(k=>[k,form[k]])) as Pick<Form,K>:undefined;}
}
