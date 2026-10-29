import metadata from './metadata';
import type {GameModule} from '../../shared/game';
import {legacyMount} from '../../shared/legacy';
export default {...metadata,mount:legacyMount('pokemon-skate')} satisfies GameModule;




