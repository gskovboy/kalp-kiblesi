import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Linking,
  ActivityIndicator,
  Alert,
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
  lat?: number;
  lng?: number;
}

// Default mosques for Istanbul (fallback)
const DEFAULT_MOSQUES: Mosque[] = [
  { id: '1', name: 'Sultanahmet Camii', address: 'Atmeydanı Cd. No:7, 34122 Fatih/İstanbul', distance: '~2.1 km', lat: 41.0054, lng: 28.9768 },
  { id: '2', name: 'Ayasofya Camii', address: 'Ayasofya Meydanı No:1, 34122 Fatih/İstanbul', distance: '~2.3 km', lat: 41.0086, lng: 28.9802 },
  { id: '3', name: 'Süleymaniye Camii', address: 'Süleymaniye, 34116 Fatih/İstanbul', distance: '~3.5 km', lat: 41.0160, lng: 28.9640 },
  { id: '4', name: 'Fatih Camii', address: 'Fatih, 34083 Fatih/İstanbul', distance: '~4.2 km', lat: 41.0197, lng: 28.9500 },
  { id: '5', name: 'Eyüpsultan Camii', address: 'Camii Kebir Cd. No:3, 34050 Eyüpsultan/İstanbul', distance: '~7.8 km', lat: 41.0486, lng: 28.9339 },
];

function MosqueCard({ mosque, C }: { mosque: Mosque; C: ThemeColors }) {
  const handleDirections = () => {
    if (mosque.lat && mosque.lng) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${mosque.lat},${mosque.lng}&destination_place_id=${mosque.name}`;
      Linking.openURL(url);
    } else {
      const query = encodeURIComponent(`${mosque.name} ${mosque.address}`);
      Linking.openURL(`https://www.google.com/maps/search/${query}`);
    }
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
  const [mosques] = useState<Mosque[]>(DEFAULT_MOSQUES);
  const [loading, setLoading] = useState(false);
  const [locationPermission, setLocationPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [locationCity, setLocationCity] = useState('İstanbul (Varsayılan)');

  const styles = makeStyles(C);

  const requestLocation = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationPermission('denied');
        setLoading(false);
        return;
      }
      setLocationPermission('granted');
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      // With real location we'd call a mosque API, for now use defaults with updated note
      const rev = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      if (rev.length > 0) {
        const city = rev[0].city || rev[0].subregion || 'Konumunuz';
        setLocationCity(city);
      }
    } catch {
      Alert.alert('Hata', 'Konum alınamadı. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenMaps = () => {
    Linking.openURL('https://www.google.com/maps/search/cami+yakınımda/');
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
          <View>
            <Text style={styles.locationLabel}>Konum</Text>
            <Text style={styles.locationCity}>{locationCity}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.locateBtn} onPress={requestLocation} disabled={loading}>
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

      <FlatList
        data={mosques}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.listHeader}>
            {locationPermission === 'granted' ? 'Yakınımdaki Camiler' : 'Önerilen Camiler'}
          </Text>
        }
        renderItem={({ item }) => <MosqueCard mosque={item} C={C} />}
      />
    </View>
  );
}

const makeStyles = (C: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: C.text },
  locationBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginBottom: 10, backgroundColor: C.card, borderRadius: 16, padding: 14, ...Shadow.sm, borderWidth: 1, borderColor: C.border },
  locationLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  locationLabel: { fontSize: 11, color: C.textMuted, fontWeight: '500' },
  locationCity: { fontSize: 14, color: C.text, fontWeight: '700' },
  locateBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.green50, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  locateBtnText: { fontSize: 12, color: C.primary, fontWeight: '600' },
  mapsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 20, marginBottom: 12, backgroundColor: C.amber50, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.goldLight },
  mapsBtnText: { fontSize: 15, color: C.goldDark, fontWeight: '700', flex: 1, textAlign: 'center' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  listHeader: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 12 },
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
