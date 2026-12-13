import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckSquare,
  Download,
  FileSpreadsheet,
  History,
  Info,
  Layers,
  MapPin,
  Square,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { useGizc } from '../context/GizcContext';
import { PiquetsDiagram } from '../components/PiquetsDiagram';
import {
  calcHauteurMoyenneEpi,
  calcHauteurMoyenneSite,
  calcTauxCompletude,
  canRolePerform,
  exportSiteToCsv,
  exportSiteToExcel,
} from '../utils/calculations';

const CURVE_COLORS = ['#0284c7', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#ec4899'];

export const SitesPage: React.FC = () => {
  const { siteId } = useParams();
  const navigate = useNavigate();
  const { sites, ouvrages, releves, events, photos, weather, role } = useGizc();

  const currentSite = sites.find((s) => s.id === siteId) || sites[0];
  const siteEpis = useMemo(
    () =>
      ouvrages
        .filter((o) => o.siteId === currentSite.id)
        .sort((a, b) => a.rangOuestEst - b.rangOuestEst),
    [ouvrages, currentSite.id]
  );

  const siteReleves = useMemo(
    () =>
      releves
        .filter(
          (r) =>
            r.siteId === currentSite.id &&
            (r.statut === 'valide' || r.statut === 'corrige')
        )
        .sort((a, b) => a.dateReleve.localeCompare(b.dateReleve)),
    [releves, currentSite.id]
  );

  const [selectedEpiId, setSelectedEpiId] = useState<string>(siteEpis[0]?.id || '');
  const activeEpi = siteEpis.find((e) => e.id === selectedEpiId) || siteEpis[0];

  // Date checkboxes for avoiding chart overload (Section 5.4)
  const [checkedDates, setCheckedDates] = useState<string[]>(() =>
    siteReleves.slice(-4).map((r) => r.dateReleve)
  );

  // Sync checked dates when switching site
  React.useEffect(() => {
    setSelectedEpiId(siteEpis[0]?.id || '');
    setCheckedDates(siteReleves.slice(-4).map((r) => r.dateReleve));
  }, [currentSite.id, siteEpis.length, siteReleves.length]);

  const [exportStart, setExportStart] = useState('2018-01-01');
  const [exportEnd, setExportEnd] = useState('2026-12-31');
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; titre: string; auteur: string; date: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'graphiques' | 'ouvrages' | 'meteo_events' | 'photos'>('graphiques');

  const toggleDate = (d: string) => {
    setCheckedDates((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const selectedDates = siteReleves
    .map((r) => r.dateReleve)
    .filter((d) => checkedDates.includes(d));

  const latestReleve = siteReleves[siteReleves.length - 1];
  const prevReleve = siteReleves[siteReleves.length - 2];
  const firstReleve = siteReleves[0];

  const activeMesureLatest = latestReleve?.mesures.find((m) => m.ouvrageId === activeEpi?.id);
  const activeMesurePrev = prevReleve?.mesures.find((m) => m.ouvrageId === activeEpi?.id);
  const activeMesureFirst = firstReleve?.mesures.find((m) => m.ouvrageId === activeEpi?.id);

  // Indicators (Section 5.5)
  const moySiteNow = calcHauteurMoyenneSite(latestReleve);
  const moySitePrev = calcHauteurMoyenneSite(prevReleve);
  const varSite =
    moySiteNow !== null && moySitePrev !== null
      ? Math.round((moySiteNow - moySitePrev) * 10) / 10
      : null;

  const moyEpiNow = calcHauteurMoyenneEpi(activeMesureLatest);
  const moyEpiFirst = calcHauteurMoyenneEpi(activeMesureFirst);
  const cumulEpi =
    moyEpiNow !== null && moyEpiFirst !== null
      ? Math.round((moyEpiNow - moyEpiFirst) * 10) / 10
      : moyEpiNow;
  const completude = calcTauxCompletude(activeMesureLatest);

  // Chart 1: Le long de l'épi (Piquets 1, 2, 3)
  const chartAlongEpi = ([1, 2, 3] as const).map((p) => {
    const row: Record<string, string | number | null> = {
      label: p === 1 ? 'Piquet 1 (Terre)' : p === 2 ? 'Piquet 2 (Centre)' : 'Piquet 3 (Mer)',
    };
    for (const rel of siteReleves) {
      if (!checkedDates.includes(rel.dateReleve)) continue;
      const m = rel.mesures.find((x) => x.ouvrageId === activeEpi?.id);
      row[rel.dateReleve] = m?.piquets.find((pk) => pk.piquet === p)?.valeurCm ?? null;
    }
    return row;
  });

  // Chart 2: Le long de la plage (Piquets 4, 5, 2, 6, 7)
  const chartAlongBeach = ([4, 5, 2, 6, 7] as const).map((p) => {
    const row: Record<string, string | number | null> = {
      label: `P.${p}${p === 4 ? ' (O)' : p === 2 ? ' (C)' : p === 7 ? ' (E)' : ''}`,
    };
    for (const rel of siteReleves) {
      if (!checkedDates.includes(rel.dateReleve)) continue;
      const m = rel.mesures.find((x) => x.ouvrageId === activeEpi?.id);
      row[rel.dateReleve] = m?.piquets.find((pk) => pk.piquet === p)?.valeurCm ?? null;
    }
    return row;
  });

  // Chart 3: Profil complet du site d'Ouest en Est (tous les épis, piquets 4-5-2-6-7)
  const chartSiteProfile = useMemo(() => {
    const points: Record<string, string | number | null>[] = [];
    for (const ov of siteEpis) {
      for (const p of [4, 5, 2, 6, 7] as const) {
        const row: Record<string, string | number | null> = {
          label: `É${ov.numero}·P${p}`,
        };
        for (const rel of siteReleves) {
          if (!checkedDates.includes(rel.dateReleve)) continue;
          const m = rel.mesures.find((x) => x.ouvrageId === ov.id);
          row[rel.dateReleve] = m?.piquets.find((pk) => pk.piquet === p)?.valeurCm ?? null;
        }
        points.push(row);
      }
    }
    return points;
  }, [siteEpis, siteReleves, checkedDates]);

  // Chart 4: Évolution dans le temps (hauteur moyenne du site)
  const chartTimeEvolution = siteReleves.map((rel) => {
    const row: Record<string, string | number | null> = {
      date: rel.dateReleve,
      'Moyenne Site': calcHauteurMoyenneSite(rel),
    };
    if (activeEpi) {
      const m = rel.mesures.find((x) => x.ouvrageId === activeEpi.id);
      row[`Épi ${activeEpi.numero}`] = calcHauteurMoyenneEpi(m);
    }
    return row;
  });

  const canDownload = canRolePerform(role, 'telecharger_donnees');
  const siteEvents = events.filter((e) => e.siteId === currentSite.id);
  const sitePhotos = photos.filter((p) => p.siteId === currentSite.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Site Switcher & Hero Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
              {currentSite.type === 'intervention' ? "Site d'intervention" : 'Site sensible (observation)'}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 capitalize">
              État : {currentSite.avancement.replace('_', ' ')}
            </span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              {currentSite.commune} ({currentSite.region}, {currentSite.pays})
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {currentSite.nom}
          </h1>
          <p className="max-w-3xl text-sm text-slate-600 leading-relaxed">{currentSite.description}</p>
        </div>

        <div className="shrink-0 space-y-2 min-w-[250px]">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Changer de site
          </label>
          <select
            value={currentSite.id}
            onChange={(e) => navigate(`/sites/${e.target.value}`)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-500 focus:outline-none"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Physical Characteristics & Calculated KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs text-slate-500">Hauteur moyenne site</div>
          <div className="mt-1 font-mono-num text-2xl font-extrabold text-teal-700">
            {moySiteNow !== null ? `+${moySiteNow} cm` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {varSite !== null ? `${varSite >= 0 ? '+' : ''}${varSite} cm vs relevé préc.` : 'Section 5.5'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs text-slate-500">Épis / Littoral suivi</div>
          <div className="mt-1 font-mono-num text-2xl font-extrabold text-slate-900">
            {siteEpis.length} épis
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {currentSite.longueurLittoralM || '—'} m • Estran {currentSite.largeurEstranM || '—'} m
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs text-slate-500">Cumul épi sélectionné</div>
          <div className="mt-1 font-mono-num text-2xl font-extrabold text-amber-600">
            {cumulEpi !== null ? `+${cumulEpi} cm` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {activeEpi ? activeEpi.nom : 'Aucun ouvrage'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs text-slate-500">Taux de complétude</div>
          <div className="mt-1 font-mono-num text-2xl font-extrabold text-sky-700">
            {siteEpis.length > 0 ? `${completude}%` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">Piquets saisis / 7</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs col-span-2 md:col-span-1">
          <div className="text-xs text-slate-500">Géomorphologie</div>
          <div className="mt-1 text-sm font-bold text-slate-900 capitalize">
            {currentSite.sediment?.replace('_', ' ') || 'Sable fin'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400 capitalize">
            Estran {currentSite.formeEstran?.replace('_', ' ')} • Pente {currentSite.pente}
          </div>
        </div>
      </div>

      {/* Exports & Sub-tabs */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'graphiques', label: '7 Piquets & 4 Graphiques', icon: Layers },
            { id: 'ouvrages', label: `Historique des ouvrages (${siteEpis.length})`, icon: History },
            { id: 'meteo_events', label: `Météo IRD & Événements (${siteEvents.length})`, icon: Wind },
            { id: 'photos', label: `Photos Sol & Drone (${sitePhotos.length})`, icon: Camera },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Period Filter + Real Excel / CSV Export (Section 7.7) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="w-3.5 h-3.5" />
            <input
              type="date"
              value={exportStart}
              onChange={(e) => setExportStart(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
            />
            <span>→</span>
            <input
              type="date"
              value={exportEnd}
              onChange={(e) => setExportEnd(e.target.value)}
              className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
            />
          </div>

          <button
            disabled={!canDownload}
            onClick={() => exportSiteToExcel(currentSite, ouvrages, releves, exportStart, exportEnd)}
            title={
              canDownload
                ? 'Télécharger le classeur Excel multi-onglets (1 feuille par épi + profil site)'
                : 'Réservé aux rôles Responsable, Valideur, Partenaire, Scientifique ou Admin'
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              canDownload
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer shadow-2xs'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            disabled={!canDownload}
            onClick={() => exportSiteToCsv(currentSite, ouvrages, releves, exportStart, exportEnd)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
              canDownload
                ? 'bg-sky-600 text-white hover:bg-sky-700 cursor-pointer shadow-2xs'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV brut</span>
          </button>
        </div>
      </div>

      {/* TAB 1: 7 Piquets & 4 Graphiques */}
      {activeTab === 'graphiques' && (
        <div className="space-y-6">
          {siteEpis.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <Info className="mx-auto h-10 w-10 text-sky-500" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Site sensible suivi par observation (sans ouvrage)
              </h3>
              <p className="mx-auto max-w-lg text-sm text-slate-600">
                Conformément à la section 3, les mesures aux 7 piquets s&apos;appliquent dès qu&apos;un site devient un site d&apos;intervention équipé d&apos;épis perméables. Consultez la carte des traces .gpx ou les événements ci-dessus.
              </p>
            </div>
          ) : (
            <>
              {/* Selector: Épi + Date checkboxes */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Schéma des 7 piquets — Dernier relevé validé
                    </h2>
                    {latestReleve?.statut === 'corrige' && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Mesure corrigée tracée
                      </span>
                    )}
                  </div>

                  {/* Epis selector pills ordered West -> East */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                      Ordre géographique Ouest → Est :
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {siteEpis.map((ov) => (
                        <button
                          key={ov.id}
                          onClick={() => setSelectedEpiId(ov.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                            activeEpi?.id === ov.id
                              ? 'bg-teal-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          Épi {ov.numero}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeMesureLatest && (
                    <PiquetsDiagram values={activeMesureLatest.piquets} />
                  )}

                  {activeMesureLatest?.commentaire && (
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <b>Commentaire terrain :</b> « {activeMesureLatest.commentaire} »
                    </div>
                  )}
                </div>

                {/* Date Checkboxes & Chart 1 + Chart 2 */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Interactive Date Filter (Section 5.4: cocher/décocher les dates) */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Dates affichées sur les courbes (cocher / décocher)
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {selectedDates.length} / {siteReleves.length} sélectionnées
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {siteReleves.map((r, i) => {
                        const checked = checkedDates.includes(r.dateReleve);
                        return (
                          <button
                            key={r.id}
                            onClick={() => toggleDate(r.dateReleve)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                              checked
                                ? 'border-slate-300 bg-slate-50 text-slate-900'
                                : 'border-slate-100 bg-white text-slate-400'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-teal-600" />
                            ) : (
                              <Square className="w-3.5 h-3.5" />
                            )}
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: CURVE_COLORS[i % CURVE_COLORS.length] }}
                            />
                            <span className="font-mono-num">{r.dateReleve}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chart 1 & Chart 2 side by side */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                      <h3 className="font-display text-sm font-bold text-slate-900 mb-3">
                        1. Le long de l&apos;épi (Piquets 1, 2, 3)
                      </h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartAlongEpi}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                            <YAxis unit=" cm" tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '10px' }} />
                            {selectedDates.map((d, idx) => (
                              <Line
                                key={d}
                                type="monotone"
                                dataKey={d}
                                stroke={CURVE_COLORS[idx % CURVE_COLORS.length]}
                                strokeWidth={2.5}
                                dot={{ r: 3.5 }}
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                      <h3 className="font-display text-sm font-bold text-slate-900 mb-3">
                        2. Le long de la plage (Piquets 4, 5, 2, 6, 7)
                      </h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartAlongBeach}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                            <YAxis unit=" cm" tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '10px' }} />
                            {selectedDates.map((d, idx) => (
                              <Line
                                key={d}
                                type="monotone"
                                dataKey={d}
                                stroke={CURVE_COLORS[idx % CURVE_COLORS.length]}
                                strokeWidth={2.5}
                                dot={{ r: 3.5 }}
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart 3: Profil complet du site Ouest -> Est */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      3. Profil complet du site d&apos;Ouest en Est (Piquets 4-5-2-6-7 de chaque épi)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Reproduit la vue d&apos;ensemble de la Figure 3 : à Diogué, de l&apos;épi n° 8 (Ouest) jusqu&apos;à l&apos;épi n° 1 (Est).
                    </p>
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartSiteProfile}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 9 }} interval={1} />
                      <YAxis unit=" cm" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {selectedDates.map((d, idx) => (
                        <Line
                          key={d}
                          type="monotone"
                          dataKey={d}
                          stroke={CURVE_COLORS[idx % CURVE_COLORS.length]}
                          strokeWidth={2.2}
                          dot={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: Évolution dans le temps */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-display text-base font-bold text-slate-900 mb-1">
                  4. Évolution de la hauteur moyenne dans le temps (Site vs {activeEpi?.nom})
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Hauteur cumulée moyenne en cm depuis la pose des piquets repères.
                </p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartTimeEvolution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis unit=" cm" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="Moyenne Site"
                        stroke="#0f766e"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                      {activeEpi && (
                        <Line
                          type="monotone"
                          dataKey={`Épi ${activeEpi.numero}`}
                          stroke="#f59e0b"
                          strokeWidth={2.5}
                          strokeDasharray="5 3"
                          dot={{ r: 3.5 }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Historique des ouvrages */}
      {activeTab === 'ouvrages' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {siteEpis.map((ov) => (
            <motion.div
              key={ov.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600">
                    Rang O→E #{ov.rangOuestEst} • {ov.categorie}
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900">{ov.nom}</h3>
                  <p className="text-xs text-slate-500">
                    Posé le {ov.datePose} {ov.dateEstimee ? '(date estimée)' : ''} • Longueur actuelle :{' '}
                    <b>{ov.longueurM} m</b>
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    ov.statut === 'allonge'
                      ? 'bg-amber-100 text-amber-800'
                      : ov.statut === 'supprime'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {ov.statut}
                </span>
              </div>

              <div className="border-l-2 border-teal-200 pl-4 space-y-3">
                {ov.modifications.map((mod) => (
                  <div key={mod.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-teal-600 ring-4 ring-white" />
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span className="capitalize">
                        {mod.type} {mod.longueurAjouteeM ? `(+${mod.longueurAjouteeM} m)` : ''}
                      </span>
                      <span className="font-mono-num text-slate-500">{mod.date}</span>
                    </div>
                    <p className="mt-0.5 text-slate-600">{mod.description}</p>
                    <p className="text-[11px] text-slate-400">Par : {mod.acteur}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* TAB 3: Météo IRD & Événements / Entretiens */}
      {activeTab === 'meteo_events' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Frise Météo — Vent (Station IRD Diembering)
                </h3>
                <p className="text-xs text-slate-500">
                  {currentSite.stationMeteo || 'Données météo publiques associées'}
                </p>
              </div>
              <Wind className="w-5 h-5 text-sky-600" />
            </div>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weather}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis unit=" km/h" tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="ventVitesseKmh" name="Vent moyen (km/h)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ventRafalesKmh" name="Rafales (km/h)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Frise des entretiens, anomalies et événements
            </h3>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {siteEvents.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun événement signalé sur ce site.</p>
              ) : (
                siteEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                        {ev.kind === 'anomalie' ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                        ) : (
                          <Wrench className="w-3.5 h-3.5 text-teal-600" />
                        )}
                        {ev.titre}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-500">{ev.date}</span>
                    </div>
                    <p className="text-slate-600">{ev.description}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Auteur : {ev.auteur}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200 capitalize">
                        {ev.statut.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Galerie Photos Sol & Drone */}
      {activeTab === 'photos' && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sitePhotos.map((ph) => (
            <div
              key={ph.id}
              onClick={() => setLightboxPhoto(ph)}
              className="group cursor-pointer overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm hover:shadow-xl transition-all"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={ph.url}
                  alt={ph.titre}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold uppercase text-white backdrop-blur-sm">
                  {ph.type === 'drone' ? 'Vue Drone' : 'Photo au sol'}
                </span>
              </div>
              <div className="p-4">
                <h4 className="font-display text-sm font-bold text-slate-900">{ph.titre}</h4>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                  <span>Auteur : {ph.auteur}</span>
                  <span className="font-mono-num">{ph.date}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <button
              onClick={() => setLightboxPhoto(null)}
              className="absolute right-3 top-3 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={lightboxPhoto.url} alt={lightboxPhoto.titre} className="max-h-[70vh] w-full object-cover" />
            <div className="p-5 flex items-center justify-between">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">{lightboxPhoto.titre}</h4>
                <p className="text-xs text-slate-500">Auteur : {lightboxPhoto.auteur} • {lightboxPhoto.date}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
