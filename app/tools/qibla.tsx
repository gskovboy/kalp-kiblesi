import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Magnetometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColors } from '@/contexts/ThemeContext';
import Svg, { Circle, G, Text as SvgText, Line, Polygon } from 'react-native-svg';

// Mecca coordinates
const MECCA_LAT = 21.4225;
const MECCA_LNG = 39.8262;

// Istanbul fallback
const DEFAULT_LAT = 41.0082;
const DEFAULT_LNG = 28.9784;

function calculateQiblaAngle(userLat: number, userLng: number): number {
  const lat1 = (userLat * Math.PI) / 180;
  const lat2 = (MECCA_LAT * Math.PI) / 180;
  const dLng = ((MECCA_LNG - userLng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const angle = (Math.atan2(y, x) * 180) / Math.PI;
  return (angle + 360) % 360;
}

function CompassSvg({ heading, qiblaAngle, C }: { heading: number; qiblaAngle: number; C: ThemeColors }) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const r = 120;
  const labels = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];

  return (
    <Svg width={size} height={size}>
      {/* Outer ring */}
      <Circle cx={cx} cy={cy} r={r + 16} fill={C.card} stroke={C.border} strokeWidth={1} />
      <Circle cx={cx} cy={cy} r={r} fill={C.background} />

      {/* Degree marks */}
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i * 10 * Math.PI) / 180;
        const inner = i % 3 === 0 ? r - 14 : r - 8;
        const x1 = cx + r * Math.sin(angle);
        const y1 = cy - r * Math.cos(angle);
        const x2 = cx + inner * Math.sin(angle);
        const y2 = cy - inner * Math.cos(angle);
        return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.border} strokeWidth={i % 9 === 0 ? 2 : 1} />;
      })}

      {/* Cardinal directions */}
      {labels.map((label, i) => {
        const angle = (i * 45 * Math.PI) / 180;
        const lr = r - 28;
        const x = cx + lr * Math.sin(angle);
        const y = cy - lr * Math.cos(angle);
        return (
          <SvgText key={label} x={x} y={y + 5} textAnchor="middle" fill={i === 0 ? C.error : C.textLight} fontSize={i % 2 === 0 ? 13 : 10} fontWeight={i === 0 ? '800' : '600'}>
            {label}
          </SvgText>
        );
      })}

      {/* Compass needle (North) */}
      <G rotation={-heading} origin={`${cx},${cy}`}>
        <Polygon
          points={`${cx},${cy - 85} ${cx - 8},${cy} ${cx},${cy - 40}`}
          fill={C.error}
          opacity={0.9}
        />
        <Polygon
          points={`${cx},${cy + 85} ${cx - 8},${cy} ${cx},${cy + 40}`}
          fill={C.textMuted}
          opacity={0.7}
        />
        <Circle cx={cx} cy={cy} r={8} fill={C.card} stroke={C.border} strokeWidth={1.5} />
      </G>

      {/* Qibla direction */}
      <G rotation={qiblaAngle - heading} origin={`${cx},${cy}`}>
        <Polygon
          points={`${cx},${cy - 95} ${cx - 5},${cy - 70} ${cx + 5},${cy - 70}`}
          fill={C.gold}
        />
        <Line x1={cx} y1={cy - 70} x2={cx} y2={cy + 10} stroke={C.gold} strokeWidth={2.5} strokeDasharray="6,4" />
      </G>

      {/* Center */}
      <Circle cx={cx} cy={cy} r={5} fill={C.primary} />
    </Svg>
  );
}

type LocationStatus = 'requesting' | 'granted' | 'denied' | 'fallback';

export default function QiblaScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [heading, setHeading] = useState(0);
  const [qiblaAngle, setQiblaAngle] = useState<number | null>(null);
  const [sensorAvailable, setSensorAvailable] = useState(true);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('requesting');
  const [locationLabel, setLocationLabel] = useState('Konum alınıyor...');

  // Request location and compute real Qibla angle
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          // Permission denied — use Istanbul fallback
          setQiblaAngle(calculateQiblaAngle(DEFAULT_LAT, DEFAULT_LNG));
          setLocationStatus('denied');
          setLocationLabel('İzin verilmedi — İstanbul kullanılıyor');
          return;
        }

        setLocationStatus('requesting');
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const { latitude, longitude } = loc.coords;
        const angle = calculateQiblaAngle(latitude, longitude);
        setQiblaAngle(angle);
        setLocationStatus('granted');

        // Reverse geocode to get city name
        try {
          const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
          const cityName = place?.city || place?.district || place?.region || `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
          setLocationLabel(cityName);
        } catch {
          setLocationLabel(`${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`);
        }
      } catch {
        // Any error — fall back to Istanbul
        setQiblaAngle(calculateQiblaAngle(DEFAULT_LAT, DEFAULT_LNG));
        setLocationStatus('fallback');
        setLocationLabel('İstanbul kullanılıyor');
      }
    })();
  }, []);

  // Compass heading: prefer Expo Location fused heading, fallback to Magnetometer
  useEffect(() => {
    let active = true;
    let headingSub: Location.LocationSubscription | null = null;
    let magSub: ReturnType<typeof Magnetometer.addListener> | null = null;

    const startMagnetometerFallback = async () => {
      const available = await Magnetometer.isAvailableAsync();
      if (!active) return;
      if (!available) {
        setSensorAvailable(false);
        return;
      }
      Magnetometer.setUpdateInterval(100);
      magSub = Magnetometer.addListener(({ x, y }) => {
        // Device upright/flat: +Y is phone top, +X is phone right -> clockwise azimuth from North is atan2(-x, y)
        let angle = Math.atan2(-x, y) * (180 / Math.PI);
        angle = (angle + 360) % 360;
        setHeading(Math.round(angle));
      });
    };

    (async () => {
      try {
        headingSub = await Location.watchHeadingAsync((data) => {
          if (!active) return;
          const raw = data.trueHeading >= 0 ? data.trueHeading : data.magHeading;
          if (typeof raw === 'number' && !Number.isNaN(raw)) {
            setHeading(Math.round(((raw % 360) + 360) % 360));
          }
        });
      } catch {
        await startMagnetometerFallback();
      }
    })();

    return () => {
      active = false;
      headingSub?.remove();
      magSub?.remove();
    };
  }, []);

  const resolvedAngle = qiblaAngle ?? calculateQiblaAngle(DEFAULT_LAT, DEFAULT_LNG);
  const qiblaDiff = Math.round(((resolvedAngle - heading) + 360) % 360);
  const isAligned = qiblaDiff < 5 || qiblaDiff > 355;
  const isLoading = qiblaAngle === null;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background }]}>
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card, ...Shadow.sm }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>{'Kıble Bulucu'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* Alignment indicator */}
        <View style={[
          styles.alignmentBadge,
          { backgroundColor: C.amber50, borderColor: C.goldLight },
          isAligned && !isLoading && { backgroundColor: C.green50, borderColor: C.green200 },
        ]}>
          {isLoading ? (
            <ActivityIndicator size="small" color={C.primary} />
          ) : (
            <Ionicons name={isAligned ? 'checkmark-circle' : 'compass'} size={18} color={isAligned ? C.success : C.gold} />
          )}
          <Text style={[
            styles.alignmentText,
            { color: C.gold },
            isAligned && !isLoading && { color: C.success },
          ]}>
            {isLoading ? 'Konum hesaplanıyor...' : isAligned ? 'Kıbleye Hizalandı!' : 'Telefonu döndürün'}
          </Text>
        </View>

        {/* Compass */}
        <View style={[styles.compassContainer, { backgroundColor: C.card, ...Shadow.lg }]}>
          <CompassSvg heading={heading} qiblaAngle={resolvedAngle} C={C} />
        </View>

        {/* Info Cards */}
        <View style={styles.infoRow}>
          <View style={[styles.infoCard, { backgroundColor: C.card, borderColor: C.border, ...Shadow.sm }]}>
            <Text style={[styles.infoLabel, { color: C.textMuted }]}>{'Mevcut Yön'}</Text>
            <Text style={[styles.infoValue, { color: C.text }]}>{heading}°</Text>
          </View>
          <View style={[styles.infoCard, { backgroundColor: C.amber50, borderColor: C.goldLight, ...Shadow.sm }]}>
            <Ionicons name="location" size={16} color={C.gold} />
            <Text style={[styles.infoLabel, { color: C.textMuted }]}>{'Kıble Yönü'}</Text>
            <Text style={[styles.infoValue, { color: C.gold }]}>
              {isLoading ? '...' : `${Math.round(resolvedAngle)}°`}
            </Text>
          </View>
          <View style={[styles.infoCard, { backgroundColor: C.card, borderColor: C.border, ...Shadow.sm }]}>
            <Text style={[styles.infoLabel, { color: C.textMuted }]}>Fark</Text>
            <Text style={[styles.infoValue, { color: isAligned && !isLoading ? C.success : C.text }]}>
              {isLoading ? '...' : `${qiblaDiff}°`}
            </Text>
          </View>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.error }]} />
            <Text style={[styles.legendText, { color: C.textLight }]}>{'Kuzey (K)'}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.gold }]} />
            <Text style={[styles.legendText, { color: C.textLight }]}>{'Kıble Yönü'}</Text>
          </View>
        </View>

        {!sensorAvailable && (
          <View style={[styles.warningBanner, { backgroundColor: C.amber50, borderColor: C.goldLight }]}>
            <Ionicons name="warning-outline" size={16} color={C.warning} />
            <Text style={[styles.warningText, { color: C.goldDark }]}>{'Manyetometre sensörü bulunamadı. Değerler yaklaşıktır.'}</Text>
          </View>
        )}

        {/* Location status note */}
        <View style={styles.locationNote}>
          <Ionicons
            name={locationStatus === 'granted' ? 'location' : 'location-outline'}
            size={14}
            color={locationStatus === 'granted' ? C.success : C.textMuted}
          />
          <Text style={[styles.locationNoteText, { color: locationStatus === 'granted' ? C.success : C.textMuted }]}>
            {locationLabel}
          </Text>
          {locationStatus === 'denied' && (
            <TouchableOpacity onPress={async () => {
              const { status } = await Location.requestForegroundPermissionsAsync();
              if (status === 'granted') {
                const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                const angle = calculateQiblaAngle(loc.coords.latitude, loc.coords.longitude);
                setQiblaAngle(angle);
                setLocationStatus('granted');
                try {
                  const [place] = await Location.reverseGeocodeAsync(loc.coords);
                  setLocationLabel(place?.city || place?.district || `${loc.coords.latitude.toFixed(2)}°`);
                } catch {
                  setLocationLabel(`${loc.coords.latitude.toFixed(2)}°, ${loc.coords.longitude.toFixed(2)}°`);
                }
              }
            }}>
              <Text style={[styles.retryText, { color: C.primary }]}>{'İzin Ver'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  alignmentBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 20, borderWidth: 1 },
  alignmentText: { fontSize: 14, fontWeight: '600' },
  compassContainer: { borderRadius: 150, padding: 10 },
  infoRow: { flexDirection: 'row', gap: 10, marginTop: 24, width: '100%' },
  infoCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1 },
  infoLabel: { fontSize: 11, fontWeight: '500', marginBottom: 4 },
  infoValue: { fontSize: 20, fontWeight: '800' },
  legend: { flexDirection: 'row', gap: 20, marginTop: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '500' },
  warningBanner: { flexDirection: 'row', gap: 8, borderRadius: 12, padding: 12, marginTop: 16, borderWidth: 1, alignItems: 'flex-start' },
  warningText: { flex: 1, fontSize: 12, lineHeight: 18 },
  locationNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  locationNoteText: { fontSize: 12 },
  retryText: { fontSize: 12, fontWeight: '700', marginLeft: 4 },
});
