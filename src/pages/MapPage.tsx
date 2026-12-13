import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckSquare,
  Download,
  ExternalLink,
  FileUp,
  Layers,
  Map as MapIcon,
  Navigation,
  Satellite,
  Square,
  User,
} from 'lucide-react';
import { CoastalMap } from '../components/CoastalMap';
import { useErosmon } from '../context/ErosmonContext';
import { parseGpxString } from '../utils/calculations';

export const MapPage: React.FC = () => {
  const { sites, ouvrages, releves, traces, addTrace } = useErosmon();
  const [selectedSiteId, setSelectedSiteId] = useState<string>('demo-a');
  const [mapStyle, setMapStyle] = useState<'satellite' | 'osm'>('satellite');
  const [visibleTraceIds, setVisibleTraceIds] = useState<string[]>(
    traces.map((t) => t.id)
  );
  const [gpxFeedback, setGpxFeedback] = useState<string | null>(null);

  const selectedSite = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const siteEpis = ouvrages.filter((o) => o.siteId === selectedSite.id);
  const siteReleves = releves.filter(
    (r) => r.siteId === selectedSite.id && (r.statut === 'valide' || r.statut === 'corrige')
  );
  const lastReleve = [...siteReleves].sort((a, b) => b.dateReleve.localeCompare(a.dateReleve))[0];
  const siteTraces = traces.filter((t) => t.siteId === selectedSite.id);

  const toggleTrace = (id: string) => {
    setVisibleTraceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGpxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const coords = parseGpxString(text);
    if (coords.length < 2) {
      setGpxFeedback('Fichier GPX invalide ou contenant moins de 2 points GPS.');
      return;
    }
    const newId = `trace-upload-${Date.now()}`;
    addTrace({
      id: newId,
      siteId: selectedSite.id,
      date: new Date().toISOString().slice(0, 10),
      label: `Import OsmAnd : ${file.name}`,
      color: '#ec4899',
      auteur: 'Import utilisateur',
      source: 'OsmAnd',
      statut: 'valide',
      coordinates: coords,
    });
    setVisibleTraceIds((prev) => [...prev, newId]);
    setGpxFeedback(`Trace "${file.name}" importée (${coords.length} points GPS) et affichée !`);
  };

  const handleDownloadSampleGpx = () => {
    const sample = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="OsmAnd EROSMON">
  <trk><name>Laisse de mer ${selectedSite.nom}</name><trkseg>
    <trkpt lat="${selectedSite.lat - 0.0004}" lon="${selectedSite.lng - 0.001}"></trkpt>
    <trkpt lat="${selectedSite.lat}" lon="${selectedSite.lng}"></trkpt>
    <trkpt lat="${selectedSite.lat + 0.0005}" lon="${selectedSite.lng + 0.0015}"></trkpt>
  </trkseg></trk>
</gpx>`;
    const blob = new Blob([sample], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trait_de_cote_${selectedSite.id}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
            SIG Littoral &amp; Traits de côte (.gpx)
          </span>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Carte interactive des sites &amp; ouvrages
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMapStyle('satellite')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
              mapStyle === 'satellite'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" /> Satellite
          </button>
          <button
            onClick={() => setMapStyle('osm')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
              mapStyle === 'osm'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" /> OpenStreetMap
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Map Column */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-2 shadow-sm">
            <CoastalMap
              sites={sites}
              ouvrages={ouvrages}
              traces={traces}
              visibleTraceIds={visibleTraceIds}
              selectedSiteId={selectedSiteId}
              onSelectSite={setSelectedSiteId}
              mapStyle={mapStyle}
              heightClass="h-[520px]"
              focusSelected
            />
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-full bg-emerald-500" /> Réussite
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-full bg-amber-500" /> Mitigé
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-full bg-rose-500" /> Échec / Relance
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-3 w-3 rounded-full bg-sky-500" /> Site sensible / Observation
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Cliquez sur un marqueur pour zoomer sur les épis et les traces
            </span>
          </div>
        </div>

        {/* Right Sidebar: Site Selector, Summary & GPX Traces */}
        <div className="lg:col-span-4 space-y-4">
          {/* Site Quick Selector */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Site sélectionné
            </label>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-teal-500 focus:outline-none"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom} ({s.pays})
                </option>
              ))}
            </select>

            {/* Summary per Section 7.7 */}
            <motion.div
              key={selectedSite.id}
              initial={{ opacity: 0.6, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-slate-50 p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-teal-600" /> Nombre d&apos;épis
                </span>
                <span className="font-bold text-slate-900">{siteEpis.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-teal-600" /> Responsable
                </span>
                <span className="font-semibold text-slate-900 text-right">{selectedSite.responsable}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-teal-600" /> Relevés validés
                </span>
                <span className="font-bold text-slate-900">{siteReleves.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Dernier relevé</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {lastReleve?.dateReleve || 'Aucun'}
                </span>
              </div>
            </motion.div>

            <Link
              to={`/sites/${selectedSite.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition-colors"
            >
              <span>Ouvrir la fiche complète du site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Traces .gpx Superposition (Section 6.4) */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Superposition traits de côte (.gpx)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Cochez les dates à comparer sur l&apos;image satellite
                </p>
              </div>
            </div>

            {siteTraces.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                Aucune trace .gpx enregistrée pour ce site. Importez une trace OsmAnd ci-dessous.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {siteTraces.map((tr) => {
                  const checked = visibleTraceIds.includes(tr.id);
                  return (
                    <button
                      key={tr.id}
                      onClick={() => toggleTrace(tr.id)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                        checked
                          ? 'border-slate-300 bg-slate-50 shadow-2xs'
                          : 'border-slate-100 bg-white opacity-60 hover:opacity-100'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 shrink-0 text-teal-600 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-6 rounded-full shrink-0"
                            style={{
                              backgroundColor: tr.color,
                              border: tr.isReference ? '1px dashed #fff' : undefined,
                            }}
                          />
                          <span className="font-bold text-slate-900 truncate">{tr.label}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          {tr.date} • {tr.source} ({tr.auteur})
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Import réel .gpx */}
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400 bg-teal-50/50 px-3 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 transition-colors">
                <FileUp className="w-4 h-4" />
                <span>Importer un fichier .gpx (OsmAnd)</span>
                <input
                  type="file"
                  accept=".gpx,application/gpx+xml"
                  onChange={handleGpxUpload}
                  className="hidden"
                />
              </label>

              <button
                onClick={handleDownloadSampleGpx}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Télécharger un exemple .gpx pour tester l&apos;import
              </button>

              {gpxFeedback && (
                <div className="rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                  {gpxFeedback}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
