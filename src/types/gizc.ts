export type UserRole =
  | 'visiteur'
  | 'observateur'
  | 'agent_entretien'
  | 'charge_mesure'
  | 'responsable_site'
  | 'valideur'
  | 'partenaire'
  | 'scientifique'
  | 'admin';

export interface RoleMeta {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  badgeColor: string;
  actorExample: string;
}

export type SiteType = 'sensible' | 'intervention';
export type SiteProgressStatus =
  | 'en_projet'
  | 'en_preparation'
  | 'installation'
  | 'suivi'
  | 'cloture';

export type SiteResultStatus = 'reussite' | 'mitige' | 'echec' | 'observation';

export type EstranShape =
  | 'rectiligne'
  | 'en_anse'
  | 'en_pointe'
  | 'a_chenal'
  | 'fortement_concave'
  | 'faiblement_concave';

export type SlopeLevel = 'faible' | 'moyenne' | 'forte';
export type SedimentType =
  | 'sable_tres_fin'
  | 'sable_fin'
  | 'sable_moyen'
  | 'sable_grossier'
  | 'vase'
  | 'mixte';

export interface Site {
  id: string;
  nom: string;
  commune: string;
  pays: string;
  region: string;
  type: SiteType;
  resultatStatut: SiteResultStatus;
  avancement: SiteProgressStatus;
  lat: number;
  lng: number;
  endLat?: number;
  endLng?: number;
  longueurLittoralM?: number;
  largeurEstranM?: number;
  formeEstran?: EstranShape;
  pente?: SlopeLevel;
  sediment?: SedimentType;
  description: string;
  stationMeteo?: string;
  responsable: string;
  frequenceReleveJours: number;
  heroImage: string;
  highlightKpi?: string;
}

export type OuvrageStatus = 'actif' | 'allonge' | 'remplace' | 'supprime';

export interface ModificationOuvrage {
  id: string;
  date: string;
  dateEstimee?: boolean;
  type: 'pose' | 'allongement' | 'reparation' | 'remplacement' | 'suppression';
  longueurAjouteeM?: number;
  description: string;
  acteur: string;
}

export interface Ouvrage {
  id: string;
  siteId: string;
  numero: number;
  nom: string;
  categorie: 'Épi perméable';
  rangOuestEst: number; // 1 = plus à l'ouest
  lat: number;
  lng: number;
  datePose: string;
  dateEstimee: boolean;
  longueurM: number;
  statut: OuvrageStatus;
  ouvrageRemplacantId?: string;
  modifications: ModificationOuvrage[];
}

export type EmptyReason = 'piquet_disparu' | 'piquet_inaccessible' | 'non_mesure';

export type SurveyStatus = 'brouillon' | 'soumis' | 'valide' | 'corrige';

export interface CorrectionTrace {
  piquet: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  ancienneValeur: number | null;
  nouvelleValeur: number | null;
  auteur: string;
  date: string;
  motif: string;
}

export interface PiquetReading {
  piquet: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  valeurCm: number | null;
  motifVide?: EmptyReason;
}

export interface OuvrageMesure {
  ouvrageId: string;
  piquets: PiquetReading[]; // 7 items
  commentaire?: string;
  flagVraisemblance?: boolean;
  flagRaison?: string;
  corrections?: CorrectionTrace[];
}

export interface Releve {
  id: string;
  siteId: string;
  dateReleve: string;
  dateSaisie: string;
  saisiPar: string;
  pourLeCompteDe?: string;
  statut: SurveyStatus;
  validePar?: string;
  dateValidation?: string;
  mesures: OuvrageMesure[];
  offlineQueued?: boolean;
}

export interface CoastlineTrace {
  id: string;
  siteId: string;
  date: string;
  label: string;
  isReference?: boolean;
  color: string;
  auteur: string;
  source: 'OsmAnd' | 'Google Earth Pro' | 'IGN / Relevé pro';
  coordinates: [number, number][]; // [lat, lng]
  statut: 'valide' | 'en_attente';
}

export interface PhotoItem {
  id: string;
  siteId: string;
  ouvrageId?: string;
  type: 'sol' | 'drone';
  date: string;
  auteur: string;
  titre: string;
  url: string;
}

export interface FieldEvent {
  id: string;
  siteId: string;
  ouvrageId?: string;
  kind: 'entretien' | 'anomalie' | 'evenement' | 'travaux';
  date: string;
  auteur: string;
  titre: string;
  description: string;
  statut: 'ouverte' | 'traitee' | 'effectue' | 'non_terminee' | 'programme';
  eventType?: 'coup_de_vent' | 'submersion' | 'arrachement_piroguier' | 'autre';
  photoUrl?: string;
}

export interface WeatherPoint {
  date: string;
  station: string;
  ventVitesseKmh: number;
  ventRafalesKmh: number;
  ventDirection: string;
  ventDegres: number;
}

export interface ForumMessage {
  id: string;
  categorie: string;
  auteur: string;
  roleLabel: string;
  date: string;
  titre: string;
  texte: string;
  signale?: boolean;
  likes: number;
}

export interface RegistrationRequest {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  siteSouhaite: string;
  roleDemande: UserRole;
  organisation: string;
  dateDemande: string;
  statut: 'en_attente' | 'validee' | 'refusee';
}
