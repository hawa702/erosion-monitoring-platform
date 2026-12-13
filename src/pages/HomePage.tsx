import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  Droplets,
  Layers,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Waves,
} from 'lucide-react';
import { useGizc } from '../context/GizcContext';
import { calcHauteurMoyenneSite } from '../utils/calculations';

const AnimatedCounter: React.FC<{ target: number; suffix?: string; prefix?: string }> = ({
  target,
  suffix = '',
  prefix = '',
}) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const duration = 1200;
    const stepTime = 20;
    const steps = duration / stepTime;
    const inc = target / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= target) {
        setVal(target);
        clearInterval(timer);
      } else {
        setVal(Math.round(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <span className="font-mono-num">
      {prefix}
      {val.toLocaleString('fr-FR')}
      {suffix}
    </span>
  );
};

const RESULT_BADGE: Record<string, { label: string; cls: string }> = {
  reussite: { label: 'Réussite prouvée', cls: 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30' },
  mitige: { label: 'Résultat mitigé', cls: 'bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/30' },
  echec: { label: 'Échec initial / Relance', cls: 'bg-rose-500/15 text-rose-700 ring-1 ring-rose-500/30' },
  observation: { label: 'Site en observation', cls: 'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/30' },
};

export const HomePage: React.FC = () => {
  const { sites, ouvrages, releves } = useGizc();
  const [filter, setFilter] = useState<'all' | 'reussite' | 'intervention' | 'sensible'>('all');

  const filteredSites = sites.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'reussite') return s.resultatStatut === 'reussite';
    return s.type === filter;
  });

  const validatedRelevesCount = releves.filter((r) => r.statut === 'valide' || r.statut === 'corrige').length;

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero-coastline.jpg"
            alt="Littoral de Casamance protégé par des épis perméables"
            className="h-full w-full object-cover opacity-50 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-sky-950/80 to-teal-950/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1.5 text-xs font-semibold text-teal-200 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Alimentaire-Solidaire • RESILAO • Réseau Littoral Guinée-Bissau → Gambie</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.35rem] leading-[1.08]">
                Protéger nos côtes par la{' '}
                <span className="bg-gradient-to-r from-amber-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
                  science participative
                </span>
              </h1>

              <p className="max-w-2xl text-base text-slate-200/90 sm:text-lg leading-relaxed">
                GIZC centralise le suivi des <strong>épis perméables</strong> et des{' '}
                <strong>sites côtiers sensibles</strong> : protocole des 7 piquets hors-connexion,
                traces OsmAnd <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.gpx</code>,
                validation scientifique tracée et données ouvertes pour les partenaires.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/carte"
                  className="group inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/25 hover:brightness-110 transition-all"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Explorer la carte SIG</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/terrain"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md hover:bg-white/20 transition-all"
                >
                  <Smartphone className="w-4 h-4 text-amber-300" />
                  <span>Tester GIZC Terrain (Mobile)</span>
                </Link>
              </div>
            </motion.div>

            {/* Right Glassmorphic Live Diogué Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="lg:col-span-5"
            >
              <div className="glass-dark rounded-3xl p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Résultats pilotes 2018–2026
                    </span>
                    <h2 className="font-display text-xl font-bold text-white">
                      Site de Diogué (Casamance)
                    </h2>
                  </div>
                  <span className="rounded-xl bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                    20 ans d&apos;érosion récupérés
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                    <div className="text-xs text-slate-300">Sable capté estimé</div>
                    <div className="mt-1 text-2xl font-extrabold text-amber-300">
                      <AnimatedCounter target={105000} suffix=" m³" />
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">~1,45 m sur 50 m de large</div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                    <div className="text-xs text-slate-300">Linéaire protégé</div>
                    <div className="mt-1 text-2xl font-extrabold text-teal-300">
                      <AnimatedCounter target={1500} suffix=" m" />
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">8 épis perméables actifs</div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                    <div className="text-xs text-slate-300">Budget hors bénévolat</div>
                    <div className="mt-1 text-2xl font-extrabold text-white">
                      <AnimatedCounter target={3} suffix=" M FCFA" />
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">Sur 6 ans (solution nature)</div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                    <div className="text-xs text-slate-300">Sites &amp; Relevés validés</div>
                    <div className="mt-1 text-2xl font-extrabold text-cyan-300">
                      {sites.length} sites • {validatedRelevesCount} rel.
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">Protocole 7 piquets</div>
                  </div>
                </div>

                <Link
                  to="/sites/diogue"
                  className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  <span>Voir la fiche complète, les 4 graphiques &amp; l&apos;export Excel de Diogué</span>
                  <ArrowRight className="w-4 h-4 text-teal-300" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Animated Coastal Wave Divider */}
        <div className="relative h-10 w-full overflow-hidden">
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="animate-wave-slow absolute bottom-0 left-0 h-14 w-[110%] fill-[#f6f8fb]"
          >
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" />
          </svg>
        </div>
      </section>

      {/* Visual Story: Comment fonctionne GIZC */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Méthode fondée sur la nature
            </span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              De l&apos;ouvrage sur l&apos;estran à la donnée scientifique certifiée
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Remplacer les fichiers Excel et photos WhatsApp dispersés par une chaîne rigoureuse : terrain, validation, visualisation et partage ouvert.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Épis perméables & Sites sensibles',
              desc: 'Des rangées de piquets garnies de feuilles ralentissent la houle et piègent le sable. Chaque allongement et réparation est historisé sans jamais effacer le passé.',
              img: '/images/epi-permeable.jpg',
              icon: Waves,
            },
            {
              step: '02',
              title: 'Protocole des 7 piquets hors-ligne',
              desc: 'Directeurs d’école, élèves et agents saisissent les hauteurs en cm sur Android même sans réseau, et partagent leurs traces .gpx directement depuis OsmAnd.',
              img: '/images/field-measurement.jpg',
              icon: Compass,
            },
            {
              step: '03',
              title: 'Validation tracée & Cartographie drone',
              desc: 'Contrôle automatique de vraisemblance (±100 cm / écart > 40 cm), audit complet des corrections, frise météo IRD et exports Excel multi-onglets.',
              img: '/images/drone-diogue.jpg',
              icon: ShieldCheck,
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl transition-all duration-300"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={card.img}
                    alt={card.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 flex items-center gap-2 text-white">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/90 text-xs font-extrabold">
                      {card.step}
                    </span>
                    <Icon className="w-4 h-4 text-amber-300" />
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-lg font-bold text-slate-900">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Sites Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Réseau Guinée-Bissau à Gambie &amp; Petite Côte
            </span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
              Sites suivis ({filteredSites.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Tous les sites' },
              { id: 'intervention', label: "Sites d'intervention" },
              { id: 'sensible', label: 'Sites sensibles' },
              { id: 'reussite', label: 'Réussites confirmées' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as typeof filter)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  filter === f.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredSites.map((site, idx) => {
            const siteEpis = ouvrages.filter((o) => o.siteId === site.id);
            const siteReleves = releves.filter(
              (r) => r.siteId === site.id && (r.statut === 'valide' || r.statut === 'corrige')
            );
            const lastReleve = [...siteReleves].sort((a, b) =>
              b.dateReleve.localeCompare(a.dateReleve)
            )[0];
            const lastAvg = calcHauteurMoyenneSite(lastReleve);
            const badge = RESULT_BADGE[site.resultatStatut];

            return (
              <motion.div
                key={site.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition-all duration-300"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={site.heroImage}
                    alt={site.nom}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/15 to-transparent" />
                  <span
                    className={`absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-sm ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-[11px] font-medium text-teal-200">
                      {site.region} • {site.pays}
                    </div>
                    <h3 className="font-display text-base font-bold leading-snug">{site.nom}</h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {site.description}
                  </p>

                  <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-teal-600" /> Ouvrages
                      </span>
                      <span className="font-bold text-slate-900">
                        {siteEpis.length > 0 ? `${siteEpis.length} épis` : 'Observation seule'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5 text-amber-500" /> Dernière moy.
                      </span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {lastAvg !== null ? `+${lastAvg} cm` : '—'}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/sites/${site.id}`}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white group-hover:bg-teal-700 transition-colors"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Ouvrir la fiche &amp; graphiques</span>
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Footer Banner Partners */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-sky-900 via-teal-900 to-slate-900 p-8 text-white shadow-xl">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Award className="w-4 h-4" /> Partenariat Alimentaire-Solidaire • RESILAO • IRD • UNESCO Sandwatch
              </div>
              <h3 className="font-display text-2xl font-bold">
                Prêt pour la démonstration SIG et le déploiement Casamance
              </h3>
              <p className="text-sm text-slate-200/85">
                Plateforme ouverte sous licence libre avec citation des auteurs. Connectez vos écoles référentes, vos agents d&apos;entretien et vos scientifiques sur un outil unifié.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link
                to="/validation"
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Console Valideur</span>
              </Link>
              <Link
                to="/forum"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20 transition-colors"
              >
                <Droplets className="w-4 h-4" />
                <span>Forum réseau</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
