import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useErosmon } from '../context/ErosmonContext';
import { UserRole } from '../types/erosmon';

interface RegistrationModalProps {
  open: boolean;
  onClose: () => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({ open, onClose }) => {
  const { sites, addRegistration } = useErosmon();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [siteSouhaite, setSiteSouhaite] = useState(sites[0]?.nom || 'Plage Azur — Littoral Sud');
  const [roleDemande, setRoleDemande] = useState<UserRole>('observateur');
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom || !email || !consent) return;
    addRegistration({
      nom,
      email,
      telephone,
      organisation,
      siteSouhaite,
      roleDemande,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setNom('');
      setEmail('');
      setTelephone('');
      setOrganisation('');
      onClose();
    }, 1800);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
          >
            <button
              onClick={onClose}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {submitted ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
                <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                  Demande transmise à Hawa Developper
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Tant que votre compte n&apos;est pas validé par l&apos;administrateur, vous conservez les droits visiteur.
                </p>
              </div>
            ) : (
              <>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Demande d&apos;inscription EROSMON
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Compte individuel validé par Hawa Developper (Section 4.2 — aucun compte nominatif élève).
                </p>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Nom complet *</label>
                      <input
                        required
                        value={nom}
                        onChange={(e) => setNom(e.target.value)}
                        placeholder="Ex. M. Démo"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">E-mail *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nom@organisation.org"
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Téléphone</label>
                      <input
                        value={telephone}
                        onChange={(e) => setTelephone(e.target.value)}
                        placeholder="+221 77 ..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Organisation / École</label>
                      <input
                        value={organisation}
                        onChange={(e) => setOrganisation(e.target.value)}
                        placeholder="Projet partenaire, Institut partenaire, École..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Site géographique</label>
                      <select
                        value={siteSouhaite}
                        onChange={(e) => setSiteSouhaite(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      >
                        {sites.map((s) => (
                          <option key={s.id} value={s.nom}>
                            {s.nom}
                          </option>
                        ))}
                        <option value="Tous les sites (Réseau)">Tous les sites (Réseau)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Rôle demandé</label>
                      <select
                        value={roleDemande}
                        onChange={(e) => setRoleDemande(e.target.value as UserRole)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      >
                        <option value="observateur">Observateur local</option>
                        <option value="charge_mesure">Chargé de mesure (Adulte référent)</option>
                        <option value="agent_entretien">Agent d&apos;entretien</option>
                        <option value="responsable_site">Responsable de site</option>
                        <option value="scientifique">Scientifique / Chercheur</option>
                        <option value="partenaire">Partenaire / Financeur</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      required
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span>
                      J&apos;accepte que mes photos et relevés validés soient publiés sous licence ouverte avec citation de l&apos;auteur. Mes coordonnées restent strictement privées (Section 9).
                    </span>
                  </label>

                  <div className="flex items-center justify-between pt-2">
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <ShieldAlert className="w-3.5 h-3.5" /> Validation manuelle requise
                    </span>
                    <button
                      type="submit"
                      className="rounded-xl bg-gradient-to-r from-teal-600 to-sky-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all cursor-pointer"
                    >
                      Envoyer la demande
                    </button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
