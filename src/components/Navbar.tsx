import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Compass,
  LayoutDashboard,
  Map as MapIcon,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Wifi,
  WifiOff,
  Menu,
  X,
  RotateCcw,
} from 'lucide-react';
import { AlimentaireSolidaireLogo, GizcWaveBadge } from './BrandLogo';
import { ROLES_META } from '../data/seedData';
import { useGizc } from '../context/GizcContext';
import { UserRole } from '../types/gizc';

export const Navbar: React.FC<{ onOpenRegister: () => void }> = ({ onOpenRegister }) => {
  const { role, setRole, isOffline, setIsOffline, notifications, markNotificationsRead, releves, resetDemoData } =
    useGizc();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingValidationCount = releves.filter((r) => r.statut === 'soumis').length;
  const offlineQueueCount = releves.filter((r) => r.statut === 'brouillon' || r.offlineQueued).length;
  const currentRoleMeta = ROLES_META.find((r) => r.id === role) || ROLES_META[0];

  useEffect(() => {
    setMobileMenu(false);
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: 'Accueil', icon: LayoutDashboard },
    { to: '/carte', label: 'Carte & Traces', icon: MapIcon },
    { to: '/sites', label: 'Sites & 7 Piquets', icon: Compass },
    { to: '/terrain', label: 'App Mobile Terrain', icon: Smartphone, badge: offlineQueueCount > 0 ? offlineQueueCount : undefined },
    { to: '/validation', label: 'Validation & Admin', icon: ShieldCheck, badge: pendingValidationCount > 0 ? pendingValidationCount : undefined },
    { to: '/forum', label: 'Forum', icon: MessageSquare },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <GizcWaveBadge className="w-10 h-10 transition-transform duration-300 group-hover:scale-105" />
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                GIZC
              </span>
              <span className="hidden rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-700 ring-1 ring-teal-200 sm:inline-block">
                V2 Casamance &amp; Littoral
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Suivi participatif de l&apos;érosion côtière
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'text-teal-800 bg-teal-50/90'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
                {active && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute inset-x-2 -bottom-[11px] h-0.5 rounded-full bg-teal-600"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Controls: Network, Role Switcher, Notifs, AS Logo */}
        <div className="flex items-center gap-2">
          {/* Network Status Pill */}
          <button
            onClick={() => setIsOffline(!isOffline)}
            title="Basculer mode hors-connexion / en ligne (simulation terrain)"
            className={`hidden sm:flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border transition-all cursor-pointer ${
              isOffline
                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {isOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            <span>{isOffline ? 'Hors-ligne' : 'En ligne'}</span>
          </button>

          {/* Role Switcher */}
          <div className="relative">
            <button
              onClick={() => {
                setRoleOpen(!roleOpen);
                setNotifOpen(false);
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${currentRoleMeta.badgeColor}`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{currentRoleMeta.shortLabel}</span>
            </button>

            <AnimatePresence>
              {roleOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl z-50"
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Simuler un rôle (Matrice 4.3)
                    </span>
                    <button
                      onClick={() => {
                        setRoleOpen(false);
                        onOpenRegister();
                      }}
                      className="text-xs font-semibold text-teal-600 hover:underline cursor-pointer"
                    >
                      S&apos;inscrire →
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-1 pr-1">
                    {ROLES_META.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setRole(r.id as UserRole);
                          setRoleOpen(false);
                        }}
                        className={`w-full rounded-xl p-2 text-left transition-all cursor-pointer ${
                          role === r.id
                            ? 'bg-teal-50 ring-1 ring-teal-500/40'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{r.label}</span>
                          {role === r.id && (
                            <span className="h-2 w-2 rounded-full bg-teal-600" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                          {r.description}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 flex justify-between items-center px-1">
                    <button
                      onClick={() => {
                        resetDemoData();
                        setRoleOpen(false);
                      }}
                      className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Réinitialiser démo
                    </button>
                    <span className="text-[10px] text-slate-400">RESILAO / AS</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen(!notifOpen);
                setRoleOpen(false);
                if (!notifOpen) markNotificationsRead();
              }}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl z-50"
                >
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Notifications plateforme
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">{n.date}</span>
                        </div>
                        <p className="mt-1 text-slate-600 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden xl:block pl-1 border-l border-slate-200">
            <AlimentaireSolidaireLogo className="h-8 w-auto" />
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            aria-label="Menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
