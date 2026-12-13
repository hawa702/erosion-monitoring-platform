import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_EVENTS,
  INITIAL_FORUM,
  INITIAL_OUVRAGES,
  INITIAL_PHOTOS,
  INITIAL_REGISTRATIONS,
  INITIAL_RELEVES,
  INITIAL_SITES,
  INITIAL_TRACES,
  INITIAL_WEATHER,
} from '../data/seedData';
import {
  CoastlineTrace,
  FieldEvent,
  ForumMessage,
  Ouvrage,
  PhotoItem,
  RegistrationRequest,
  Releve,
  Site,
  UserRole,
  WeatherPoint,
} from '../types/erosmon';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  date: string;
  read: boolean;
}

interface ErosmonContextValue {
  role: UserRole;
  setRole: (r: UserRole) => void;
  isOffline: boolean;
  setIsOffline: (v: boolean) => void;
  sites: Site[];
  ouvrages: Ouvrage[];
  releves: Releve[];
  traces: CoastlineTrace[];
  photos: PhotoItem[];
  events: FieldEvent[];
  weather: WeatherPoint[];
  forum: ForumMessage[];
  registrations: RegistrationRequest[];
  notifications: AppNotification[];
  submitReleve: (releve: Releve) => void;
  syncOfflineQueue: () => number;
  validateReleve: (releveId: string, validatorName: string) => void;
  correctReleve: (
    releveId: string,
    ouvrageId: string,
    piquet: 1 | 2 | 3 | 4 | 5 | 6 | 7,
    newVal: number | null,
    motif: string,
    validatorName: string
  ) => void;
  addEvent: (ev: FieldEvent) => void;
  resolveAnomaly: (eventId: string) => void;
  addTrace: (trace: CoastlineTrace) => void;
  addPhoto: (photo: PhotoItem) => void;
  addForumMessage: (msg: Omit<ForumMessage, 'id' | 'date' | 'likes'>) => void;
  likeForumMessage: (id: string) => void;
  reportForumMessage: (id: string) => void;
  addRegistration: (req: Omit<RegistrationRequest, 'id' | 'dateDemande' | 'statut'>) => void;
  updateRegistrationStatus: (id: string, statut: 'validee' | 'refusee') => void;
  addSite: (site: Site) => void;
  addOuvrage: (ouvrage: Ouvrage) => void;
  markNotificationsRead: () => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'erosmon_platform_state_v2';

const ErosmonContext = createContext<ErosmonContextValue | null>(null);

export const ErosmonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>('valideur');
  const [isOffline, setIsOffline] = useState(false);

  const loadStored = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore parse errors
    }
    return null;
  };

  const stored = useMemo(loadStored, []);

  const [sites, setSites] = useState<Site[]>(stored?.sites || INITIAL_SITES);
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>(stored?.ouvrages || INITIAL_OUVRAGES);
  const [releves, setReleves] = useState<Releve[]>(stored?.releves || INITIAL_RELEVES);
  const [traces, setTraces] = useState<CoastlineTrace[]>(stored?.traces || INITIAL_TRACES);
  const [photos, setPhotos] = useState<PhotoItem[]>(stored?.photos || INITIAL_PHOTOS);
  const [events, setEvents] = useState<FieldEvent[]>(stored?.events || INITIAL_EVENTS);
  const [weather] = useState<WeatherPoint[]>(INITIAL_WEATHER);
  const [forum, setForum] = useState<ForumMessage[]>(stored?.forum || INITIAL_FORUM);
  const [registrations, setRegistrations] = useState<RegistrationRequest[]>(
    stored?.registrations || INITIAL_REGISTRATIONS
  );

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'Relevé Plage Azur en attente de validation',
      message: 'Le relevé du 05/12/2026 comporte une alerte de vraisemblance (+47 cm sur Épi n° 4) et 1 piquet disparu.',
      type: 'warning',
      date: '2026-12-06',
      read: false,
    },
    {
      id: 'notif-2',
      title: '2 inscriptions à valider',
      message: 'Chercheur Démo (Institut de recherche démo) et Instituteur Démo (École Pointe Corail) attendent la validation admin.',
      type: 'info',
      date: '2026-12-08',
      read: false,
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sites, ouvrages, releves, traces, photos, events, forum, registrations })
      );
    } catch {
      // ignore quota errors
    }
  }, [sites, ouvrages, releves, traces, photos, events, forum, registrations]);

  const pushNotification = (title: string, message: string, type: AppNotification['type']) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title,
        message,
        type,
        date: new Date().toISOString().slice(0, 10),
        read: false,
      },
      ...prev,
    ]);
  };

  const submitReleve = (releve: Releve) => {
    setReleves((prev) => [releve, ...prev]);
    // Détecter automatiquement un piquet disparu -> anomalie (Section 5.2)
    for (const m of releve.mesures) {
      const disparus = m.piquets.filter((p) => p.valeurCm === null && p.motifVide === 'piquet_disparu');
      if (disparus.length > 0) {
        const ov = ouvrages.find((o) => o.id === m.ouvrageId);
        const autoEvent: FieldEvent = {
          id: `ev-auto-${Date.now()}-${m.ouvrageId}`,
          siteId: releve.siteId,
          ouvrageId: m.ouvrageId,
          kind: 'anomalie',
          date: releve.dateReleve,
          auteur: releve.saisiPar,
          titre: `Piquet(s) ${disparus.map((d) => d.piquet).join(', ')} signalé(s) disparu(s) — ${ov?.nom || 'Ouvrage'}`,
          description: 'Anomalie générée automatiquement lors du relevé aux 7 piquets.',
          statut: 'ouverte',
        };
        setEvents((prev) => [autoEvent, ...prev]);
      }
    }

    if (releve.statut === 'brouillon') {
      pushNotification(
        'Relevé enregistré hors connexion',
        'Stocké localement sur le téléphone. Sera synchronisé dès le retour du réseau.',
        'info'
      );
    } else {
      pushNotification(
        'Nouveau relevé soumis au valideur',
        `Relevé du ${releve.dateReleve} prêt pour validation (notification e-mail / Android envoyée).`,
        'success'
      );
    }
  };

  const syncOfflineQueue = () => {
    const queued = releves.filter((r) => r.statut === 'brouillon' || r.offlineQueued);
    if (queued.length === 0) return 0;
    setReleves((prev) =>
      prev.map((r) =>
        r.statut === 'brouillon' || r.offlineQueued
          ? { ...r, statut: 'soumis', offlineQueued: false }
          : r
      )
    );
    pushNotification(
      'Synchronisation terrain réussie',
      `${queued.length} relevé(s) hors-ligne transmis au serveur et notifiés aux valideurs.`,
      'success'
    );
    return queued.length;
  };

  const validateReleve = (releveId: string, validatorName: string) => {
    setReleves((prev) =>
      prev.map((r) =>
        r.id === releveId
          ? {
              ...r,
              statut: r.mesures.some((m) => m.corrections && m.corrections.length > 0)
                ? 'corrige'
                : 'valide',
              validePar: validatorName,
              dateValidation: new Date().toISOString().slice(0, 10),
            }
          : r
      )
    );
    pushNotification(
      'Relevé validé et publié',
      `Les mesures sont désormais visibles sur la carte publique et les graphiques.`,
      'success'
    );
  };

  const correctReleve = (
    releveId: string,
    ouvrageId: string,
    piquet: 1 | 2 | 3 | 4 | 5 | 6 | 7,
    newVal: number | null,
    motif: string,
    validatorName: string
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setReleves((prev) =>
      prev.map((r) => {
        if (r.id !== releveId) return r;
        const nextMesures = r.mesures.map((m) => {
          if (m.ouvrageId !== ouvrageId) return m;
          const oldVal = m.piquets.find((p) => p.piquet === piquet)?.valeurCm ?? null;
          const nextPiquets = m.piquets.map((p) =>
            p.piquet === piquet ? { ...p, valeurCm: newVal } : p
          );
          const nextCorrections = [
            ...(m.corrections || []),
            {
              piquet,
              ancienneValeur: oldVal,
              nouvelleValeur: newVal,
              auteur: validatorName,
              date: today,
              motif,
            },
          ];
          return {
            ...m,
            piquets: nextPiquets,
            flagVraisemblance: false,
            corrections: nextCorrections,
          };
        });
        return {
          ...r,
          statut: 'corrige',
          validePar: validatorName,
          dateValidation: today,
          mesures: nextMesures,
        };
      })
    );
    pushNotification(
      'Mesure corrigée et tracée',
      `Correction enregistrée sur le piquet ${piquet} avec historique d’audit.`,
      'info'
    );
  };

  const addEvent = (ev: FieldEvent) => {
    setEvents((prev) => [ev, ...prev]);
    pushNotification('Nouvelle saisie terrain', ev.titre, 'info');
  };

  const resolveAnomaly = (eventId: string) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, statut: 'traitee' } : e))
    );
  };

  const addTrace = (trace: CoastlineTrace) => {
    setTraces((prev) => [trace, ...prev]);
    pushNotification('Trace .gpx importée', `${trace.label} ajoutée sur la carte SIG.`, 'success');
  };

  const addPhoto = (photo: PhotoItem) => {
    setPhotos((prev) => [photo, ...prev]);
  };

  const addForumMessage = (msg: Omit<ForumMessage, 'id' | 'date' | 'likes'>) => {
    setForum((prev) => [
      {
        ...msg,
        id: `f-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        likes: 0,
      },
      ...prev,
    ]);
  };

  const likeForumMessage = (id: string) => {
    setForum((prev) => prev.map((m) => (m.id === id ? { ...m, likes: m.likes + 1 } : m)));
  };

  const reportForumMessage = (id: string) => {
    setForum((prev) => prev.map((m) => (m.id === id ? { ...m, signale: true } : m)));
    pushNotification('Message signalé', 'Transmis à la modération Hawa Developper.', 'warning');
  };

  const addRegistration = (req: Omit<RegistrationRequest, 'id' | 'dateDemande' | 'statut'>) => {
    setRegistrations((prev) => [
      {
        ...req,
        id: `reg-${Date.now()}`,
        dateDemande: new Date().toISOString().slice(0, 10),
        statut: 'en_attente',
      },
      ...prev,
    ]);
    pushNotification(
      'Demande d’inscription envoyée',
      `Votre compte (${req.nom}) est en attente de validation par Hawa Developper.`,
      'info'
    );
  };

  const updateRegistrationStatus = (id: string, statut: 'validee' | 'refusee') => {
    setRegistrations((prev) => prev.map((r) => (r.id === id ? { ...r, statut } : r)));
  };

  const addSite = (site: Site) => {
    setSites((prev) => [...prev, site]);
  };

  const addOuvrage = (ouvrage: Ouvrage) => {
    setOuvrages((prev) => [...prev, ouvrage]);
  };

  const markNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSites(INITIAL_SITES);
    setOuvrages(INITIAL_OUVRAGES);
    setReleves(INITIAL_RELEVES);
    setTraces(INITIAL_TRACES);
    setPhotos(INITIAL_PHOTOS);
    setEvents(INITIAL_EVENTS);
    setForum(INITIAL_FORUM);
    setRegistrations(INITIAL_REGISTRATIONS);
    pushNotification('Données réinitialisées', 'Jeu de données de démonstration 2018–2026 restauré.', 'info');
  };

  return (
    <ErosmonContext.Provider
      value={{
        role,
        setRole,
        isOffline,
        setIsOffline,
        sites,
        ouvrages,
        releves,
        traces,
        photos,
        events,
        weather,
        forum,
        registrations,
        notifications,
        submitReleve,
        syncOfflineQueue,
        validateReleve,
        correctReleve,
        addEvent,
        resolveAnomaly,
        addTrace,
        addPhoto,
        addForumMessage,
        likeForumMessage,
        reportForumMessage,
        addRegistration,
        updateRegistrationStatus,
        addSite,
        addOuvrage,
        markNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </ErosmonContext.Provider>
  );
};

export function useErosmon() {
  const ctx = useContext(ErosmonContext);
  if (!ctx) throw new Error('useErosmon must be used within ErosmonProvider');
  return ctx;
}
