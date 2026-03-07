import React, { useState, useRef, useEffect } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTextGeneration, NewellErrorCode } from '@fastshot/ai';
import { Shadow } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: Date;
}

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

function formatTime(date: Date) {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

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

export default function HaciAIScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { C } = useTheme();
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

  // Scroll to end when keyboard opens so the input stays visible
  useEffect(() => {
    const event = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(event, () => {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  const handleSend = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isLoading) return;
    setInput('');
    setShowChips(false);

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

  // Header height: paddingTop(12) + avatar(42) + paddingBottom(12) + border(1) ≈ 67
  const HEADER_HEIGHT = 67;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      {/* Header — outside KAV so offset is calculated correctly */}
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

      {/* KAV starts below the header — offset = insets.top + HEADER_HEIGHT */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + HEADER_HEIGHT : 0}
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
            placeholder="İslami sorunuzu yazın..."
            placeholderTextColor={C.textMuted}
            multiline
            editable={!isLoading}
            returnKeyType="default"
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: C.primary }, (!input.trim() || isLoading) && { backgroundColor: C.textMuted }]}
            onPress={() => handleSend()}
            disabled={!input.trim() || isLoading}
          >
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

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
  chipsContainer: {
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  chipsLabel: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipsList: { paddingHorizontal: 16, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    ...Shadow.sm,
  },
  chipIcon: { fontSize: 14 },
  chipText: { fontSize: 12, fontWeight: '500', maxWidth: 180 },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  chipToggleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    maxHeight: 120,
    borderWidth: 1,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
});
