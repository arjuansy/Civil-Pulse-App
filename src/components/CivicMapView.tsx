import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { CivicReport, ReportCategory } from "../domain/reports";
import { LightColors, Radius, Shadow } from "../design/tokens";

export interface CivicMapViewProps {
  mapRef: React.RefObject<MapView | null>;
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

/**
 * Returns a 2–3 character abbreviation for each category.
 * Text-based markers avoid emoji rendering inconsistencies across Android versions.
 */
function getCategoryAbbr(category: ReportCategory): string {
  const map: Record<ReportCategory, string> = {
    Jalan: "JLN",
    Banjir: "BNJ",
    Fasilitas: "FAS",
  };
  return map[category];
}

export function CivicMapView({
  mapRef,
  initialRegion,
  isTracking,
  reports,
  selectedReportId,
  onSelectReport,
  categoryColors,
}: CivicMapViewProps) {
  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      showsUserLocation={isTracking}
      showsMyLocationButton={false}
      showsCompass
      toolbarEnabled={false}
      loadingEnabled
      accessibilityLabel="Peta interaktif laporan infrastruktur warga"
    >
      {reports.map((report) => {
        const isSelected = report.id === selectedReportId;
        const color = categoryColors[report.category];
        return (
          <Marker
            key={report.id}
            coordinate={{
              latitude: report.latitude,
              longitude: report.longitude,
            }}
            onPress={() => onSelectReport(report.id)}
            tracksViewChanges={false}
            accessibilityLabel={`${report.title}, kategori ${report.category}, prioritas ${report.severity}`}
          >
            <View
              style={[
                styles.markerContainer,
                { borderColor: color },
                isSelected && styles.markerContainerSelected,
              ]}
            >
              <View style={[styles.markerBody, { backgroundColor: color }]}>
                <Text style={styles.markerText}>
                  {getCategoryAbbr(report.category)}
                </Text>
              </View>
              <View style={[styles.markerTail, { borderTopColor: color }]} />
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  markerContainer: {
    alignItems: "center",
    borderWidth: 0,
    borderRadius: Radius.sm,
  },
  markerContainerSelected: {
    transform: [{ scale: 1.18 }],
  },
  markerBody: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 40,
    borderWidth: 2,
    borderColor: LightColors.bgSurface,
    ...Shadow.float,
  },
  markerText: {
    color: LightColors.textInverse,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  markerTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: LightColors.primary,
    marginTop: -1,
  },
});
