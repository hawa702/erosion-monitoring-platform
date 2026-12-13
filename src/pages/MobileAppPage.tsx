import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudOff,
  Compass,
  Navigation,
  RefreshCw,
  Send,
  Smartphone,
  Upload,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { useErosmon } from '../context/ErosmonContext';
import { PiquetsDiagram } from '../components/PiquetsDiagram';
import { EmptyReason, PiquetReading, Releve } from '../types/erosmon';
import { canRolePerform, checkVraisemblance } from '../utils/calculations';

const DEFAULT_PIQUETS: PiquetReading[] = [1, 2, 3, 4, 5, 6, 7].map((p) => ({
  piquet: p as 1 | 2 | 3 | 4 | 5 | 6 | 7,
  valeurCm: 15,
}));

export const MobileAppPage: React.FC = () => {
  const {
    sites,
    ouvrages,
    releves,
    isOffline,
    setIsOffline,
    submitReleve,
    syncOfflineQueue,
    addEvent,
    addTrace,
    role,
  } = useErosmon();

  const [siteId, setSiteId] = useState('demo-a');
  const siteEpis = useMemo(
    () => ouvrages.filter((o) => o.siteId === siteId).sort((a, b) => a.rangOuestEst - b.rangOuestEst),
    [ouvrages, siteId]
  );

  const [epiIndex, setEpiIndex] = useState(0);
  const currentEpi = siteEpis[epiIndex] || siteEpis[0];

  const [dateReleve, setDateReleve] = useState(new Date().toISOString().slice(0, 10));
  const [selectedPiquet, setSelectedPiquet] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);
  const [piquetsMap, setPiquetsMap] = useState<Record<string, PiquetReading[]>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, string>>({});
  const [mobileTab, setMobileTab] = useState<'piquets' | 'entretien' | 'osmand'>('piquets');
  const [vraisemblanceConfirm, setVraisemblanceConfirm] = useState<string[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Entretien / Anomalie state
  const [evKind, setEvKind] = useState<'entretien' | 'anomalie' | 'evenement'>('entretien');
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evStatus, setEvStatus] = useState<'effectue' | 'non_terminee' | 'ouverte'>('effectue');
  const [photoCompressed, setPhotoCompressed] = useState(false);

  const currentReadings = currentEpi
    ? piquetsMap[currentEpi.id] || DEFAULT_PIQUETS
    : DEFAULT_PIQUETS;

  const updatePiquetValue = (
    p: 1 | 2 | 3 | 4 | 5 | 6 | 7,
    val: number | null,
    motifVide?: EmptyReason
  ) => {
    if (!currentEpi) return;
    const next = currentReadings.map((item) =>
      item.piquet === p ? { ...item, valeurCm: val, motifVide } : item
    );
    setPiquetsMap((prev) => ({ ...prev, [currentEpi.id]: next }));
  };

  const activeReading = currentReadings.find((r) => r.piquet === selectedPiquet);

  const offlineQueue = releves.filter((r) => r.statut === 'brouillon' || r.offlineQueued);
  const canEnterMeasures = canRolePerform(role, 'saisir_mesures');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const getPreviousMesure = (ouvrageId: string) => {
    const valid = releves
      .filter((r) => r.siteId === siteId && (r.statut === 'valide' || r.statut === 'corrige'))
      .sort((a, b) => b.dateReleve.localeCompare(a.dateReleve));
    return valid[0]?.mesures.find((m) => m.ouvrageId === ouvrageId);
  };

  const handleSubmitReleve = (forceConfirm = false) => {
    if (!currentEpi) return;
    const prevM = getPreviousMesure(currentEpi.id);
    const check = checkVraisemblance(currentReadings, prevM);

    if (check.flagged && !forceConfirm) {
      setVraisemblanceConfirm(check.reasons);
      return;
    }

    const newRel: Releve = {
      id: `rel-mob-${Date.now()}`,
      siteId,
      dateReleve,
      dateSaisie: new Date().toISOString().slice(0, 10),
      saisiPar: 'M. Démo (EROSMON Terrain Android)',
      statut: isOffline ? 'brouillon' : 'soumis',
      offlineQueued: isOffline,
      mesures: [
        {
          ouvrageId: currentEpi.id,
          piquets: currentReadings,
          commentaire: commentsMap[currentEpi.id] || undefined,
          flagVraisemblance: check.flagged,
          flagRaison: check.reasons.join(' '),
        },
      ],
    };

    submitReleve(newRel);
    setVraisemblanceConfirm(null);
    showToast(
      isOffline
        ? 'Enregistré hors connexion (Brouillon local). Partira automatiquement au retour du réseau.'
        : 'Relevé soumis ! Le valideur a été notifié.'
    );
  };

  const handleSync = () => {
    if (isOffline) {
      setIsOffline(false);
    }
    const count = syncOfflineQueue();
    showToast(
      count > 0
        ? `${count} relevé(s) synchronisé(s) avec le serveur !`
        : 'Aucune donnée en attente de synchronisation.'
    );
  };

  const handleSendFieldEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle) return;
    addEvent({
      id: `ev-mob-${Date.now()}`,
      siteId,
      ouvrageId: currentEpi?.id,
      kind: evKind,
      date: dateReleve,
      auteur: 'Agent terrain (Android)',
      titre: evTitle,
      description: evDesc || 'Saisie mobile depuis EROSMON Terrain.',
      statut: evKind === 'anomalie' ? 'ouverte' : evStatus,
      photoUrl: photoCompressed ? '/images/epi-permeable.jpg' : undefined,
    });
    setEvTitle('');
    setEvDesc('');
    setPhotoCompressed(false);
    showToast('Saisie terrain enregistrée et rattachée à l’ouvrage !');
  };

  const handleOsmAndShare = () => {
    const site = sites.find((s) => s.id === siteId);
    if (!site) return;
    addTrace({
      id: `trace-osmand-${Date.now()}`,
      siteId,
      date: dateReleve,
      label: `Partage OsmAnd (${dateReleve})`,
      color: '#06b6d4',
      auteur: 'M. Démo (OsmAnd → EROSMON)',
      source: 'OsmAnd',
      statut: 'valide',
      coordinates: [
        [site.lat - 0.0005, site.lng - 0.0015],
        [site.lat - 0.0001, site.lng - 0.0002],
        [site.lat + 0.0004, site.lng + 0.0014],
      ],
    });
    showToast('Trace .gpx reçue depuis OsmAnd et publiée sur la carte SIG !');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Documentation & Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Application Mobile Android (Section 7.3 &amp; 9)
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              EROSMON Terrain — Mode Hors Connexion
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Conçue pour les téléphones Android d&apos;entrée de gamme sur les plages de Région Sud : gros boutons en français, schéma visuel des 7 piquets, compression photo automatique et file de synchronisation locale.
            </p>
          </div>

          {/* Offline Simulator Box */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {isOffline ? (
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                    <WifiOff className="w-5 h-5" />
                  </div>
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                    <Wifi className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {isOffline ? 'Mode Hors Connexion activé' : 'Connecté au réseau'}
                  </div>
                  <div className="text-xs text-slate-500">
                    {offlineQueue.length} relevé(s) en file locale
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsOffline(!isOffline)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  isOffline
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
              >
                {isOffline ? 'Rétablir réseau' : 'Couper réseau'}
              </button>
            </div>

            {offlineQueue.length > 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
                <span>
                  <b>{offlineQueue.length} brouillon(s)</b> stockés sur le téléphone.
                </span>
                <button
                  onClick={handleSync}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Synchroniser
                </button>
              </div>
            )}
          </div>

          {/* Checklist of Mobile Rules */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 text-xs text-slate-600">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Règles métier intégrées dans cet écran
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  <b>Valeur vide ≠ 0 :</b> choisir un motif (un piquet signalé <i>disparu</i> déclenche automatiquement une anomalie pour l&apos;agent d&apos;entretien).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  <b>Contrôle de vraisemblance :</b> alerte et confirmation si écart &gt; 40 cm avec le relevé précédent ou valeur hors ±100 cm.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  <b>Partage OsmAnd :</b> envoi direct d&apos;une trace <code className="bg-slate-100 px-1 rounded">.gpx</code> sans chercher le fichier dans Android.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Realistic Android Phone Simulator */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="relative w-full max-w-[430px] rounded-[3rem] border-[10px] border-slate-900 bg-slate-900 p-2 shadow-2xl">
            {/* Speaker / Notch */}
            <div className="mx-auto mb-2 h-5 w-32 rounded-full bg-slate-800 flex items-center justify-center gap-2">
              <span className="h-2 w-2 rounded-full bg-slate-600" />
              <span className="h-1.5 w-12 rounded-full bg-slate-700" />
            </div>

            {/* Android Screen */}
            <div className="relative overflow-hidden rounded-[2.2rem] bg-slate-50 min-h-[670px] flex flex-col">
              {/* Mobile Top App Bar */}
              <div className="bg-gradient-to-r from-teal-700 to-sky-800 px-4 py-3 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-amber-300" />
                    <span className="font-display text-sm font-bold">EROSMON Terrain</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isOffline ? 'bg-rose-500 text-white' : 'bg-emerald-400/20 text-emerald-100'
                    }`}
                  >
                    {isOffline ? <CloudOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
                    {isOffline ? 'Hors-ligne' : 'Synchro OK'}
                  </span>
                </div>

                {/* Site & Date Row */}
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <select
                    value={siteId}
                    onChange={(e) => {
                      setSiteId(e.target.value);
                      setEpiIndex(0);
                    }}
                    className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm focus:outline-none"
                  >
                    {sites.map((s) => (
                      <option key={s.id} value={s.id} className="text-slate-900">
                        {s.nom}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={dateReleve}
                    onChange={(e) => setDateReleve(e.target.value)}
                    className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Toast notification inside phone */}
              <AnimatePresence>
                {toast && (
                  <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="mx-3 mt-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white shadow-lg"
                  >
                    {toast}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Mobile Body */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {/* Mobile Sub-tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1 text-[11px] font-bold">
                  <button
                    onClick={() => setMobileTab('piquets')}
                    className={`rounded-xl py-2 transition-all cursor-pointer ${
                      mobileTab === 'piquets' ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    7 Piquets
                  </button>
                  <button
                    onClick={() => setMobileTab('entretien')}
                    className={`rounded-xl py-2 transition-all cursor-pointer ${
                      mobileTab === 'entretien' ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Entretien / Anom.
                  </button>
                  <button
                    onClick={() => setMobileTab('osmand')}
                    className={`rounded-xl py-2 transition-all cursor-pointer ${
                      mobileTab === 'osmand' ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    OsmAnd .GPX
                  </button>
                </div>

                {mobileTab === 'piquets' && (
                  <>
                    {siteEpis.length === 0 ? (
                      <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-500">
                        Ce site sensible ne comporte pas d&apos;épi. Utilisez l&apos;onglet <b>OsmAnd .GPX</b> ou <b>Entretien / Anom.</b>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Épi Switcher with Remaining Counter */}
                        <div className="flex items-center justify-between rounded-2xl bg-white p-2.5 shadow-2xs border border-slate-200">
                          <button
                            disabled={epiIndex === 0}
                            onClick={() => setEpiIndex((i) => Math.max(0, i - 1))}
                            className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                          >
                            ← Préc.
                          </button>
                          <div className="text-center">
                            <div className="font-display text-sm font-extrabold text-slate-900">
                              {currentEpi?.nom}
                            </div>
                            <div className="text-[10px] font-semibold text-teal-700">
                              Épi {epiIndex + 1} sur {siteEpis.length} ({siteEpis.length - epiIndex - 1} restant(s))
                            </div>
                          </div>
                          <button
                            disabled={epiIndex >= siteEpis.length - 1}
                            onClick={() => setEpiIndex((i) => Math.min(siteEpis.length - 1, i + 1))}
                            className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                          >
                            Suiv. →
                          </button>
                        </div>

                        {/* Interactive 7 Piquets Diagram */}
                        <PiquetsDiagram
                          values={currentReadings}
                          interactive
                          compact
                          selectedPiquet={selectedPiquet}
                          onSelectPiquet={setSelectedPiquet}
                        />

                        {/* Big Touch Input for Selected Piquet */}
                        <div className="rounded-2xl border border-teal-200 bg-white p-3.5 shadow-2xs space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">
                              Piquet sélectionné : n° {selectedPiquet}
                            </span>
                            <button
                              onClick={() =>
                                updatePiquetValue(
                                  selectedPiquet,
                                  activeReading?.valeurCm === null ? 10 : null,
                                  activeReading?.valeurCm === null ? undefined : 'piquet_disparu'
                                )
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                activeReading?.valeurCm === null
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {activeReading?.valeurCm === null ? 'Rétablir mesure' : 'Laisser vide'}
                            </button>
                          </div>

                          {activeReading?.valeurCm !== null && activeReading?.valeurCm !== undefined ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  updatePiquetValue(selectedPiquet, (activeReading.valeurCm || 0) - 5)
                                }
                                className="h-11 w-14 rounded-xl bg-slate-100 text-base font-extrabold text-slate-800 active:scale-95 cursor-pointer"
                              >
                                -5
                              </button>
                              <input
                                type="number"
                                value={activeReading.valeurCm}
                                onChange={(e) =>
                                  updatePiquetValue(selectedPiquet, parseInt(e.target.value || '0', 10))
                                }
                                className="h-11 flex-1 rounded-xl border-2 border-teal-500 text-center font-mono-num text-lg font-extrabold text-slate-900 focus:outline-none"
                              />
                              <button
                                onClick={() =>
                                  updatePiquetValue(selectedPiquet, (activeReading.valeurCm || 0) + 5)
                                }
                                className="h-11 w-14 rounded-xl bg-teal-50 text-base font-extrabold text-teal-800 active:scale-95 cursor-pointer"
                              >
                                +5
                              </button>
                            </div>
                          ) : (
                            <select
                              value={activeReading?.motifVide || 'piquet_disparu'}
                              onChange={(e) =>
                                updatePiquetValue(selectedPiquet, null, e.target.value as EmptyReason)
                              }
                              className="w-full rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
                            >
                              <option value="piquet_disparu">Motif : Piquet disparu (déclenche anomalie)</option>
                              <option value="piquet_inaccessible">Motif : Piquet inaccessible (marée)</option>
                              <option value="non_mesure">Motif : Non mesuré</option>
                            </select>
                          )}

                          <input
                            value={commentsMap[currentEpi?.id || ''] || ''}
                            onChange={(e) =>
                              currentEpi &&
                              setCommentsMap((prev) => ({ ...prev, [currentEpi.id]: e.target.value }))
                            }
                            placeholder="Commentaire sur cet épi (ex. manque feuilles...)"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                          />
                        </div>

                        {!canEnterMeasures && (
                          <div className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800 border border-amber-200">
                            Astuce : basculez votre rôle en <b>Chargé de mesure</b> ou <b>Valideur</b> dans la barre du haut (ou testez quand même en démonstration).
                          </div>
                        )}

                        <button
                          onClick={() => handleSubmitReleve(false)}
                          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-700 py-3.5 text-sm font-bold text-white shadow-lg active:scale-[0.99] cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>
                            {isOffline ? 'Enregistrer hors connexion' : 'Soumettre le relevé au valideur'}
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {mobileTab === 'entretien' && (
                  <form onSubmit={handleSendFieldEvent} className="space-y-3 rounded-2xl bg-white p-4 border border-slate-200">
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                      {[
                        { id: 'entretien', label: 'Entretien' },
                        { id: 'anomalie', label: 'Anomalie' },
                        { id: 'evenement', label: 'Événement' },
                      ].map((k) => (
                        <button
                          type="button"
                          key={k.id}
                          onClick={() => setEvKind(k.id as typeof evKind)}
                          className={`rounded-xl py-2 cursor-pointer ${
                            evKind === k.id ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {k.label}
                        </button>
                      ))}
                    </div>

                    <input
                      required
                      value={evTitle}
                      onChange={(e) => setEvTitle(e.target.value)}
                      placeholder="Titre (ex. Regarnissage feuilles Épi 4)"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
                    />
                    <textarea
                      rows={3}
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      placeholder="Détails constatés sur le terrain..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />

                    {evKind === 'entretien' && (
                      <select
                        value={evStatus}
                        onChange={(e) => setEvStatus(e.target.value as 'effectue' | 'non_terminee')}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                      >
                        <option value="effectue">Statut : Effectué</option>
                        <option value="non_terminee">Statut : Non terminé</option>
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => setPhotoCompressed(!photoCompressed)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-2.5 text-xs font-semibold cursor-pointer ${
                        photoCompressed
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                          : 'border-slate-300 bg-slate-50 text-slate-600'
                      }`}
                    >
                      <Camera className="w-4 h-4" />
                      <span>
                        {photoCompressed
                          ? 'Photo prise & compressée (3,8 Mo → 142 Ko)'
                          : 'Prendre photo au sol (compression auto)'}
                      </span>
                    </button>

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-xs font-bold text-white cursor-pointer"
                    >
                      <Wrench className="w-4 h-4" /> Enregistrer sur le site
                    </button>
                  </form>
                )}

                {mobileTab === 'osmand' && (
                  <div className="space-y-4 rounded-2xl bg-white p-4 border border-slate-200 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                      <Navigation className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900">
                        Réception trace depuis OsmAnd
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        Après avoir longé la laisse de mer avec OsmAnd, sélectionnez « Partager → EROSMON ». L&apos;application pré-remplit le site et la date du jour.
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 text-left text-xs space-y-1">
                      <div><b>Site détecté :</b> {sites.find((s) => s.id === siteId)?.nom}</div>
                      <div><b>Date du relevé :</b> {dateReleve}</div>
                      <div><b>Format :</b> Trace .gpx (42 points GPS)</div>
                    </div>
                    <button
                      onClick={handleOsmAndShare}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 py-3 text-xs font-bold text-white shadow-md hover:bg-sky-700 cursor-pointer"
                    >
                      <Upload className="w-4 h-4" /> Simuler « Partager → EROSMON »
                    </button>
                  </div>
                )}
              </div>

              {/* Plausibility Warning Modal inside phone */}
              <AnimatePresence>
                {vraisemblanceConfirm && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
                  >
                    <div className="rounded-3xl bg-white p-5 shadow-2xl space-y-3">
                      <div className="flex items-center gap-2 text-amber-600">
                        <AlertTriangle className="w-6 h-6 shrink-0" />
                        <h4 className="font-display text-sm font-bold text-slate-900">
                          Contrôle de vraisemblance
                        </h4>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {vraisemblanceConfirm.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-slate-500">
                        Cette valeur sera signalée au valideur si vous confirmez.
                      </p>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => setVraisemblanceConfirm(null)}
                          className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                        >
                          Corriger
                        </button>
                        <button
                          onClick={() => handleSubmitReleve(true)}
                          className="flex-1 rounded-xl bg-amber-500 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          Confirmer quand même
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom Android Pill */}
              <div className="flex justify-center py-2 bg-white border-t border-slate-100">
                <span className="h-1 w-24 rounded-full bg-slate-300" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
