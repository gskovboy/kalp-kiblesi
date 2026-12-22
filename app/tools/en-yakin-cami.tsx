import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColors } from '@/contexts/ThemeContext';

interface Mosque {
  id: string;
  name: string;
  address: string;
  distance?: string;
  distanceMeters?: number;
  lat: number;
  lng: number;
}

// Default mosques for Istanbul (fallback when location/network is unavailable)
const DEFAULT_MOSQUES: Mosque[] = [
  { id: '1', name: 'Sultanahmet Camii', address: 'Atmeydanı Cd. No:7, 34122 Fatih/İstanbul', distance: '~2.1 km', lat: 41.0054, lng: 28.9768 },
  { id: '2', name: 'Ayasofya-i Kebir Cami-i Şerifi', address: 'Sultan Ahmet, Ayasofya Meydanı No:1, Fatih/İstanbul', distance: '~2.3 km', lat: 41.0086, lng: 28.9802 },
  { id: '3', name: 'Süleymaniye Camii', address: 'Süleymaniye, Prof. Sıddık Sami Onar Cd., Fatih/İstanbul', distance: '~3.5 km', lat: 41.0160, lng: 28.9640 },
  { id: '4', name: 'Fatih Camii', address: 'Ali Kuşçu, Hattat Nafiz Cd., Fatih/İstanbul', distance: '~4.2 km', lat: 41.0197, lng: 28.9500 },
  { id: '5', name: 'Eyüp Sultan Camii', address: 'Merkez, Cami Kebir Sk., Eyüpsultan/İstanbul', distance: '~7.8 km', lat: 41.0486, lng: 28.9339 },
];

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function querySingleOverpassEndpoint(
  endpoint: string,
  query: string,
  latitude: number,
  longitude: number,
  fallbackCity: string
): Promise<{ mosques: Mosque[]; ok: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        Accept: 'application/json',
        'User-Agent': 'KalpKiblesi/1.0 (https://vestark.com/kalpkiblesi)',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    if (!response.ok) return { mosques: [], ok: false };
    const json = await response.json();
    if (!Array.isArray(json?.elements)) return { mosques: [], ok: false };

    const elements: OverpassElement[] = json.elements;
    const seenNames = new Set<string>();
    const mapped: Mosque[] = [];

    for (const el of elements) {
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat == null || lng == null) continue;

      const tags = el.tags ?? {};
      const name = (tags['name:tr'] || tags.name || '').trim();
      if (!name) continue;

      const normKey = name.toLocaleLowerCase('tr-TR');
      if (seenNames.has(normKey)) continue;
      seenNames.add(normKey);

      const streetPart = [
        tags['addr:street'],
        tags['addr:housenumber'] ? `No:${tags['addr:housenumber']}` : undefined,
      ]
        .filter(Boolean)
        .join(' ');
      const areaPart = [
        tags['addr:neighbourhood'] || tags['addr:suburb'],
        tags['addr:district'] || tags['addr:city'] || fallbackCity,
      ]
        .filter(Boolean)
        .join('/');

      const address = [streetPart, areaPart].filter(Boolean).join(', ') || fallbackCity;
      const distanceMeters = calculateDistanceMeters(latitude, longitude, lat, lng);

      mapped.push({
        id: `${el.type}_${el.id}`,
        name,
        address,
        distance: formatDistance(distanceMeters),
        distanceMeters,
        lat,
        lng,
      });
    }

    mapped.sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
    return { mosques: mapped.slice(0, 25), ok: true };
  } catch {
    return { mosques: [], ok: false };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNearbyMosquesFromOSM(
  latitude: number,
  longitude: number,
  fallbackCity: string
): Promise<Mosque[]> {
  const query = `
[out:json][timeout:18];
(
  node["amenity"="place_of_worship"]["religion"="muslim"](around:3000,${latitude},${longitude});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:3000,${latitude},${longitude});
);
out center tags 35;
`.trim();

  return new Promise<Mosque[]>((resolve, reject) => {
    let settled = false;
    let remaining = OVERPASS_ENDPOINTS.length;
    let anySuccess = false;

    for (const endpoint of OVERPASS_ENDPOINTS) {
      querySingleOverpassEndpoint(endpoint, query, latitude, longitude, fallbackCity)
        .then(({ mosques, ok }) => {
          if (settled) return;
          if (ok) anySuccess = true;
          if (mosques.length > 0) {
            settled = true;
            resolve(mosques);
            return;
          }
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            if (anySuccess) {
              resolve([]);
            } else {
              reject(new Error('OSM_UNAVAILABLE'));
            }
          }
        })
        .catch(() => {
          if (settled) return;
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            if (anySuccess) {
              resolve([]);
            } else {
              reject(new Error('OSM_UNAVAILABLE'));
            }
          }
        });
    }
  });
}

function MosqueCard({ mosque, C }: { mosque: Mosque; C: ThemeColors }) {
  const handleDirections = () => {
    const url = Platform.OS === 'ios'
      ? `https://maps.apple.com/?daddr=${mosque.lat},${mosque.lng}&dirflg=w`
      : `https://www.google.com/maps/dir/?api=1&destination=${mosque.lat},${mosque.lng}`;
    Linking.openURL(url);
  };

  const styles = makeStyles(C);

  return (
    <View style={styles.mosqueCard}>
      <View style={styles.mosqueIconWrapper}>
        <Text style={styles.mosqueIcon}>🕌</Text>
      </View>
      <View style={styles.mosqueInfo}>
        <Text style={styles.mosqueName}>{mosque.name}</Text>
        <Text style={styles.mosqueAddress} numberOfLines={2}>{mosque.address}</Text>
        {mosque.distance && (
          <View style={styles.distanceBadge}>
            <Ionicons name="location-outline" size={12} color={C.primary} />
            <Text style={styles.distanceText}>{mosque.distance}</Text>
          </View>
        )}
      </View>
      <TouchableOpacity style={styles.directionsBtn} onPress={handleDirections}>
        <Ionicons name="navigate-outline" size={18} color={C.primary} />
      </TouchableOpacity>
    </View>
  );
}

export default function EnYakinCamiScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [mosques, setMosques] = useState<Mosque[]>(DEFAULT_MOSQUES);
  const [loading, setLoading] = useState(true);
  const [isLiveResults, setIsLiveResults] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [locationCity, setLocationCity] = useState('Konum alınıyor...');
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);

  const styles = makeStyles(C);

  const loadNearbyMosques = useCallback(async (forceRefresh: boolean = false) => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setIsLiveResults(false);
        setLocationCity('İstanbul (Varsayılan)');
        setStatusMessage('Konum izni verilmediği için örnek camiler gösteriliyor.');
        setMosques(DEFAULT_MOSQUES);
        return;
      }

      let loc: Location.LocationObject | null = null;
      try {
        loc = await Promise.race<Location.LocationObject | null>([
          Location.getCurrentPositionAsync({
            accuracy: forceRefresh ? Location.Accuracy.High : Location.Accuracy.Balanced,
          }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
        ]);
      } catch {
        loc = null;
      }
      if (!loc) {
        loc = await Location.getLastKnownPositionAsync();
      }
      if (!loc) {
        throw new Error('LOCATION_UNAVAILABLE');
      }

      const { latitude, longitude } = loc.coords;
      setUserCoords({ latitude, longitude });

      let cityLabel = 'Konumunuz';
      try {
        const rev = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (rev.length > 0) {
          const district = rev[0].district || rev[0].subregion;
          const city = rev[0].city || rev[0].region;
          cityLabel = [district, city].filter(Boolean).join(', ') || 'Konumunuz';
        }
      } catch {
        // Keep fallback city label
      }
      setLocationCity(cityLabel);

      try {
        const liveMosques = await fetchNearbyMosquesFromOSM(latitude, longitude, cityLabel);
        if (liveMosques.length > 0) {
          setMosques(liveMosques);
          setIsLiveResults(true);
        } else {
          setIsLiveResults(false);
          setStatusMessage('3 km çevrede kayıtlı cami bulunamadı. Google Maps üzerinden arayabilirsiniz.');
          setMosques([]);
        }
      } catch {
        setIsLiveResults(false);
        setStatusMessage('Canlı cami servisine şu an ulaşılamıyor. İnternetinizi kontrol edip yenileyin.');
        setMosques(DEFAULT_MOSQUES);
      }
    } catch {
      setIsLiveResults(false);
      setLocationCity('İstanbul (Varsayılan)');
      setStatusMessage('Konum alınamadı. Varsayılan liste gösteriliyor.');
      setMosques(DEFAULT_MOSQUES);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNearbyMosques();
  }, [loadNearbyMosques]);

  const handleOpenMaps = () => {
    if (Platform.OS === 'ios') {
      if (userCoords) {
        Linking.openURL(
          `https://maps.apple.com/?q=Cami&sll=${userCoords.latitude},${userCoords.longitude}`
        );
      } else {
        Linking.openURL('https://maps.apple.com/?q=Cami');
      }
      return;
    }
    if (userCoords) {
      Linking.openURL(
        `https://www.google.com/maps/search/cami/@${userCoords.latitude},${userCoords.longitude},15z`
      );
    } else {
      Linking.openURL('https://www.google.com/maps/search/cami+yakınımda/');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>En Yakın Cami</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Location Banner */}
      <View style={styles.locationBanner}>
        <View style={styles.locationLeft}>
          <Ionicons name="location" size={18} color={C.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.locationLabel}>Konum</Text>
            <Text style={styles.locationCity} numberOfLines={1}>{locationCity}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.locateBtn}
          onPress={() => loadNearbyMosques(true)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={C.primary} />
          ) : (
            <>
              <Ionicons name="locate-outline" size={14} color={C.primary} />
              <Text style={styles.locateBtnText}>Güncelle</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Open in Maps Button */}
      <TouchableOpacity style={styles.mapsBtn} onPress={handleOpenMaps}>
        <Ionicons name="map-outline" size={18} color={C.gold} />
        <Text style={styles.mapsBtnText}>{'Google Maps\'te Aç'}</Text>
        <Ionicons name="open-outline" size={16} color={C.gold} />
      </TouchableOpacity>

      {statusMessage && (
        <View style={styles.statusBanner}>
          <Ionicons name="information-circle-outline" size={16} color={C.textMuted} />
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      )}

      {loading && mosques.length === 0 ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Yakındaki camiler aranıyor...</Text>
        </View>
      ) : (
        <FlatList
          data={mosques}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            mosques.length > 0 ? (
              <Text style={styles.listHeader}>
                {isLiveResults
                  ? `Yakınımdaki Camiler (${mosques.length} • OpenStreetMap)`
                  : 'Önerilen Camiler'}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🕌</Text>
                <Text style={styles.emptyText}>Bu bölgede kayıtlı cami bulunamadı.</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => <MosqueCard mosque={item} C={C} />}
        />
      )}
    </View>
  );
}

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: C.text },
  locationBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginBottom: 10, backgroundColor: C.card, borderRadius: 16, padding: 14, ...Shadow.sm, borderWidth: 1, borderColor: C.border, gap: 10 },
  locationLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  locationLabel: { fontSize: 11, color: C.textMuted, fontWeight: '500' },
  locationCity: { fontSize: 14, color: C.text, fontWeight: '700' },
  locateBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.green50, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  locateBtnText: { fontSize: 12, color: C.primary, fontWeight: '600' },
  mapsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 20, marginBottom: 10, backgroundColor: C.amber50, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.goldLight },
  mapsBtnText: { fontSize: 15, color: C.goldDark, fontWeight: '700', flex: 1, textAlign: 'center' },
  statusBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, marginBottom: 10, backgroundColor: C.card, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: C.border },
  statusText: { flex: 1, fontSize: 12, color: C.textMuted, lineHeight: 17 },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 14, color: C.textMuted },
  emptyState: { alignItems: 'center', padding: 36, gap: 10 },
  emptyEmoji: { fontSize: 42 },
  emptyText: { fontSize: 14, color: C.textMuted, textAlign: 'center' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  listHeader: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 6 },
  mosqueCard: { backgroundColor: C.card, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, ...Shadow.sm, borderWidth: 1, borderColor: C.border },
  mosqueIconWrapper: { width: 50, height: 50, borderRadius: 14, backgroundColor: C.green50, alignItems: 'center', justifyContent: 'center' },
  mosqueIcon: { fontSize: 26 },
  mosqueInfo: { flex: 1 },
  mosqueName: { fontSize: 15, fontWeight: '700', color: C.text, marginBottom: 3 },
  mosqueAddress: { fontSize: 12, color: C.textMuted, lineHeight: 18, marginBottom: 6 },
  distanceBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  distanceText: { fontSize: 12, color: C.primary, fontWeight: '600' },
  directionsBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.green50, alignItems: 'center', justifyContent: 'center' },
});
