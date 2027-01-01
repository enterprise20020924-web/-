export interface ShittimPersonalInfoHero {
  name: string;
  level: number;
  rank: string;
  identityLabel: string;
  credits: number;
  unspentPoints: number;
  avatarUrl: string | null;
  locationLabel: string;
}

export interface ShittimPersonalInfoGauge {
  kind: string;
  name: string;
  value: number;
  max: number;
  tone: 'gold' | 'pink' | 'electric';
  primaryText: string;
  secondaryText: string;
}

export interface ShittimPersonalInfoParam {
  label: string;
  value: number;
  max: number;
  display: string;
}

export interface ShittimPersonalInfoTalent {
  id: string;
  name: string;
  rarity: string;
  description: string;
}

export interface ShittimPersonalInfoSkill {
  key: string;
  name: string;
  rarity: string;
  level: number;
  cost: number | null;
  glyphType: string;
  description: string;
}

export interface ShittimPersonalInfoStatus {
  key: string;
  name: string;
  turns: number | null;
}

export interface ShittimPersonalInfoBagItem {
  key: string;
  name: string;
  count: number;
  desc: string;
  rarity?: string;
}

export interface ShittimPersonalInfoParallelEvent {
  character: string;
  description: string;
  avatarUrl: string | null;
  affiliation: string;
}

export interface ShittimPersonalInfoPatchOp {
  index: number;
  op: string;
  opLabel: string;
  path: string;
  pathTrail: string;
  title: string;
  tone: string;
  valuePrefix: string;
  valueText: string | null;
  emptyValueText: string;
}

export interface ShittimPersonalInfoAudit {
  status: string;
  summary: string;
}

export interface ShittimPersonalInfoContact {
  name: string;
  avatarUrl: string | null;
  affection: number;
  faction: string;
  relationType: string;
}

export interface ShittimPersonalInfoSnapshot {
  hero: ShittimPersonalInfoHero;
  gauges: ShittimPersonalInfoGauge[];
  sixParams: ShittimPersonalInfoParam[];
  talents: ShittimPersonalInfoTalent[];
  equippedSkills: ShittimPersonalInfoSkill[];
  activeStatuses: ShittimPersonalInfoStatus[];
  bagItems: ShittimPersonalInfoBagItem[];
  parallelEvents: ShittimPersonalInfoParallelEvent[];
  jsonPatchOperations: ShittimPersonalInfoPatchOp[];
  hasJsonPatchPanel: boolean;
  jsonPatchAudit: ShittimPersonalInfoAudit;
  presentContacts: ShittimPersonalInfoContact[];
  turnUpdateCount: number;
  toastMessage: string;
}

export interface ShittimPersonalInfoActions {
  openMap: (event: MouseEvent) => void;
  openTalent: (event: MouseEvent) => void;
  openShittim: (event: MouseEvent) => void;
  openBank: () => void;
  openShop: () => void;
  auditJsonPatch: () => void;
  fillBagItemAction: (itemName: string) => void;
  openContactDossier: (contactName: string, event: MouseEvent) => void;
}
