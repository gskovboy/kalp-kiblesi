import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Share,
  Modal,
  TextInput,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { FRIDAY_MESSAGES, FridayMessage } from '@/constants/islamicData';
import Svg, { Circle, Polygon, G } from 'react-native-svg';
import type { ThemeColors } from '@/contexts/ThemeContext';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 52) / 2;

function MessageCard({
  message,
  onShare,
  onCustomize,
  C,
}: {
  message: FridayMessage;
  onShare: (m: FridayMessage) => void;
  onCustomize: (m: FridayMessage) => void;
  C: ThemeColors;
}) {
  const handleShare = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onShare(message);
  };

  const handleCustomize = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCustomize(message);
  };

  return (
    <View style={[styles.card, { backgroundColor: message.gradient[0] }]}>
      <Svg style={StyleSheet.absoluteFillObject} width="100%" height="100%" opacity={0.1}>
        <Circle cx="80%" cy="20%" r="50" stroke="#fff" strokeWidth="1" fill="none" />
        <Circle cx="20%" cy="80%" r="40" stroke="#fff" strokeWidth="1" fill="none" />
        <G>
          <Polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" stroke="#fff" fill="none" strokeWidth="0.5" />
        </G>
      </Svg>
      {message.arabicQuote && (
        <Text style={styles.cardArabic}>{message.arabicQuote}</Text>
      )}
      <Text style={styles.cardMessage} numberOfLines={4}>{message.message}</Text>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.cardBtn} onPress={handleCustomize}>
          <Ionicons name="create-outline" size={14} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cardBtn, styles.shareCardBtn]} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={14} color="rgba(255,255,255,0.9)" />
          <Text style={styles.cardBtnText}>Paylaş</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function CumaMesajlariScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const [customModal, setCustomModal] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<FridayMessage | null>(null);
  const [customText, setCustomText] = useState('');

  const handleShare = async (message: FridayMessage) => {
    try {
      await Share.share({
        message: `${message.arabicQuote ? message.arabicQuote + '\n\n' : ''}${message.message}\n\n\u{1F319} Hayırlı Cumalar! #CumaMübarek #KalpKıblesi`,
      });
    } catch {}
  };

  const handleCustomize = (message: FridayMessage) => {
    setSelectedMessage(message);
    setCustomText(message.message);
    setCustomModal(true);
  };

  const handleShareCustom = async () => {
    if (!customText.trim()) return;
    try {
      await Share.share({
        message: `${customText.trim()}\n\n\u{1F319} Hayırlı Cumalar! #CumaMübarek #KalpKıblesi`,
      });
    } catch {}
    setCustomModal(false);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background }]}>
      <View style={styles.header}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.card }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Cuma Mesajları</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Info Banner */}
      <View style={[styles.infoBanner, { backgroundColor: C.green50, borderColor: C.green100 }]}>
        <Text style={[styles.infoText, { color: C.primaryDark }]}>Hazır mesajları paylaşın veya kişiselleştirin {'\u{1F319}'}</Text>
      </View>

      <FlatList
        data={FRIDAY_MESSAGES}
        keyExtractor={(m) => m.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => (
          <MessageCard
            message={item}
            onShare={handleShare}
            onCustomize={handleCustomize}
            C={C}
          />
        )}
      />

      {/* Customize Modal */}
      <Modal visible={customModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCustomModal(false)}>
        <View style={[styles.customModal, { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: C.background }]}>
          <View style={[styles.customModalHeader, { borderBottomColor: C.border }]}>
            <TouchableOpacity onPress={() => setCustomModal(false)}>
              <Ionicons name="close" size={24} color={C.text} />
            </TouchableOpacity>
            <Text style={[styles.customModalTitle, { color: C.text }]}>Mesajı Düzenle</Text>
            <TouchableOpacity style={[styles.customShareBtn, { backgroundColor: C.primary }]} onPress={handleShareCustom}>
              <Text style={styles.customShareBtnText}>Paylaş</Text>
            </TouchableOpacity>
          </View>

          {selectedMessage && (
            <View style={[styles.previewCard, { backgroundColor: selectedMessage.gradient[0] }]}>
              {selectedMessage.arabicQuote && (
                <Text style={styles.previewArabic}>{selectedMessage.arabicQuote}</Text>
              )}
              <Text style={styles.previewText}>{customText || selectedMessage.message}</Text>
            </View>
          )}

          <View style={styles.customFormArea}>
            <Text style={[styles.customLabel, { color: C.text }]}>Mesajınızı Düzenleyin</Text>
            <TextInput
              style={[styles.customInput, { backgroundColor: C.card, color: C.text, borderColor: C.border }]}
              value={customText}
              onChangeText={setCustomText}
              multiline
              textAlignVertical="top"
              placeholder="Mesajınızı yazın..."
              placeholderTextColor={C.textMuted}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  infoBanner: { marginHorizontal: 20, marginBottom: 12, borderRadius: 12, padding: 12, borderWidth: 1 },
  infoText: { fontSize: 13, textAlign: 'center', fontWeight: '500' },
  grid: { padding: 20, paddingTop: 4 },
  row: { gap: 12, marginBottom: 12 },
  card: { width: CARD_WIDTH, borderRadius: 20, padding: 16, minHeight: 200, justifyContent: 'space-between', overflow: 'hidden', ...Shadow.md },
  cardArabic: { fontSize: 20, color: 'rgba(255,255,255,0.9)', fontWeight: '600', textAlign: 'center', marginBottom: 8 },
  cardMessage: { fontSize: 13, color: '#fff', lineHeight: 20, flex: 1 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  cardBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  shareCardBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, borderRadius: 15, width: 'auto' },
  cardBtnText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  customModal: { flex: 1 },
  customModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  customModalTitle: { fontSize: 18, fontWeight: '700' },
  customShareBtn: { borderRadius: 20, paddingHorizontal: 18, paddingVertical: 8 },
  customShareBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  previewCard: { margin: 20, borderRadius: 20, padding: 20, minHeight: 140, justifyContent: 'center', ...Shadow.md },
  previewArabic: { fontSize: 22, color: 'rgba(255,255,255,0.9)', fontWeight: '600', textAlign: 'center', marginBottom: 12 },
  previewText: { fontSize: 14, color: '#fff', lineHeight: 22, textAlign: 'center' },
  customFormArea: { paddingHorizontal: 20 },
  customLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  customInput: { borderRadius: 14, padding: 14, minHeight: 120, fontSize: 15, borderWidth: 1, lineHeight: 22 },
});
