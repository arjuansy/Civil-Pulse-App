import React, { useEffect, useImperativeHandle, useRef } from "react";
import { StyleSheet, View } from "react-native";
import L from "leaflet";
import { CivicReport, ReportCategory } from "../domain/reports";
import { Colors } from "../design/tokens";

export interface CivicMapViewProps {
  mapRef: React.RefObject<any>;
  initialRegion: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
  isTracking: boolean;
  userLocation?: { latitude: number; longitude: number } | null;
  reports: CivicReport[];
  selectedReportId: string;
  onSelectReport: (reportId: string) => void;
  categoryColors: Record<ReportCategory, string>;
}

const LEAFLET_CSS_ID = "civic-pulse-leaflet-css";
const LEAFLET_CSS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

function ensureLeafletCss(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(LEAFLET_CSS_ID)) return;

  const link = document.createElement("link");
  link.id = LEAFLET_CSS_ID;
  link.rel = "stylesheet";
  link.href = LEAFLET_CSS_URL;
  link.crossOrigin = "";
  document.head.appendChild(link);
}

function getCategoryAbbr(category: ReportCategory): string {
  const map: Record<ReportCategory, string> = {
    Jalan: "JLN",
    Banjir: "BNJ",
    Fasilitas: "FAS",
  };
  return map[category];
}

function deltaToZoom(latitudeDelta: number): number {
  const safeDelta = Math.max(latitudeDelta || 0.012, 0.0005);
  const zoom = Math.round(Math.log2(360 / safeDelta));
  return Math.min(19, Math.max(3, zoom));
}

function createReportIcon(
  category: ReportCategory,
  color: string,
  isSelected: boolean,
): L.DivIcon {
  const abbr = getCategoryAbbr(category);
  const scale = isSelected ? "transform: scale(1.18);" : "";
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;${scale}transition:transform 0.15s ease;">
      <div style="
        background:${color};
        color:${Colors.textInverse};
        font-size:9px;
        font-weight:900;
        letter-spacing:0.3px;
        padding:5px 7px;
        min-width:36px;
        text-align:center;
        border-radius:8px;
        border:2px solid ${Colors.bgSurface};
        box-shadow:0 3px 8px rgba(0,0,0,0.22);
        font-family:system-ui,-apple-system,sans-serif;
        line-height:1.1;
      ">${abbr}</div>
      <div style="
        width:0;
        height:0;
        border-left:5px solid transparent;
        border-right:5px solid transparent;
        border-top:6px solid ${color};
        margin-top:-1px;
      "></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "civic-pulse-marker",
    iconSize: [42, 30],
    iconAnchor: [21, 30],
  });
}

export function CivicMapView({
  mapRef,
  initialRegion,
  isTracking,
  userLocation,
  reports,
  selectedReportId,
  onSelectReport,
  categoryColors,
}: CivicMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectReportRef = useRef(onSelectReport);
  onSelectReportRef.current = onSelectReport;

  useImperativeHandle(
    mapRef,
    () => ({
      animateToRegion(
        region: {
          latitude: number;
          longitude: number;
          latitudeDelta: number;
          longitudeDelta: number;
        },
        duration = 350,
      ) {
        const map = leafletMapRef.current;
        if (!map) return;
        const zoom = deltaToZoom(region.latitudeDelta);
        map.flyTo([region.latitude, region.longitude], zoom, {
          duration: Math.max(0.15, duration / 1000),
        });
      },
    }),
    [],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    ensureLeafletCss();
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: [initialRegion.latitude, initialRegion.longitude],
      zoom: deltaToZoom(initialRegion.latitudeDelta),
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    markersLayerRef.current = markersLayer;
    userLayerRef.current = userLayer;

    // Ensure proper tile sizing after layout settles
    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      map.remove();
      leafletMapRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Sync report markers
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;

    markersLayer.clearLayers();

    reports.forEach((report) => {
      const isSelected = report.id === selectedReportId;
      const color = categoryColors[report.category];
      const marker = L.marker([report.latitude, report.longitude], {
        icon: createReportIcon(report.category, color, isSelected),
        title: `${report.title} (${report.severity})`,
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.on("click", () => {
        onSelectReportRef.current(report.id);
      });

      marker.addTo(markersLayer);
    });
  }, [reports, selectedReportId, categoryColors]);

  // Sync user location marker when tracking is active
  useEffect(() => {
    const userLayer = userLayerRef.current;
    if (!userLayer) return;

    userLayer.clearLayers();

    if (!isTracking || !userLocation) return;

    L.circleMarker([userLocation.latitude, userLocation.longitude], {
      radius: 14,
      color: "#2563EB",
      weight: 1,
      opacity: 0.35,
      fillColor: "#3B82F6",
      fillOpacity: 0.2,
    }).addTo(userLayer);

    L.circleMarker([userLocation.latitude, userLocation.longitude], {
      radius: 7,
      color: "#FFFFFF",
      weight: 2.5,
      fillColor: "#2563EB",
      fillOpacity: 1,
    })
      .bindTooltip("Lokasi Anda", { direction: "top" })
      .addTo(userLayer);
  }, [isTracking, userLocation]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessibilityLabel="Peta interaktif laporan infrastruktur warga"
    >
      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: "100%",
          zIndex: 0,
          backgroundColor: Colors.bgSubtle,
        }}
      />
    </View>
  );
}
