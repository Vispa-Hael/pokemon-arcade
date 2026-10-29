import metadata from './metadata';
import type {GameModule} from '../../shared/game';
import {mountArena} from './mount';
export default {...metadata,mount:mountArena} satisfies GameModule;
