import React, { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErosmonProvider } from './context/ErosmonContext';
import { Navbar } from './components/Navbar';
import { RegistrationModal } from './components/RegistrationModal';
import { HawaDeveloperLogo } from './components/BrandLogo';
import { HomePage } from './pages/HomePage';
import { MapPage } from './pages/MapPage';
import { SitesPage } from './pages/SitesPage';
import { MobileAppPage } from './pages/MobileAppPage';
import { ValidationPage } from './pages/ValidationPage';
import { ForumPage } from './pages/ForumPage';

export function App() {
  const [registerOpen, setRegisterOpen] = useState(false);

  return (
    <ErosmonProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#f6f8fb] text-slate-900">
          <Navbar onOpenRegister={() => setRegisterOpen(true)} />

          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/carte" element={<MapPage />} />
              <Route path="/sites" element={<SitesPage />} />
              <Route path="/sites/:siteId" element={<SitesPage />} />
              <Route path="/terrain" element={<MobileAppPage />} />
              <Route path="/validation" element={<ValidationPage />} />
              <Route path="/forum" element={<ForumPage />} />
            </Routes>
          </main>

          <footer className="border-t border-slate-200 bg-white py-8">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
              <div className="flex items-center gap-4">
                <HawaDeveloperLogo className="h-9 w-auto" />
                <div className="text-xs text-slate-500">
                  <div className="font-bold text-slate-800">
                    EROSMON — Plateforme participative de suivi de l&apos;érosion côtière
                  </div>
                  <div>
                    Édité par Hawa Developper • Solution de suivi du littoral
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>Données ouvertes avec citation de la source</span>
                <button
                  onClick={() => setRegisterOpen(true)}
                  className="rounded-xl bg-slate-900 px-3.5 py-2 font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
                >
                  Rejoindre le réseau
                </button>
              </div>
            </div>
          </footer>

          <RegistrationModal open={registerOpen} onClose={() => setRegisterOpen(false)} />
        </div>
      </BrowserRouter>
    </ErosmonProvider>
  );
}

export default App;
