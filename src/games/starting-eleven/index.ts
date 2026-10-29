import type {GameModule} from '../../shared/game';
import metadata from './metadata';
import {legacyMount} from '../../shared/legacy';
export default {...metadata,mount:legacyMount(metadata.id,metadata.version,{"title":"Starting XI","intro":"Draft your team, build chemistry and play the season.","saveNote":"Draft progress stays in this browser. Progress from the separate standalone launcher stays at its original browser address."})} satisfies GameModule;
