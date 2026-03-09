import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  Animated,
  Keyboard,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTextGeneration, NewellErrorCode } from '@fastshot/ai';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';
import { useSupporter } from '@/contexts/SupporterContext';

// ── Constants ─────────────────────────────────────────────────────────────────
const FREE_MSG_LIMIT = 5;      // free messages per session
const REWARDED_MSG_BONUS = 3;  // extra messages after watching a rewarded ad
const REWARDED_AD_DURATION = 5; // seconds of simulated rewarded ad

// ── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: Date;
}

// ── Quick Chips ───────────────────────────────────────────────────────────────
const QUICK_CHIPS = [
  { icon: '🌙', text: 'Günün anlamı nedir?' },
  { icon: '📖', text: 'Sabır ile ilgili bir ayet söyler misin?' },
  { icon: '🤲', text: 'Fatiha suresini açıklar mısın?' },
  { icon: '⭐', text: 'Peygamberimizin hayatından kısa bir anekdot' },
  { icon: '💡', text: 'Allah\'ın 99 ismi hakkında bilgi ver' },
  { icon: '🕌', text: 'Namaz neden önemlidir?' },
  { icon: '🌟', text: 'Ramazan ayının fazileti nedir?' },
];

const SYSTEM_PROMPT = `Sen Hacı AI'sın - İslami konularda uzman, nazik ve bilgili bir asistansın.
Türkçe cevap veriyorsun. Kuran ayetleri, hadisler ve İslam alimleri kaynaklarından faydalanarak
doğru ve kapsamlı bilgi sunuyorsun. Cevaplarında hem Türkçe hem de Arapça alıntılar yapabilirsin.
Her zaman saygılı, güven verici ve dini değerlere uygun bir dil kullanıyorsun.
Cevaplarını kısa ve öz tut - çok uzun paragraflardan kaçın.`;

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatTime(date: Date) {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// ── TypingDots Component ──────────────────────────────────────────────────────
function TypingDots({ color }: { color: string }) {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(600),
        ])
      );
    const a1 = animate(dot1, 0);
    const a2 = animate(dot2, 200);
    const a3 = animate(dot3, 400);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.typingDots}>
      {[dot1, dot2, dot3].map((dot, i) => (
        <Animated.View
          key={i}
          style={[
            styles.typingDot,
            { backgroundColor: color, opacity: dot, transform: [{ scale: dot.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] },
          ]}
        />
      ))}
    </View>
  );
}

// ── Rewarded Ad Modal ─────────────────────────────────────────────────────────
function RewardedAdModal({
  visible,
  onGranted,
  onDismiss,
}: {
  visible: boolean;
  onGranted: () => void;
  onDismiss: () => void;
}) {
  const [countdown, setCountdown] = useState(REWARDED_AD_DURATION);
  const [watching, setWatching] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setWatching(false);
      setDone(false);
      setCountdown(REWARDED_AD_DURATION);
      clearInterval(intervalRef.current!);
      progressAnim.setValue(0);
    }
  }, [visible, progressAnim]);

  const startWatching = () => {
    setWatching(true);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: REWARDED_AD_DURATION * 1000,
      useNativeDriver: false,
    }).start();

    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          setDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleClaim = () => {
    onGranted();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={rewardedStyles.backdrop}>
        <View style={rewardedStyles.container}>
          {/* Header */}
          <View style={rewardedStyles.header}>
            <Text style={rewardedStyles.headerTitle}>🎁 Ücretsiz Mesajlar Kazan</Text>
          </View>

          {!watching && !done && (
            <View style={rewardedStyles.body}>
              <Text style={rewardedStyles.bodyEmoji}>📺</Text>
              <Text style={rewardedStyles.bodyTitle}>Kısa Reklam İzle</Text>
              <Text style={rewardedStyles.bodyText}>
                {REWARDED_AD_DURATION} saniyelik kısa bir reklam izleyerek {REWARDED_MSG_BONUS} mesaj hakkı kazanabilirsiniz.
              </Text>
              <TouchableOpacity style={rewardedStyles.watchBtn} onPress={startWatching}>
                <Ionicons name="play-circle" size={22} color="#fff" />
                <Text style={rewardedStyles.watchBtnText}>Reklam İzle ({REWARDED_AD_DURATION}s)</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onDismiss} style={rewardedStyles.cancelLink}>
                <Text style={rewardedStyles.cancelText}>Vazgeç</Text>
              </TouchableOpacity>
            </View>
          )}

          {watching && !done && (
            <View style={rewardedStyles.body}>
              <View style={rewardedStyles.adPlaceholder}>
                <Text style={rewardedStyles.adPlaceholderText}>📺</Text>
                <Text style={rewardedStyles.adPlaceholderLabel}>Reklam oynatılıyor...</Text>
              </View>
              {/* Progress bar */}
              <View style={rewardedStyles.progressTrack}>
                <Animated.View
                  style={[
                    rewardedStyles.progressFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>
              <Text style={rewardedStyles.countdownText}>{countdown} saniye kaldı...</Text>
            </View>
          )}

          {done && (
            <View style={rewardedStyles.body}>
              <Text style={rewardedStyles.doneEmoji}>✅</Text>
              <Text style={rewardedStyles.doneTitle}>Tebrikler!</Text>
              <Text style={rewardedStyles.doneText}>
                {REWARDED_MSG_BONUS} mesaj hakkı kazandınız.
              </Text>
              <TouchableOpacity style={rewardedStyles.claimBtn} onPress={handleClaim}>
                <Ionicons name="gift" size={20} color="#fff" />
                <Text style={rewardedStyles.claimBtnText}>Hakkı Kullan</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ── Message Limit Modal ───────────────────────────────────────────────────────
function MessageLimitModal({
  visible,
  onWatchAd,
  onPurchase,
  onDismiss,
  C,
}: {
  visible: boolean;
  onWatchAd: () => void;
  onPurchase: () => void;
  onDismiss: () => void;
  C: ReturnType<typeof useTheme>['C'];
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <View style={limitStyles.backdrop}>
        <View style={[limitStyles.container, { backgroundColor: C.card }]}>
          <View style={limitStyles.handle} />
          <Text style={limitStyles.emoji}>🕌</Text>
          <Text style={[limitStyles.title, { color: C.text }]}>Mesaj Limitine Ulaştınız</Text>
          <Text style={[limitStyles.subtitle, { color: C.textMuted }]}>
            Ücretsiz kullanımda oturum başına {FREE_MSG_LIMIT} mesaj hakkınız bulunmaktadır.
          </Text>

          <TouchableOpacity
            style={[limitStyles.watchAdBtn, { backgroundColor: C.primary }]}
            onPress={onWatchAd}
          >
            <Ionicons name="play-circle" size={22} color="#fff" />
            <Text style={limitStyles.watchAdBtnText}>
              Reklam İzle · {REWARDED_MSG_BONUS} mesaj kazan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={limitStyles.purchaseBtn}
            onPress={onPurchase}
          >
            <Ionicons name="heart" size={18} color="#C9A84C" />
            <Text style={limitStyles.purchaseBtnText}>
              Destekçi Ol — Sınırsız Hacı AI
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDismiss} style={limitStyles.dismissBtn}>
            <Text style={[limitStyles.dismissText, { color: C.textMuted }]}>Kapat</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HaciAIScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
  const { isSupporter } = useSupporter();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      text: 'Esselamü Aleyküm ve Rahmetullahi ve Berakatüh! 🌙\n\nBen Hacı AI, İslami sorularınızda yanınızdayım. Namaz, ibadet, Kuran-ı Kerim, hadisler ve daha fazlası hakkında sormak istediğiniz her şeyi sorabilirsiniz.',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [showChips, setShowChips] = useState(true);
  const [userMessageCount, setUserMessageCount] = useState(0);
  const [bonusMessages, setBonusMessages] = useState(0);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showRewardedModal, setShowRewardedModal] = useState(false);
  const listRef = useRef<FlatList>(null);

  const { generateText, isLoading } = useTextGeneration({
    onError: (err) => {
      let msg = 'Bir hata oluştu. Lütfen tekrar deneyin.';
      if (err.code === NewellErrorCode.NETWORK_ERROR) {
        msg = 'İnternet bağlantısı yok. Lütfen bağlantınızı kontrol edin.';
      } else if (err.code === NewellErrorCode.PROJECT_VALIDATION_FAILED) {
        msg = 'Yapılandırma hatası. Lütfen uygulama ayarlarını kontrol edin.';
      }
      Alert.alert('Hata', msg);
    },
  });

  // Scroll to end when messages change
  useEffect(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, isLoading]);

  // Scroll to end when keyboard opens
  useEffect(() => {
    const event = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(event, () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  const getRemainingMessages = useCallback(() => {
    if (isSupporter) return Infinity;
    return Math.max(0, FREE_MSG_LIMIT + bonusMessages - userMessageCount);
  }, [isSupporter, bonusMessages, userMessageCount]);

  const handleSend = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isLoading) return;

    // Check message limit for free users
    if (!isSupporter && getRemainingMessages() <= 0) {
      setShowLimitModal(true);
      return;
    }

    setInput('');
    setShowChips(false);

    // Increment user message count for free users
    if (!isSupporter) {
      setUserMessageCount((prev) => prev + 1);
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: msgText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const prompt = `${SYSTEM_PROMPT}\n\nSoru: ${msgText}\n\nCevap:`;
      const response = await generateText(prompt);
      if (response) {
        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: response,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch {
      // Error handled in onError
    }
  };

  const handleRewardedAdGranted = () => {
    setShowRewardedModal(false);
    setShowLimitModal(false);
    setBonusMessages((prev) => prev + REWARDED_MSG_BONUS);
    Alert.alert('🎁 Kazandınız!', `${REWARDED_MSG_BONUS} mesaj hakkı eklendi.`, [{ text: 'Harika!' }]);
  };

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    if (item.role === 'system') return null;
    const isUser = item.role === 'user';
    const prevMsg = messages[index - 1];
    const showAvatar = !isUser && (!prevMsg || prevMsg.role !== 'assistant');

    return (
      <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowAssistant]}>
        {!isUser && (
          <View style={[styles.assistantAvatar, showAvatar ? { opacity: 1 } : { opacity: 0 }, { backgroundColor: C.primary }]}>
            <Text style={styles.assistantAvatarText}>🕌</Text>
          </View>
        )}
        <View style={styles.bubbleWrapper}>
          {!isUser && showAvatar && (
            <Text style={[styles.assistantNameLabel, { color: C.primary }]}>Hacı AI</Text>
          )}
          <View style={[
            styles.bubble,
            isUser
              ? [styles.userBubble, { backgroundColor: C.primary }]
              : [styles.assistantBubble, { backgroundColor: C.card, borderColor: C.border }],
          ]}>
            <Text style={[
              styles.bubbleText,
              isUser ? styles.userBubbleText : [styles.assistantBubbleText, { color: C.text }],
            ]}>
              {item.text}
            </Text>
          </View>
          <Text style={[styles.timestamp, { color: C.textMuted }, isUser && styles.timestampUser]}>
            {formatTime(item.timestamp)}
          </Text>
        </View>
      </View>
    );
  };

  const remaining = getRemainingMessages();
  const HEADER_HEIGHT = 67;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: C.card, borderBottomColor: C.border }]}>
        <TouchableOpacity style={[styles.backBtn, { backgroundColor: C.background }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={[styles.headerAvatar, { backgroundColor: C.primary }]}>
            <Text style={styles.headerAvatarText}>🕌</Text>
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: C.text }]}>Hacı AI</Text>
            <Text style={[styles.headerSubtitle, { color: C.textMuted }]}>İslami Asistan</Text>
          </View>
        </View>
        <View style={styles.onlineIndicator}>
          <View style={[styles.onlineDot, { backgroundColor: C.success }]} />
          <Text style={[styles.onlineText, { color: C.success }]}>Aktif</Text>
        </View>
      </View>

      {/* Message limit indicator for free users */}
      {!isSupporter && (
        <View style={[styles.limitBar, { backgroundColor: C.card, borderBottomColor: C.border }]}>
          <Ionicons
            name={remaining > 0 ? 'chatbubbles-outline' : 'lock-closed-outline'}
            size={13}
            color={remaining > 1 ? C.textMuted : C.error}
          />
          <Text style={[styles.limitBarText, { color: remaining > 1 ? C.textMuted : C.error }]}>
            {remaining > 0
              ? `${remaining} mesaj hakkı kaldı`
              : 'Mesaj limitine ulaştınız'}
          </Text>
          <TouchableOpacity onPress={() => router.push('/premium')}>
            <Text style={[styles.limitBarLink, { color: C.gold }]}>Sınırsız →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* KAV */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + HEADER_HEIGHT + (isSupporter ? 0 : 32) : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          ListFooterComponent={
            <>
              {isLoading && (
                <View style={[styles.messageRow, styles.messageRowAssistant]}>
                  <View style={[styles.assistantAvatar, { backgroundColor: C.primary }]}>
                    <Text style={styles.assistantAvatarText}>🕌</Text>
                  </View>
                  <View style={[styles.typingBubble, { backgroundColor: C.card, borderColor: C.border }]}>
                    <TypingDots color={C.primary} />
                    <Text style={[styles.typingText, { color: C.textMuted }]}>Yanıt yazılıyor...</Text>
                  </View>
                </View>
              )}
            </>
          }
          renderItem={renderMessage}
        />

        {/* Quick Chips */}
        {showChips && messages.length <= 2 && !isLoading && (
          <View style={[styles.chipsContainer, { borderTopColor: C.divider, backgroundColor: C.background }]}>
            <Text style={[styles.chipsLabel, { color: C.textMuted }]}>Hızlı Sorular</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsList}
            >
              {QUICK_CHIPS.map((chip) => (
                <TouchableOpacity
                  key={chip.text}
                  style={[styles.chip, { backgroundColor: C.card, borderColor: C.border }]}
                  onPress={() => handleSend(chip.text)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.chipIcon}>{chip.icon}</Text>
                  <Text style={[styles.chipText, { color: C.text }]}>{chip.text}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Input Area */}
        <View style={[styles.inputArea, { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 8 : 12, borderTopColor: C.border, backgroundColor: C.card }]}>
          <TouchableOpacity
            style={[styles.chipToggleBtn, { backgroundColor: C.primaryBg }]}
            onPress={() => setShowChips((v) => !v)}
          >
            <Ionicons name="flash" size={18} color={C.primary} />
          </TouchableOpacity>
          <TextInput
            style={[styles.textInput, { backgroundColor: C.background, color: C.text, borderColor: C.border }]}
            value={input}
            onChangeText={setInput}
            placeholder={remaining === 0 && !isSupporter ? 'Mesaj limitine ulaştınız...' : 'İslami sorunuzu yazın...'}
            placeholderTextColor={C.textMuted}
            multiline
            editable={!isLoading && (isSupporter || remaining > 0)}
            returnKeyType="default"
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              { backgroundColor: C.primary },
              (!input.trim() || isLoading || (!isSupporter && remaining === 0)) && { backgroundColor: C.textMuted },
            ]}
            onPress={() => {
              if (!isSupporter && remaining === 0) {
                setShowLimitModal(true);
              } else {
                handleSend();
              }
            }}
            disabled={!input.trim() || isLoading}
          >
            {!isSupporter && remaining === 0 ? (
              <Ionicons name="lock-closed" size={18} color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Message Limit Modal */}
      <MessageLimitModal
        visible={showLimitModal}
        onWatchAd={() => {
          setShowLimitModal(false);
          setShowRewardedModal(true);
        }}
        onPurchase={() => {
          setShowLimitModal(false);
          router.push('/premium');
        }}
        onDismiss={() => setShowLimitModal(false)}
        C={C}
      />

      {/* Rewarded Ad Modal */}
      <RewardedAdModal
        visible={showRewardedModal}
        onGranted={handleRewardedAdGranted}
        onDismiss={() => setShowRewardedModal(false)}
      />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  headerAvatarText: { fontSize: 22 },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  headerSubtitle: { fontSize: 11 },
  onlineIndicator: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 11, fontWeight: '600' },
  // Limit bar
  limitBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  limitBarText: { fontSize: 11, fontWeight: '500', flex: 1 },
  limitBarLink: { fontSize: 11, fontWeight: '700' },
  // Messages
  messageList: { padding: 16, gap: 4, paddingBottom: 8 },
  messageRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', marginBottom: 4 },
  messageRowUser: { justifyContent: 'flex-end' },
  messageRowAssistant: { justifyContent: 'flex-start' },
  assistantAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  assistantAvatarText: { fontSize: 15 },
  bubbleWrapper: { maxWidth: '78%' },
  assistantNameLabel: { fontSize: 10, fontWeight: '700', marginBottom: 3, marginLeft: 2 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { borderBottomRightRadius: 5 },
  assistantBubble: { borderBottomLeftRadius: 5, borderWidth: 1 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userBubbleText: { color: '#fff' },
  assistantBubbleText: { lineHeight: 22 },
  timestamp: { fontSize: 10, marginTop: 4, marginLeft: 2 },
  timestampUser: { textAlign: 'right', marginRight: 2 },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  typingDots: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  typingDot: { width: 7, height: 7, borderRadius: 3.5 },
  typingText: { fontSize: 12 },
  // Chips
  chipsContainer: { borderTopWidth: 1, paddingVertical: 10 },
  chipsLabel: {
    fontSize: 11, fontWeight: '600', paddingHorizontal: 16, marginBottom: 8,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  chipsList: { paddingHorizontal: 16, gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, ...Shadow.sm,
  },
  chipIcon: { fontSize: 14 },
  chipText: { fontSize: 12, fontWeight: '500', maxWidth: 180 },
  // Input
  inputArea: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1,
  },
  chipToggleBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  textInput: {
    flex: 1, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11,
    fontSize: 15, maxHeight: 120, borderWidth: 1,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', ...Shadow.sm },
});

const rewardedStyles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  container: {
    width: '100%', maxWidth: 360, backgroundColor: '#fff',
    borderRadius: 24, overflow: 'hidden',
  },
  header: {
    backgroundColor: '#1B6B4A', padding: 16, alignItems: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#fff' },
  body: { padding: 24, alignItems: 'center', gap: 14 },
  bodyEmoji: { fontSize: 48 },
  bodyTitle: { fontSize: 18, fontWeight: '700', color: '#1C2B2B' },
  bodyText: { fontSize: 14, color: '#7A9090', textAlign: 'center', lineHeight: 20 },
  watchBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#1B6B4A', borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 14, marginTop: 4,
  },
  watchBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  cancelLink: { marginTop: 4 },
  cancelText: { fontSize: 13, color: '#7A9090', textDecorationLine: 'underline' },
  adPlaceholder: {
    width: '100%', height: 120, backgroundColor: '#E8F5EE',
    borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  adPlaceholderText: { fontSize: 36 },
  adPlaceholderLabel: { fontSize: 13, color: '#1B6B4A', fontWeight: '600' },
  progressTrack: {
    width: '100%', height: 6, backgroundColor: '#E4DDD0', borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#1B6B4A', borderRadius: 3 },
  countdownText: { fontSize: 13, color: '#7A9090' },
  doneEmoji: { fontSize: 48 },
  doneTitle: { fontSize: 20, fontWeight: '800', color: '#1B6B4A' },
  doneText: { fontSize: 14, color: '#7A9090', textAlign: 'center' },
  claimBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#C9A84C', borderRadius: 14,
    paddingHorizontal: 28, paddingVertical: 14, marginTop: 4,
  },
  claimBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});

const limitStyles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingTop: 12, alignItems: 'center', gap: 14,
    ...Shadow.lg,
  },
  handle: {
    width: 36, height: 4, backgroundColor: '#E4DDD0',
    borderRadius: 2, marginBottom: 12,
  },
  emoji: { fontSize: 44 },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  watchAdBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, paddingHorizontal: 24, paddingVertical: 14,
    width: '100%', justifyContent: 'center',
  },
  watchAdBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  purchaseBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 14, paddingHorizontal: 24, paddingVertical: 14,
    width: '100%', justifyContent: 'center',
    borderWidth: 2, borderColor: '#C9A84C',
  },
  purchaseBtnText: { fontSize: 14, fontWeight: '700', color: '#C9A84C' },
  dismissBtn: { paddingVertical: 8 },
  dismissText: { fontSize: 13, fontWeight: '500' },
});
