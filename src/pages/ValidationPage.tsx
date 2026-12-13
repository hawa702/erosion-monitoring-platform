import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  MessageCircle,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
  Wrench,
} from 'lucide-react';
import { useErosmon } from '../context/ErosmonContext';
import { canRolePerform } from '../utils/calculations';
import { PiquetReading } from '../types/erosmon';

export const ValidationPage: React.FC = () => {
  const {
    role,
    sites,
    ouvrages,
    releves,
    events,
    registrations,
    validateReleve,
    correctReleve,
    submitReleve,
    resolveAnomaly,
    updateRegistrationStatus,
    addOuvrage,
  } = useErosmon();

  const [editingCell, setEditingCell] = useState<{
    releveId: string;
    ouvrageId: string;
    piquet: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    currentVal: number | null;
  } | null>(null);
  const [newValInput, setNewValInput] = useState('');
  const [motifInput, setMotifInput] = useState('');

  // WhatsApp Proxy Saisie (Section 7.4)
  const [waOpen, setWaOpen] = useState(false);
  const [waSiteId, setWaSiteId] = useState('demo-a');
  const [waAgent, setWaAgent] = useState('M. Démo (reçu par WhatsApp)');
  const [waDate, setWaDate] = useState(new Date().toISOString().slice(0, 10));
  const [waValues, setWaValues] = useState('128, 145, 118, 132, 140, 122, 108');

  // New Épi Form (Responsable / Admin)
  const [newEpiSite, setNewEpiSite] = useState('demo-b');
  const [newEpiNum, setNewEpiNum] = useState(4);
  const [newEpiLen, setNewEpiLen] = useState(40);

  const canValidate = canRolePerform(role, 'valider_mesures');
  const canAdmin = canRolePerform(role, 'administrer');
  const canManageSite = canRolePerform(role, 'gerer_site');

  const pendingReleves = releves.filter((r) => r.statut === 'soumis');
  const correctedReleves = releves.filter((r) => r.statut === 'corrige');
  const openAnomalies = events.filter((e) => e.kind === 'anomalie' && e.statut === 'ouverte');

  const handleSaveCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCell || !motifInput.trim()) return;
    const parsed = newValInput.trim() === '' ? null : parseInt(newValInput, 10);
    correctReleve(
      editingCell.releveId,
      editingCell.ouvrageId,
      editingCell.piquet,
      Number.isNaN(parsed) ? null : parsed,
      motifInput,
      'Valideur Démo (Valideur)'
    );
    setEditingCell(null);
    setNewValInput('');
    setMotifInput('');
  };

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const siteEpis = ouvrages.filter((o) => o.siteId === waSiteId);
    const firstEpi = siteEpis[0];
    if (!firstEpi) return;
    const nums = waValues.split(',').map((s) => {
      const n = parseInt(s.trim(), 10);
      return Number.isNaN(n) ? null : n;
    });
    const piquets: PiquetReading[] = ([1, 2, 3, 4, 5, 6, 7] as const).map((p, idx) => ({
      piquet: p,
      valeurCm: nums[idx] ?? null,
    }));
    submitReleve({
      id: `rel-wa-${Date.now()}`,
      siteId: waSiteId,
      dateReleve: waDate,
      dateSaisie: new Date().toISOString().slice(0, 10),
      saisiPar: 'Valideur Démo (Valideur)',
      pourLeCompteDe: waAgent,
      statut: 'valide',
      validePar: 'Valideur Démo',
      dateValidation: new Date().toISOString().slice(0, 10),
      mesures: [
        {
          ouvrageId: firstEpi.id,
          piquets,
          commentaire: `Saisie pour le compte de ${waAgent}`,
        },
      ],
    });
    setWaOpen(false);
  };

  const handleAddEpi = (e: React.FormEvent) => {
    e.preventDefault();
    const s = sites.find((x) => x.id === newEpiSite);
    if (!s) return;
    addOuvrage({
      id: `${s.id}-epi-${newEpiNum}-${Date.now()}`,
      siteId: s.id,
      numero: newEpiNum,
      nom: `Épi n° ${newEpiNum}`,
      categorie: 'Épi perméable',
      rangOuestEst: ouvrages.filter((o) => o.siteId === s.id).length + 1,
      lat: s.lat + 0.001,
      lng: s.lng + 0.001,
      datePose: new Date().toISOString().slice(0, 10),
      dateEstimee: false,
      longueurM: newEpiLen,
      statut: 'actif',
      modifications: [
        {
          id: `mod-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          type: 'pose',
          description: 'Nouvel épi créé depuis la console Responsable / Admin.',
          acteur: 'Responsable de site',
        },
      ],
    });
    setNewEpiNum((n) => n + 1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header + Workflow Lifecycle Visual (Figure 5) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Qualité &amp; Gouvernance (Section 7.4)
            </span>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Console Valideur, Responsable &amp; Admin
            </h1>
          </div>

          <button
            onClick={() => setWaOpen(!waOpen)}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Saisir un relevé reçu par WhatsApp</span>
          </button>
        </div>

        {/* Cycle de vie d'un relevé (Fig. 5) */}
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-slate-50 p-4 text-xs font-bold">
          <span className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-sky-900">
            1. Brouillon (téléphone)
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
          <span className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
            2. Soumis ({pendingReleves.length} en attente)
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
          <span className="rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-orange-900">
            3. Corrigé (trace d&apos;audit)
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
          <span className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-900">
            4. Validé &amp; Publié
          </span>
        </div>

        {waOpen && (
          <form onSubmit={handleWhatsAppSubmit} className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
            <div className="text-xs font-bold text-emerald-900">
              Saisie pour le compte d&apos;un chargé de mesure (WhatsApp — Section 7.4)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <select
                value={waSiteId}
                onChange={(e) => setWaSiteId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {sites.filter((s) => s.type === 'intervention').map((s) => (
                  <option key={s.id} value={s.id}>{s.nom}</option>
                ))}
              </select>
              <input
                value={waAgent}
                onChange={(e) => setWaAgent(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                placeholder="Pour le compte de..."
              />
              <input
                type="date"
                value={waDate}
                onChange={(e) => setWaDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                value={waValues}
                onChange={(e) => setWaValues(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono-num"
                placeholder="7 valeurs en cm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Enregistrer &amp; publier avec mention « saisi pour »
            </button>
          </form>
        )}
      </div>

      {/* Pending Submissions */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Relevés soumis en attente de validation ({pendingReleves.length})
        </h2>

        {!canValidate && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            Votre rôle actuel (<b>{role}</b>) est en lecture seule ici. Sélectionnez <b>Valideur</b> ou <b>Administrateur</b> en haut pour valider ou corriger.
          </div>
        )}

        {pendingReleves.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Tous les relevés soumis ont été validés.
          </div>
        ) : (
          pendingReleves.map((rel) => {
            const site = sites.find((s) => s.id === rel.siteId);
            return (
              <motion.div
                key={rel.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        En attente
                      </span>
                      <span className="font-display text-base font-bold text-slate-900">
                        {site?.nom} — Relevé du {rel.dateReleve}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Saisi le {rel.dateSaisie} par <b>{rel.saisiPar}</b>
                    </p>
                  </div>

                  <button
                    disabled={!canValidate}
                    onClick={() => validateReleve(rel.id, 'Valideur Démo (Valideur)')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                      canValidate
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer shadow-sm'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Valider &amp; publier ce relevé</span>
                  </button>
                </div>

                {/* Table of mesures */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="py-2 pr-3">Épi</th>
                        {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                          <th key={p} className="px-2 py-2 text-center">P{p}</th>
                        ))}
                        <th className="pl-3 py-2">Contrôle / Commentaire</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rel.mesures.map((m) => {
                        const ov = ouvrages.find((o) => o.id === m.ouvrageId);
                        return (
                          <tr key={m.ouvrageId} className={m.flagVraisemblance ? 'bg-amber-50/70' : ''}>
                            <td className="py-2.5 pr-3 font-bold text-slate-900 whitespace-nowrap">
                              {ov?.nom || m.ouvrageId}
                            </td>
                            {m.piquets.map((pk) => (
                              <td key={pk.piquet} className="px-1.5 py-2 text-center">
                                <button
                                  disabled={!canValidate}
                                  onClick={() => {
                                    setEditingCell({
                                      releveId: rel.id,
                                      ouvrageId: m.ouvrageId,
                                      piquet: pk.piquet,
                                      currentVal: pk.valeurCm,
                                    });
                                    setNewValInput(pk.valeurCm !== null ? String(pk.valeurCm) : '');
                                  }}
                                  title="Cliquer pour corriger cette valeur (avec trace)"
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono-num font-bold transition-colors ${
                                    pk.valeurCm === null
                                      ? 'bg-rose-100 text-rose-700'
                                      : m.flagVraisemblance && pk.piquet === 2
                                      ? 'bg-amber-200 text-amber-950 ring-1 ring-amber-400'
                                      : 'bg-slate-100 text-slate-800 hover:bg-indigo-100'
                                  } ${canValidate ? 'cursor-pointer' : ''}`}
                                >
                                  <span>{pk.valeurCm === null ? 'VIDE' : pk.valeurCm}</span>
                                  {canValidate && <Edit3 className="w-2.5 h-2.5 opacity-50" />}
                                </button>
                              </td>
                            ))}
                            <td className="pl-3 py-2 text-[11px]">
                              {m.flagVraisemblance && (
                                <div className="flex items-center gap-1 font-bold text-amber-800">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{m.flagRaison}</span>
                                </div>
                              )}
                              {m.commentaire && <span className="text-slate-600">{m.commentaire}</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            );
          })
        )}
      </section>

      {/* Correction Modal */}
      {editingCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCorrection}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900">
              Corriger Piquet n° {editingCell.piquet}
            </h3>
            <p className="text-xs text-slate-500">
              Ancienne valeur : <b className="font-mono-num">{editingCell.currentVal ?? 'VIDE'} cm</b>. Toute correction est conservée dans le journal d&apos;audit.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Nouvelle valeur (cm)</label>
              <input
                type="number"
                value={newValInput}
                onChange={(e) => setNewValInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono-num font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Motif de la correction *</label>
              <input
                required
                value={motifInput}
                onChange={(e) => setMotifInput(e.target.value)}
                placeholder="Ex. Erreur de frappe 198 -> 158 cm confirmée par photo"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Enregistrer &amp; tracer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lower Grid: Trace of Corrections, Anomalies, Registrations & Quick Add Épi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Journal des corrections */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            Journal des corrections tracées
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {correctedReleves.flatMap((r) =>
              r.mesures.flatMap((m) =>
                (m.corrections || []).map((c, idx) => (
                  <div key={`${r.id}-${m.ouvrageId}-${idx}`} className="rounded-2xl bg-orange-50/70 border border-orange-200 p-3 text-xs">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Piquet {c.piquet} : {c.ancienneValeur ?? 'VIDE'} → {c.nouvelleValeur ?? 'VIDE'} cm</span>
                      <span className="font-mono-num text-slate-500">{c.date}</span>
                    </div>
                    <p className="mt-1 text-slate-700">Motif : {c.motif}</p>
                    <p className="text-[11px] text-slate-500">Corrigé par {c.auteur}</p>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Anomalies ouvertes */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-rose-600" />
            Anomalies ouvertes sur les ouvrages ({openAnomalies.length})
          </h3>
          {openAnomalies.length === 0 ? (
            <p className="text-xs text-slate-500">Aucune anomalie ouverte.</p>
          ) : (
            <div className="space-y-2.5">
              {openAnomalies.map((an) => (
                <div key={an.id} className="flex items-center justify-between gap-3 rounded-2xl bg-rose-50/70 border border-rose-200 p-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{an.titre}</div>
                    <div className="text-slate-600 mt-0.5">{an.description}</div>
                  </div>
                  <button
                    onClick={() => resolveAnomaly(an.id)}
                    className="shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Marquer traitée
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Admin: Validation des inscriptions */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Inscriptions en attente (Admin Hawa Developper)
          </h3>
          <div className="space-y-2.5">
            {registrations.map((reg) => (
              <div key={reg.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{reg.nom} — {reg.organisation}</div>
                  <div className="text-slate-600">
                    Rôle : <b>{reg.roleDemande}</b> • Site : {reg.siteSouhaite}
                  </div>
                </div>
                {reg.statut === 'en_attente' ? (
                  <div className="flex gap-1.5">
                    <button
                      disabled={!canAdmin}
                      onClick={() => updateRegistrationStatus(reg.id, 'validee')}
                      className="rounded-lg bg-emerald-600 p-1.5 text-white disabled:opacity-40 cursor-pointer"
                      title="Valider inscription"
                    >
                      <UserCheck className="w-4 h-4" />
                    </button>
                    <button
                      disabled={!canAdmin}
                      onClick={() => updateRegistrationStatus(reg.id, 'refusee')}
                      className="rounded-lg bg-rose-600 p-1.5 text-white disabled:opacity-40 cursor-pointer"
                      title="Refuser"
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold capitalize text-slate-700 ring-1 ring-slate-200">
                    {reg.statut}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Responsable: Ajouter un épi */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Ajouter un nouvel épi perméable (Responsable / Admin)
          </h3>
          <form onSubmit={handleAddEpi} className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <select
              value={newEpiSite}
              onChange={(e) => setNewEpiSite(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 font-semibold"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.nom}</option>
              ))}
            </select>
            <input
              type="number"
              value={newEpiNum}
              onChange={(e) => setNewEpiNum(parseInt(e.target.value || '1', 10))}
              placeholder="N° Épi"
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
            <input
              type="number"
              value={newEpiLen}
              onChange={(e) => setNewEpiLen(parseInt(e.target.value || '40', 10))}
              placeholder="Longueur (m)"
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
            <button
              disabled={!canManageSite}
              type="submit"
              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 font-bold text-white disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Créer l&apos;ouvrage et synchroniser sur EROSMON Terrain
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
