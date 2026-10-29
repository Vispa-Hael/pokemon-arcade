import type {GameModule} from '../../shared/game';
import metadata from './metadata';
import {legacyMount} from '../../shared/legacy';
export default {...metadata,mount:legacyMount(metadata.id,metadata.version,{"title":"Pokémon Tank","intro":"Choose your crew and take the field.","saveNote":"Your best score stays in this browser. Progress from the separate standalone launcher stays at its original browser address."})} satisfies GameModule;
