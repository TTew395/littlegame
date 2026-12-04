/**
 * Initializes and registers all modular game data into the central Registry.
 * To add new content, simply add entries to the arrays in `src/data/*.js`.
 */

import { registerAllStatuses } from "./statuses.js?v=17";
import { registerAllSpecies } from "./species.js?v=17";
import { registerAllItems } from "./items.js?v=17";
import { registerAllAbilities } from "./abilities.js?v=17";
import { registerAllSummons } from "./summons.js?v=17";
import { registerAllSkills } from "./skills.js?v=17";
import { registerAllCharacters } from "./characters.js?v=17";
import { registerAllInstantEffects } from "./instantEffects.js?v=17";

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
