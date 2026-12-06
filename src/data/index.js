/**
 * Initializes and registers all modular game data into the central Registry.
 * To add new content, simply add entries to the arrays in `src/data/*.js`.
 */

import { registerAllStatuses } from "./statuses.js?v=21";
import { registerAllSpecies } from "./species.js?v=21";
import { registerAllItems } from "./items.js?v=21";
import { registerAllAbilities } from "./abilities.js?v=21";
import { registerAllSummons } from "./summons.js?v=21";
import { registerAllSkills } from "./skills.js?v=21";
import { registerAllCharacters } from "./characters.js?v=21";
import { registerAllInstantEffects } from "./instantEffects.js?v=21";

export function initializeGameContent() {
  registerAllStatuses();
  registerAllSpecies();
  registerAllItems();
  registerAllAbilities();
  registerAllSummons();
  registerAllSkills();
  registerAllCharacters();
  registerAllInstantEffects();
}
