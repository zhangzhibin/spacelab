// Inspired by HKUDS/Game-Anything's design/knowledge.json:
// Every real orbital-engineering principle below is encoded directly into the simulation's win/loss mechanics.

export type KnowledgeRuleId =
  | 'eclipse-battery'
  | 'vacuum-radiator'
  | 'eclss-balance'
  | 'orbital-drag'
  | 'modular-science';

export interface KnowledgeRuleSpec {
  id: KnowledgeRuleId;
  mechanicBinding: string;
}

export const STATION_KNOWLEDGE_RULES: KnowledgeRuleSpec[] = [
  {
    id: 'eclipse-battery',
    mechanicBinding: 'Solar output drops to 0 kW during Earth eclipse (40% of each LEO orbit); batteries must bridge the dark side.',
  },
  {
    id: 'vacuum-radiator',
    mechanicBinding: 'No air convection exists in vacuum; internal heat accumulates unless infrared radiators reject >= heat generated.',
  },
  {
    id: 'eclss-balance',
    mechanicBinding: 'Habitat crew unlock Science Labs but continuously consume O2 and power; ECLSS recycling prevents asphyxiation.',
  },
  {
    id: 'orbital-drag',
    mechanicBinding: 'Upper-thermosphere drag scales with station cross-section (especially solar wings), decaying altitude until a Thruster reboosts.',
  },
  {
    id: 'modular-science',
    mechanicBinding: 'Every module snaps onto real open docking ports under a launch budget; balanced subsystems sustain 100 SP research victory.',
  },
];
