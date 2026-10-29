import type {Action,Input} from './engine';
/** Game-owned logical action union. Releasing one device never releases another device's hold. */
export class LogicalInput {
 private sources=new Map<string,Set<Action>>();private held=new Set<Action>();private pressed=new Set<Action>();private released=new Set<Action>();
 set(source:string,actions:Iterable<Action>){const before=this.held;this.sources.set(source,new Set(actions));const after=new Set<Action>();for(const values of this.sources.values())for(const action of values)after.add(action);for(const a of after)if(!before.has(a))this.pressed.add(a);for(const a of before)if(!after.has(a))this.released.add(a);this.held=after;}
 read():Input {const value={held:new Set(this.held),pressed:new Set(this.pressed),released:new Set(this.released)};this.pressed.clear();this.released.clear();return value;}
 clear(){this.sources.clear();this.held.clear();this.pressed.clear();this.released.clear();}
}
