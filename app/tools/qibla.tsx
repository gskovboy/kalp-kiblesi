import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Magnetometer } from 'expo-sensors';
import { Colors, Shadow } from '@/constants/theme';
import Svg, { Circle, G, Text as SvgText, Line, Polygon } from 'react-native-svg';

// Mecca coordinates
const MECCA_LAT = 21.4225;
const MECCA_LNG = 39.8262;

// Istanbul default (fallback)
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

function CompassSvg({ heading, qiblaAngle }: { heading: number; qiblaAngle: number }) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const r = 120;
  const labels = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];

  return (
    <Svg width={size} height={size}>
      {/* Outer ring */}
      <Circle cx={cx} cy={cy} r={r + 16} fill={Colors.card} stroke={Colors.border} strokeWidth={1} />
      <Circle cx={cx} cy={cy} r={r} fill={Colors.background} />

      {/* Degree marks */}
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i * 10 * Math.PI) / 180;
        const inner = i % 3 === 0 ? r - 14 : r - 8;
        const x1 = cx + r * Math.sin(angle);
        const y1 = cy - r * Math.cos(angle);
        const x2 = cx + inner * Math.sin(angle);
        const y2 = cy - inner * Math.cos(angle);
        return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={Colors.border} strokeWidth={i % 9 === 0 ? 2 : 1} />;
      })}

      {/* Cardinal directions */}
      {labels.map((label, i) => {
        const angle = (i * 45 * Math.PI) / 180;
        const lr = r - 28;
        const x = cx + lr * Math.sin(angle);
        const y = cy - lr * Math.cos(angle);
        return (
          <SvgText key={label} x={x} y={y + 5} textAnchor="middle" fill={i === 0 ? Colors.error : Colors.textLight} fontSize={i % 2 === 0 ? 13 : 10} fontWeight={i === 0 ? '800' : '600'}>
            {label}
          </SvgText>
        );
      })}

      {/* Compass needle (North) */}
      <G rotation={-heading} origin={`${cx},${cy}`}>
        <Polygon
          points={`${cx},${cy - 85} ${cx - 8},${cy} ${cx},${cy - 40}`}
          fill={Colors.error}
          opacity={0.9}
        />
        <Polygon
          points={`${cx},${cy + 85} ${cx - 8},${cy} ${cx},${cy + 40}`}
          fill={Colors.textMuted}
          opacity={0.7}
        />
        <Circle cx={cx} cy={cy} r={8} fill={Colors.card} stroke={Colors.border} strokeWidth={1.5} />
      </G>

      {/* Qibla direction */}
      <G rotation={qiblaAngle - heading} origin={`${cx},${cy}`}>
        <Polygon
          points={`${cx},${cy - 95} ${cx - 5},${cy - 70} ${cx + 5},${cy - 70}`}
          fill={Colors.gold}
        />
        <Line x1={cx} y1={cy - 70} x2={cx} y2={cy + 10} stroke={Colors.gold} strokeWidth={2.5} strokeDasharray="6,4" />
      </G>

      {/* Center */}
      <Circle cx={cx} cy={cy} r={5} fill={Colors.primary} />
    </Svg>
  );
}

export default function QiblaScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [heading, setHeading] = useState(0);
  const [qiblaAngle] = useState(calculateQiblaAngle(DEFAULT_LAT, DEFAULT_LNG));
  const [sensorAvailable, setSensorAvailable] = useState(true);

  useEffect(() => {
    let sub: ReturnType<typeof Magnetometer.addListener>;
    Magnetometer.isAvailableAsync().then((available) => {
      if (!available) { setSensorAvailable(false); return; }
      Magnetometer.setUpdateInterval(100);
      sub = Magnetometer.addListener(({ x, y }) => {
        let angle = Math.atan2(y, x) * (180 / Math.PI);
        angle = (angle + 360) % 360;
        setHeading(Math.round(angle));
      });
    });
    return () => { if (sub) sub.remove(); };
  }, []);

  const qiblaDiff = Math.round(((qiblaAngle - heading) + 360) % 360);
  const isAligned = qiblaDiff < 5 || qiblaDiff > 355;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kıble Bulucu</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* Alignment indicator */}
        <View style={[styles.alignmentBadge, isAligned && styles.alignmentBadgeActive]}>
          <Ionicons name={isAligned ? 'checkmark-circle' : 'compass'} size={18} color={isAligned ? Colors.success : Colors.gold} />
          <Text style={[styles.alignmentText, isAligned && styles.alignmentTextActive]}>
            {isAligned ? 'Kıbleye Hizalandı!' : 'Telefonu döndürün'}
          </Text>
        </View>

        {/* Compass */}
        <View style={styles.compassContainer}>
          <CompassSvg heading={heading} qiblaAngle={qiblaAngle} />
        </View>

        {/* Info Cards */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Mevcut Yön</Text>
            <Text style={styles.infoValue}>{heading}°</Text>
          </View>
          <View style={[styles.infoCard, styles.qiblaInfoCard]}>
            <Ionicons name="location" size={16} color={Colors.gold} />
            <Text style={styles.infoLabel}>Kıble Yönü</Text>
            <Text style={[styles.infoValue, styles.qiblaValue]}>{Math.round(qiblaAngle)}°</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Fark</Text>
            <Text style={[styles.infoValue, { color: isAligned ? Colors.success : Colors.text }]}>
              {qiblaDiff}°
            </Text>
          </View>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.error }]} />
            <Text style={styles.legendText}>Kuzey (K)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.gold }]} />
            <Text style={styles.legendText}>Kıble Yönü</Text>
          </View>
        </View>

        {!sensorAvailable && (
          <View style={styles.warningBanner}>
            <Ionicons name="warning-outline" size={16} color={Colors.warning} />
            <Text style={styles.warningText}>Manyetometre sensörü bulunamadı. Değerler yaklaşıktır.</Text>
          </View>
        )}

        <View style={styles.locationNote}>
          <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
          <Text style={styles.locationNoteText}>İstanbul konumu kullanılıyor</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: Colors.text },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  alignmentBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.amber50, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, marginBottom: 20, borderWidth: 1, borderColor: Colors.goldLight },
  alignmentBadgeActive: { backgroundColor: Colors.green50, borderColor: Colors.green200 },
  alignmentText: { fontSize: 14, color: Colors.gold, fontWeight: '600' },
  alignmentTextActive: { color: Colors.success },
  compassContainer: { ...Shadow.lg, borderRadius: 150, backgroundColor: Colors.card, padding: 10 },
  infoRow: { flexDirection: 'row', gap: 10, marginTop: 24, width: '100%' },
  infoCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 14, padding: 14, alignItems: 'center', ...Shadow.sm, borderWidth: 1, borderColor: Colors.border },
  qiblaInfoCard: { borderColor: Colors.goldLight, backgroundColor: Colors.amber50 },
  infoLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '500', marginBottom: 4 },
  infoValue: { fontSize: 20, fontWeight: '800', color: Colors.text },
  qiblaValue: { color: Colors.gold },
  legend: { flexDirection: 'row', gap: 20, marginTop: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: Colors.textLight, fontWeight: '500' },
  warningBanner: { flexDirection: 'row', gap: 8, backgroundColor: Colors.amber50, borderRadius: 12, padding: 12, marginTop: 16, borderWidth: 1, borderColor: Colors.goldLight },
  warningText: { flex: 1, fontSize: 12, color: Colors.goldDark, lineHeight: 18 },
  locationNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  locationNoteText: { fontSize: 12, color: Colors.textMuted },
});
