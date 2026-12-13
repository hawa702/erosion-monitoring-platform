import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flag, Heart, MessageSquarePlus, Send, ShieldAlert } from 'lucide-react';
import { useErosmon } from '../context/ErosmonContext';
import { canRolePerform } from '../utils/calculations';
import { ROLES_META } from '../data/seedData';

const CATEGORIES = ['Toutes', 'Général', 'Plage Azur', 'Baie des Palmiers', 'Pointe Corail', 'Anse Urbaine'];

export const ForumPage: React.FC = () => {
  const { forum, role, addForumMessage, likeForumMessage, reportForumMessage } = useErosmon();
  const [categoryFilter, setCategoryFilter] = useState('Toutes');
  const [newCat, setNewCat] = useState('Plage Azur');
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');

  const canWrite = canRolePerform(role, 'ecrire_forum');
  const roleMeta = ROLES_META.find((r) => r.id === role);

  const visibleMessages = forum.filter(
    (m) => categoryFilter === 'Toutes' || m.categorie === categoryFilter
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite || !newTitle.trim() || !newText.trim()) return;
    addForumMessage({
      categorie: newCat,
      auteur: roleMeta?.actorExample || 'Membre EROSMON',
      roleLabel: roleMeta?.label || role,
      titre: newTitle,
      texte: newText,
    });
    setNewTitle('');
    setNewText('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
            Communauté littorale &amp; Modération (Section 8)
          </span>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Forum participatif EROSMON
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tout le monde peut lire ; les inscrits validés peuvent publier ; Hawa Developper modère.
          </p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategoryFilter(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              categoryFilter === c
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* New Message Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
            <MessageSquarePlus className="w-4 h-4 text-teal-600" />
            Publier un message ou retour d&apos;expérience
          </span>
          {!canWrite && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              <ShieldAlert className="w-3.5 h-3.5" /> Visiteur : lecture seule (changez de rôle pour écrire)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            disabled={!canWrite}
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold disabled:bg-slate-50"
          >
            {CATEGORIES.filter((c) => c !== 'Toutes').map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            disabled={!canWrite}
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Sujet du message..."
            className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-50"
          />
        </div>

        <textarea
          disabled={!canWrite}
          required
          rows={3}
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Partagez une observation, une question sur les épis ou les relevés..."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-50"
        />

        <div className="flex justify-end">
          <button
            disabled={!canWrite}
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Publier sur le forum
          </button>
        </div>
      </form>

      {/* Posts List */}
      <div className="space-y-4">
        {visibleMessages.map((msg, idx) => (
          <motion.article
            key={msg.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={`rounded-3xl border bg-white p-5 shadow-sm space-y-3 ${
              msg.signale ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 ring-1 ring-teal-200">
                  {msg.categorie}
                </span>
                <span className="text-xs font-bold text-slate-900">{msg.auteur}</span>
                <span className="text-[11px] text-slate-500">({msg.roleLabel})</span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">{msg.date}</span>
            </div>

            <h3 className="font-display text-base font-bold text-slate-900">{msg.titre}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{msg.texte}</p>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <button
                onClick={() => likeForumMessage(msg.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" /> {msg.likes} utile(s)
              </button>

              <button
                onClick={() => reportForumMessage(msg.id)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                  msg.signale ? 'text-rose-600' : 'text-slate-400 hover:text-rose-600'
                }`}
              >
                <Flag className="w-3 h-3" />
                {msg.signale ? 'Signalé à la modération' : 'Signaler'}
              </button>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
};
