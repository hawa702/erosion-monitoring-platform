import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CoastlineTrace, Ouvrage, Site } from '../types/erosmon';

interface CoastalMapProps {
  sites: Site[];
  ouvrages?: Ouvrage[];
  traces?: CoastlineTrace[];
  visibleTraceIds?: string[];
  selectedSiteId?: string;
  onSelectSite?: (siteId: string) => void;
  mapStyle?: 'satellite' | 'osm';
  heightClass?: string;
  focusSelected?: boolean;
}

const STATUS_COLOR: Record<Site['resultatStatut'], string> = {
  reussite: '#10b981',
  mitige: '#f59e0b',
  echec: '#ef4444',
  observation: '#0ea5e9',
};

export const CoastalMap: React.FC<CoastalMapProps> = ({
  sites,
  ouvrages = [],
  traces = [],
  visibleTraceIds = [],
  selectedSiteId,
  onSelectSite,
  mapStyle = 'satellite',
  heightClass = 'h-[500px]',
  focusSelected = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [12.95, -16.75],
      zoom: 8,
      zoomControl: true,
    });

    mapRef.current = map;
    overlayLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Tile layer switcher
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      mapStyle === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      mapStyle === 'satellite'
        ? 'Imagerie Esri World Imagery • EROSMON'
        : '© OpenStreetMap contributors • EROSMON';

    tileLayerRef.current = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(map);
  }, [mapStyle]);

  // Markers & GPX traces
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Sites markers
    for (const site of sites) {
      const color = STATUS_COLOR[site.resultatStatut];
      const isSelected = site.id === selectedSiteId;
      const siteEpis = ouvrages.filter((o) => o.siteId === site.id);

      const markerHtml = `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;">
          ${
            isSelected
              ? `<span style="position:absolute;width:34px;height:34px;border-radius:9999px;background:${color};opacity:0.28;"></span>`
              : ''
          }
          <span style="width:${isSelected ? 18 : 14}px;height:${
        isSelected ? 18 : 14
      }px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:block;"></span>
        </div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: 'erosmon-site-marker',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([site.lat, site.lng], { icon }).addTo(group);
      marker.bindPopup(`
        <div style="min-width:190px;font-family:Inter,sans-serif;padding:4px;">
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:2px;">${site.nom}</div>
          <div style="font-size:11px;color:#64748b;margin-bottom:6px;">${site.commune} (${site.pays})</div>
          <div style="font-size:11px;line-height:1.5;color:#334155;">
            <b>Type :</b> ${site.type === 'intervention' ? "Site d'intervention" : 'Site sensible'}<br/>
            <b>Épis suivis :</b> ${siteEpis.length}<br/>
            <b>Responsable :</b> ${site.responsable}
          </div>
        </div>
      `);

      marker.on('click', () => {
        onSelectSite?.(site.id);
      });
    }

    // Individual Epis when zoomed or site selected
    const filteredEpis = selectedSiteId
      ? ouvrages.filter((o) => o.siteId === selectedSiteId)
      : ouvrages;

    for (const epi of filteredEpis) {
      const epiIcon = L.divIcon({
        html: `<div style="background:#0f172a;color:white;font-size:10px;font-weight:700;padding:2px 6px;border-radius:9999px;border:1.5px solid #fbbf24;box-shadow:0 2px 6px rgba(0,0,0,0.3);white-space:nowrap;">Épi ${epi.numero}</div>`,
        className: 'erosmon-epi-badge',
        iconSize: [44, 20],
        iconAnchor: [22, 10],
      });

      const m = L.marker([epi.lat, epi.lng], { icon: epiIcon }).addTo(group);
      m.bindPopup(`
        <div style="font-family:Inter,sans-serif;font-size:12px;">
          <b>${epi.nom}</b><br/>
          Longueur : ${epi.longueurM} m • Rang O→E : #${epi.rangOuestEst}<br/>
          Statut : <b>${epi.statut}</b>
        </div>
      `);
    }

    // GPX Coastline traces
    for (const trace of traces) {
      if (!visibleTraceIds.includes(trace.id)) continue;
      const line = L.polyline(trace.coordinates, {
        color: trace.color,
        weight: trace.isReference ? 3.5 : 3,
        dashArray: trace.isReference ? '8 6' : undefined,
        opacity: 0.92,
      }).addTo(group);
      line.bindPopup(`
        <div style="font-family:Inter,sans-serif;font-size:12px;">
          <b>${trace.label}</b><br/>
          Date : ${trace.date}<br/>
          Source : ${trace.source} (${trace.auteur})
        </div>
      `);
    }
  }, [sites, ouvrages, traces, visibleTraceIds, selectedSiteId, onSelectSite]);

  // Focus selected site
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusSelected || !selectedSiteId) return;
    const site = sites.find((s) => s.id === selectedSiteId);
    if (site) {
      const siteEpis = ouvrages.filter((o) => o.siteId === site.id);
      map.flyTo([site.lat, site.lng], siteEpis.length > 0 ? 15 : 13, { duration: 1.1 });
    }
  }, [selectedSiteId, focusSelected, sites, ouvrages]);

  return <div ref={containerRef} className={`w-full ${heightClass} rounded-2xl shadow-inner`} />;
};
