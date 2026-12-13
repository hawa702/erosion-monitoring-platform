import * as XLSX from 'xlsx';
import { Ouvrage, OuvrageMesure, Releve, Site, UserRole } from '../types/gizc';

// Section 5.5 : Hauteur moyenne d'un épi (moyenne des valeurs non vides des 7 piquets)
export function calcHauteurMoyenneEpi(mesure?: OuvrageMesure): number | null {
  if (!mesure) return null;
  const vals = mesure.piquets
    .map((p) => p.valeurCm)
    .filter((v): v is number => v !== null && !Number.isNaN(v));
  if (vals.length === 0) return null;
  const sum = vals.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / vals.length) * 10) / 10;
}

// Section 5.5 : Taux de complétude = nombre de valeurs saisies / 7
export function calcTauxCompletude(mesure?: OuvrageMesure): number {
  if (!mesure) return 0;
  const count = mesure.piquets.filter((p) => p.valeurCm !== null).length;
  return Math.round((count / 7) * 100);
}

// Section 5.5 : Hauteur moyenne d'un site à une date donnée
export function calcHauteurMoyenneSite(releve?: Releve): number | null {
  if (!releve) return null;
  const means = releve.mesures
    .map((m) => calcHauteurMoyenneEpi(m))
    .filter((v): v is number => v !== null);
  if (means.length === 0) return null;
  const sum = means.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / means.length) * 10) / 10;
}

// Contrôle de vraisemblance (Section 5.2) : ±100 cm ou écart > 40 cm avec relevé précédent
export function checkVraisemblance(
  currentPiquets: { piquet: number; valeurCm: number | null }[],
  previousMesure?: OuvrageMesure
): { flagged: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (const p of currentPiquets) {
    if (p.valeurCm === null) continue;
    if (Math.abs(p.valeurCm) > 100 && !previousMesure) {
      reasons.push(`Piquet ${p.piquet} : valeur absolue (${p.valeurCm} cm) au-delà de ±100 cm.`);
    }
    if (previousMesure) {
      const prev = previousMesure.piquets.find((x) => x.piquet === p.piquet)?.valeurCm;
      if (prev !== null && prev !== undefined) {
        const delta = Math.abs(p.valeurCm - prev);
        if (delta > 40) {
          reasons.push(`Piquet ${p.piquet} : écart de ${delta} cm (> 40 cm) vs relevé précédent (${prev} cm).`);
        }
      }
    }
  }
  return { flagged: reasons.length > 0, reasons };
}

// Section 4.3 : Matrice des droits
export function canRolePerform(
  role: UserRole,
  action:
    | 'saisir_mesures'
    | 'valider_mesures'
    | 'saisir_entretien'
    | 'saisir_observation'
    | 'gerer_site'
    | 'telecharger_donnees'
    | 'administrer'
    | 'ecrire_forum'
): boolean {
  switch (action) {
    case 'saisir_mesures':
      return ['charge_mesure', 'responsable_site', 'valideur', 'admin'].includes(role);
    case 'valider_mesures':
      return ['valideur', 'admin'].includes(role);
    case 'saisir_entretien':
      return ['agent_entretien', 'charge_mesure', 'responsable_site', 'admin'].includes(role);
    case 'saisir_observation':
      return ['observateur', 'agent_entretien', 'charge_mesure', 'responsable_site', 'valideur', 'admin'].includes(role);
    case 'gerer_site':
      return ['responsable_site', 'admin'].includes(role);
    case 'telecharger_donnees':
      return ['responsable_site', 'valideur', 'partenaire', 'scientifique', 'admin'].includes(role);
    case 'administrer':
      return role === 'admin';
    case 'ecrire_forum':
      return role !== 'visiteur';
    default:
      return false;
  }
}

// Parseur GPX réel (OsmAnd / traces GPS)
export function parseGpxString(xmlText: string): [number, number][] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const trkpts = Array.from(doc.querySelectorAll('trkpt, rtept, wpt'));
  const coords: [number, number][] = [];
  for (const pt of trkpts) {
    const lat = parseFloat(pt.getAttribute('lat') || '');
    const lon = parseFloat(pt.getAttribute('lon') || '');
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      coords.push([lat, lon]);
    }
  }
  return coords;
}

// Export Excel (.xlsx) réel multi-onglets au format cahier des charges (Section 7.7)
export function exportSiteToExcel(
  site: Site,
  ouvrages: Ouvrage[],
  releves: Releve[],
  startDate?: string,
  endDate?: string
) {
  const wb = XLSX.utils.book_new();
  const filteredReleves = releves
    .filter((r) => r.siteId === site.id && (r.statut === 'valide' || r.statut === 'corrige'))
    .filter((r) => (!startDate || r.dateReleve >= startDate) && (!endDate || r.dateReleve <= endDate))
    .sort((a, b) => a.dateReleve.localeCompare(b.dateReleve));

  const sortedOuvrages = [...ouvrages]
    .filter((o) => o.siteId === site.id)
    .sort((a, b) => a.rangOuestEst - b.rangOuestEst);

  // Onglet 1 : Profil du site (Ouest -> Est)
  const profileRows: Record<string, string | number>[] = filteredReleves.map((rel) => {
    const row: Record<string, string | number> = {
      Date_Releve: rel.dateReleve,
      Statut: rel.statut,
      Moyenne_Site_cm: calcHauteurMoyenneSite(rel) ?? '',
    };
    for (const ov of sortedOuvrages) {
      const m = rel.mesures.find((x) => x.ouvrageId === ov.id);
      row[`Epi_${ov.numero}_Moy_cm`] = calcHauteurMoyenneEpi(m) ?? '';
    }
    return row;
  });

  const wsProfile = XLSX.utils.json_to_sheet(
    profileRows.length > 0 ? profileRows : [{ Info: 'Aucun relevé validé sur la période' }]
  );
  XLSX.utils.book_append_sheet(wb, wsProfile, 'Profil du site');

  // Un onglet par épi avec les 7 piquets (Le long de l'épi: 1,2,3 | Le long de la plage: 4,5,2,6,7)
  for (const ov of sortedOuvrages) {
    const rows = filteredReleves.map((rel) => {
      const m = rel.mesures.find((x) => x.ouvrageId === ov.id);
      const getVal = (p: number) => {
        const item = m?.piquets.find((x) => x.piquet === p);
        return item && item.valeurCm !== null ? item.valeurCm : '';
      };
      return {
        Date: rel.dateReleve,
        'Piquet_1 (Terre)': getVal(1),
        'Piquet_2 (Centre)': getVal(2),
        'Piquet_3 (Mer)': getVal(3),
        'Piquet_4 (Ouest 20m)': getVal(4),
        'Piquet_5 (Ouest)': getVal(5),
        'Piquet_6 (Est)': getVal(6),
        'Piquet_7 (Est 20m)': getVal(7),
        'Moyenne_cm': calcHauteurMoyenneEpi(m) ?? '',
        'Completude_%': calcTauxCompletude(m),
        Commentaire: m?.commentaire || '',
      };
    });
    const ws = XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ Info: `Aucune mesure pour Épi ${ov.numero}` }]
    );
    XLSX.utils.book_append_sheet(wb, ws, `Epi ${ov.numero}`.slice(0, 31));
  }

  const filename = `GIZC_${site.id}_${startDate || 'debut'}_${endDate || 'actuel'}.xlsx`;
  XLSX.writeFile(wb, filename);
}

// Export CSV brut pour les scientifiques (Section 7.7)
export function exportSiteToCsv(
  site: Site,
  ouvrages: Ouvrage[],
  releves: Releve[],
  startDate?: string,
  endDate?: string
) {
  const filteredReleves = releves
    .filter((r) => r.siteId === site.id && (r.statut === 'valide' || r.statut === 'corrige'))
    .filter((r) => (!startDate || r.dateReleve >= startDate) && (!endDate || r.dateReleve <= endDate))
    .sort((a, b) => a.dateReleve.localeCompare(b.dateReleve));

  const header = [
    'site_id',
    'site_nom',
    'date_releve',
    'statut',
    'saisi_par',
    'valide_par',
    'epi_numero',
    'rang_ouest_est',
    'piquet_1',
    'piquet_2',
    'piquet_3',
    'piquet_4',
    'piquet_5',
    'piquet_6',
    'piquet_7',
    'moyenne_cm',
    'commentaire',
  ];

  const lines: string[] = [header.join(';')];
  for (const rel of filteredReleves) {
    for (const m of rel.mesures) {
      const ov = ouvrages.find((o) => o.id === m.ouvrageId);
      const vals = [1, 2, 3, 4, 5, 6, 7].map((p) => {
        const val = m.piquets.find((x) => x.piquet === p)?.valeurCm;
        return val !== null && val !== undefined ? String(val) : '';
      });
      const row = [
        site.id,
        `"${site.nom}"`,
        rel.dateReleve,
        rel.statut,
        `"${rel.saisiPar}"`,
        `"${rel.validePar || ''}"`,
        ov?.numero ?? '',
        ov?.rangOuestEst ?? '',
        ...vals,
        calcHauteurMoyenneEpi(m) ?? '',
        `"${(m.commentaire || '').replace(/"/g, '""')}"`,
      ];
      lines.push(row.join(';'));
    }
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GIZC_${site.id}_donnees_brutes.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
