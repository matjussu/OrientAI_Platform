/**
 * Barrel du rendu "mode recit" structure (NarrativeResponse).
 * Point d'entree unique : StructuredAnswer. Le reste est expose pour la preview
 * et les tests.
 */
export { StructuredAnswer } from "./StructuredAnswer"
export { ComparisonTable } from "./ComparisonTable"
export { FormationCard } from "./FormationCard"
export { OptionsList } from "./OptionsList"
export { TrajectoryPath } from "./TrajectoryPath"
export { TrajectoryStep } from "./TrajectoryStep"
export { StatCallout } from "./StatCallout"
export { VigilanceBlock } from "./VigilanceBlock"
export { SourceChip, SourceChipRow } from "./SourceChip"
export { NarrativeProse } from "./NarrativeProse"
export { buildSourceResolver } from "./source-resolver"
