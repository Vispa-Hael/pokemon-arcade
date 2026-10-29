import type {GameModule} from '../../shared/game';
import metadata from './metadata';
import {mountBattle} from '../../shared/battle-mount';
export default {...metadata,mount:(host,context)=>mountBattle(host,{...context,initialBattleMode:'war'})} satisfies GameModule;
