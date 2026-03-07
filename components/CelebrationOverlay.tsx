import React, { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const NUM_CONFETTI = 40;
const NUM_SPARKLES = 12;
const ANIMATION_DURATION = 3500;

interface Particle {
  x: Animated.Value;
  y: Animated.Value;
  rotation: Animated.Value;
  scale: Animated.Value;
  opacity: Animated.Value;
  color: string;
  size: number;
  shape: 'circle' | 'square' | 'star' | 'diamond';
  delay: number;
  targetX: number;
  targetY: number;
}

interface Sparkle {
  x: number;
  y: number;
  scale: Animated.Value;
  opacity: Animated.Value;
  delay: number;
}

function StarShape({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.9, color, lineHeight: size * 1.1 }}>{'*'}</Text>
    </View>
  );
}

export default function CelebrationOverlay({
  visible,
  onFinish,
}: {
  visible: boolean;
  onFinish?: () => void;
}) {
  const { C, isDark } = useTheme();
  const masterOpacity = useRef(new Animated.Value(0)).current;
  const textScale = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  const themeColors = useMemo(() => [
    C.primary,
    C.gold,
    C.primaryLight,
    C.goldLight,
    '#FFFFFF',
    C.success,
    C.goldDark,
  ], [C]);

  const confetti = useRef<Particle[]>(
    Array.from({ length: NUM_CONFETTI }, (_, i) => {
      const angle = (i / NUM_CONFETTI) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const distance = 120 + Math.random() * 200;
      const shapes: Particle['shape'][] = ['circle', 'square', 'star', 'diamond'];
      return {
        x: new Animated.Value(0),
        y: new Animated.Value(0),
        rotation: new Animated.Value(0),
        scale: new Animated.Value(0),
        opacity: new Animated.Value(0),
        color: themeColors[i % themeColors.length],
        size: 6 + Math.random() * 10,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        delay: Math.random() * 300,
        targetX: Math.cos(angle) * distance,
        targetY: Math.sin(angle) * distance - Math.random() * 80,
      };
    })
  ).current;

  const sparkles = useRef<Sparkle[]>(
    Array.from({ length: NUM_SPARKLES }, (_, i) => ({
      x: (Math.random() - 0.5) * SCREEN_WIDTH * 0.8,
      y: (Math.random() - 0.5) * 300,
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
      delay: 200 + Math.random() * 800,
    }))
  ).current;

  useEffect(() => {
    if (!visible) {
      masterOpacity.setValue(0);
      textScale.setValue(0);
      textOpacity.setValue(0);
      glowScale.setValue(0);
      glowOpacity.setValue(0);
      confetti.forEach((p) => {
        p.x.setValue(0);
        p.y.setValue(0);
        p.scale.setValue(0);
        p.opacity.setValue(0);
        p.rotation.setValue(0);
      });
      sparkles.forEach((s) => {
        s.scale.setValue(0);
        s.opacity.setValue(0);
      });
      return;
    }

    // Master fade in
    Animated.timing(masterOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    // Glow effect
    Animated.sequence([
      Animated.parallel([
        Animated.timing(glowScale, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(glowOpacity, {
          toValue: 0.6,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(glowOpacity, {
        toValue: 0,
        duration: 1500,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Text animation
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.spring(textScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Confetti particles
    const confettiAnims = confetti.map((p) =>
      Animated.sequence([
        Animated.delay(p.delay),
        Animated.parallel([
          Animated.timing(p.x, {
            toValue: p.targetX,
            duration: 1200 + Math.random() * 600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(p.y, {
              toValue: p.targetY - 40,
              duration: 600,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(p.y, {
              toValue: p.targetY + 150,
              duration: 1200,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(p.scale, {
              toValue: 1,
              duration: 300,
              easing: Easing.out(Easing.back(2)),
              useNativeDriver: true,
            }),
            Animated.delay(400),
            Animated.timing(p.scale, {
              toValue: 0,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(p.opacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.delay(800),
            Animated.timing(p.opacity, {
              toValue: 0,
              duration: 600,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(p.rotation, {
            toValue: (Math.random() - 0.5) * 8,
            duration: 1800,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    // Sparkle effects
    const sparkleAnims = sparkles.map((s) =>
      Animated.sequence([
        Animated.delay(s.delay),
        Animated.loop(
          Animated.sequence([
            Animated.parallel([
              Animated.timing(s.scale, {
                toValue: 1,
                duration: 400,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.timing(s.opacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }),
            ]),
            Animated.parallel([
              Animated.timing(s.scale, {
                toValue: 0,
                duration: 400,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
              }),
              Animated.timing(s.opacity, {
                toValue: 0,
                duration: 400,
                useNativeDriver: true,
              }),
            ]),
          ]),
          { iterations: 2 }
        ),
      ])
    );

    Animated.parallel([...confettiAnims, ...sparkleAnims]).start();

    // Auto-dismiss
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(masterOpacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(textScale, {
          toValue: 0.8,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onFinish?.();
      });
    }, ANIMATION_DURATION);

    return () => clearTimeout(timer);
  }, [visible, masterOpacity, textScale, textOpacity, glowScale, glowOpacity, confetti, sparkles, onFinish]);

  if (!visible) return null;

  const renderParticle = (p: Particle, i: number) => {
    const rotation = p.rotation.interpolate({
      inputRange: [-8, 8],
      outputRange: ['-1440deg', '1440deg'],
    });

    let shapeContent;
    switch (p.shape) {
      case 'circle':
        shapeContent = (
          <View
            style={{
              width: p.size,
              height: p.size,
              borderRadius: p.size / 2,
              backgroundColor: p.color,
            }}
          />
        );
        break;
      case 'square':
        shapeContent = (
          <View
            style={{
              width: p.size,
              height: p.size * 0.6,
              borderRadius: 2,
              backgroundColor: p.color,
            }}
          />
        );
        break;
      case 'star':
        shapeContent = <StarShape size={p.size * 1.5} color={p.color} />;
        break;
      case 'diamond':
        shapeContent = (
          <View
            style={{
              width: p.size * 0.8,
              height: p.size * 0.8,
              backgroundColor: p.color,
              transform: [{ rotate: '45deg' }],
              borderRadius: 2,
            }}
          />
        );
        break;
    }

    return (
      <Animated.View
        key={`confetti-${i}`}
        style={[
          styles.particle,
          {
            transform: [
              { translateX: p.x },
              { translateY: p.y },
              { scale: p.scale },
              { rotate: rotation },
            ],
            opacity: p.opacity,
          },
        ]}
      >
        {shapeContent}
      </Animated.View>
    );
  };

  return (
    <Animated.View
      style={[styles.overlay, { opacity: masterOpacity }]}
      pointerEvents="none"
    >
      {/* Radial glow background */}
      <Animated.View
        style={[
          styles.glow,
          {
            backgroundColor: isDark ? C.gold : C.primary,
            transform: [{ scale: glowScale }],
            opacity: glowOpacity,
          },
        ]}
      />

      {/* Confetti particles */}
      <View style={styles.confettiContainer}>
        {confetti.map((p, i) => renderParticle(p, i))}
      </View>

      {/* Sparkles */}
      {sparkles.map((s, i) => (
        <Animated.View
          key={`sparkle-${i}`}
          style={[
            styles.sparkle,
            {
              left: SCREEN_WIDTH / 2 + s.x,
              top: SCREEN_HEIGHT * 0.35 + s.y,
              transform: [{ scale: s.scale }],
              opacity: s.opacity,
            },
          ]}
        >
          <Text style={[styles.sparkleText, { color: C.gold }]}>{'\u2726'}</Text>
        </Animated.View>
      ))}

      {/* Central celebration text */}
      <Animated.View
        style={[
          styles.textContainer,
          {
            transform: [{ scale: textScale }],
            opacity: textOpacity,
          },
        ]}
      >
        <View style={[styles.textBg, { backgroundColor: isDark ? C.card : '#FFFFFF' }]}>
          <Text style={styles.celebrationEmoji}>{'\u2728'}</Text>
          <Text style={[styles.mashallahText, { color: C.gold }]}>
            {'\u0645\u0627 \u0634\u0627\u0621 \u0627\u0644\u0644\u0647'}
          </Text>
          <Text style={[styles.celebrationText, { color: C.primary }]}>
            Ma\u015Fallah!
          </Text>
          <Text style={[styles.celebrationSub, { color: C.textMuted }]}>
            Bug\u00FCn\u00FCn t\u00FCm namazlar\u0131 k\u0131l\u0131nd\u0131
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    top: SCREEN_HEIGHT * 0.3,
    alignSelf: 'center',
  },
  confettiContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  sparkle: {
    position: 'absolute',
  },
  sparkleText: {
    fontSize: 24,
  },
  textContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: SCREEN_HEIGHT * 0.35,
    alignSelf: 'center',
  },
  textBg: {
    borderRadius: 24,
    paddingHorizontal: 36,
    paddingVertical: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  celebrationEmoji: {
    fontSize: 42,
    marginBottom: 8,
  },
  mashallahText: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  celebrationText: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  celebrationSub: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    maxWidth: 220,
  },
});
