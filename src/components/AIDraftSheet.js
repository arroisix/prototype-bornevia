import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Platform,
  Keyboard,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? 40 : 44;

// Sheet geometry. The sheet is always full height and is moved with
// translateY only, so every animation runs on the native driver.
const TOP_GAP = STATUS_BAR_HEIGHT + 8;
const SHEET_HEIGHT = SCREEN_HEIGHT - TOP_GAP;
const HALF_VISIBLE = Math.round(SCREEN_HEIGHT * 0.5);

const SNAP_FULL = 0;
const SNAP_HALF = SHEET_HEIGHT - HALF_VISIBLE;
const SNAP_CLOSED = SHEET_HEIGHT;

const FOOTER_HEIGHT = 76;
const BRAND = '#EE4323';

const TONES = ['Friendly', 'Formal', 'Short'];

export const SparkleIcon = ({ size = 18, color = BRAND }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zM19 14l.95 2.55L22.5 17.5l-2.55.95L19 21l-.95-2.55-2.55-.95 2.55-.95L19 14z"
      fill={color}
    />
  </Svg>
);

const CloseIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke="#5D5C5D" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const firstName = (username) => {
  if (username.startsWith('@')) return username;
  return username.split(' ')[0];
};

// Simulated AI output: picks a reply based on keywords in the ticket.
const buildDraft = (ticket, tone) => {
  const msg = ticket.message.toLowerCase();
  const name = firstName(ticket.username);
  let topic;
  if (/slow|speed|sluggish|crawling|mbps|dropping|timeout/.test(msg)) {
    topic = {
      body: 'I\'m sorry about the slow connection. I\'ve checked your line and see some congestion in your area. Please restart your router once, and our team is already working on the network, so speeds should be back to normal within 2 hours.',
      short: 'Sorry about the slow speeds. Please restart your router; our team is fixing the network and it should be back to normal within 2 hours.',
      sources: ['Network status: congestion in customer area', 'KB: Restarting your router', 'Customer plan: 100 Mbps Fiber'],
    };
  } else if (/password|account|dashboard/.test(msg)) {
    topic = {
      body: 'I can help with that. I\'ve just sent a password reset link to the email on your account. It\'s valid for 30 minutes. If it doesn\'t arrive, please check your spam folder or let me know.',
      short: 'I\'ve sent a password reset link to your email (valid for 30 minutes).',
      sources: ['KB: Resetting your password', 'Account: email verified'],
    };
  } else if (/charged|refund|invoice|billing/.test(msg)) {
    topic = {
      body: 'Thanks for flagging this. I can see the duplicate charge on your account and I\'ve started a refund. It should appear on your statement within 3–5 business days. I\'ll send you a confirmation email shortly.',
      short: 'I found the duplicate charge and started a refund. Expect it within 3–5 business days.',
      sources: ['Billing: 2 payments on 03 Dec', 'KB: Refund timelines'],
    };
  } else if (/cancel|upgrade|plan/.test(msg)) {
    topic = {
      body: 'Happy to help with your plan. You can change it any time under Account › Subscription in the app, or I can make the change for you right now. Just reply with the plan you\'d like.',
      short: 'You can change your plan in Account › Subscription, or I can do it for you now.',
      sources: ['KB: Managing your subscription', 'Customer plan: 100 Mbps Fiber'],
    };
  } else if (/thank|great|excellent|appreciate|right/.test(msg)) {
    topic = {
      body: 'Thank you so much for the kind words! We\'re glad we could help. Don\'t hesitate to reach out if there\'s anything else we can do for you.',
      short: 'Thanks so much! Glad we could help.',
      sources: ['Sentiment: positive'],
    };
  } else {
    topic = {
      body: 'Thanks for reaching out. I\'m looking into this for you now and will get back to you with an update within the next hour.',
      short: 'Thanks for reaching out. I\'ll update you within the hour.',
      sources: ['KB: General support'],
    };
  }

  if (tone === 'Short') return { text: `Hi ${name}, ${topic.short}`, sources: topic.sources };
  if (tone === 'Formal') {
    return {
      text: `Dear ${name},\n\nThank you for contacting us. ${topic.body}\n\nKind regards,\nBornevia Support`,
      sources: topic.sources,
    };
  }
  return { text: `Hi ${name}! ${topic.body}\n\nCheers,\nBornevia Support`, sources: topic.sources };
};

const SkeletonLine = ({ width, pulse }) => (
  <Animated.View style={[styles.skeleton, { width, opacity: pulse }]} />
);

export default function AIDraftSheet({ visible, ticket, onClose, onUseDraft }) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(SNAP_CLOSED)).current;
  const pulse = useRef(new Animated.Value(0.4)).current;

  const [mounted, setMounted] = useState(visible);
  const [isFull, setIsFull] = useState(false);
  const [tone, setTone] = useState('Friendly');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(null);

  const position = useRef(SNAP_CLOSED);
  const scrollOffset = useRef(0);
  const scrollRef = useRef(null);
  const regenTimer = useRef(null);

  useEffect(() => () => clearTimeout(regenTimer.current), []);

  const snapTo = (to, velocity = 0, cb) => {
    position.current = to;
    setIsFull(to === SNAP_FULL);
    if (to !== SNAP_FULL && scrollRef.current) {
      // Back to the top so the draft is visible in the half sheet
      scrollRef.current.scrollTo({ y: 0, animated: true });
      scrollOffset.current = 0;
    }
    Animated.spring(translateY, {
      toValue: to,
      velocity,
      tension: 70,
      friction: 12,
      useNativeDriver: true,
    }).start(cb);
  };

  const close = () => {
    snapTo(SNAP_CLOSED, 0, () => {
      setMounted(false);
      onClose && onClose();
    });
  };

  // Open / close from parent
  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
      setMounted(true);
      translateY.setValue(SNAP_CLOSED);
      requestAnimationFrame(() => snapTo(SNAP_HALF));
    } else if (mounted) {
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // "Generate" the draft whenever the sheet opens or the tone changes
  useEffect(() => {
    if (!visible || !ticket) return undefined;
    setLoading(true);
    const t = setTimeout(() => {
      setDraft(buildDraft(ticket, tone));
      setLoading(false);
    }, 900);
    return () => clearTimeout(t);
  }, [visible, ticket, tone]);

  // Skeleton pulse while loading
  useEffect(() => {
    if (!loading) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [loading, pulse]);

  const panResponder = useMemo(() => {
    const shouldDrag = (_, g) => {
      if (Math.abs(g.dy) < 6 || Math.abs(g.dy) < Math.abs(g.dx)) return false;
      // Half sheet: any vertical drag moves the sheet.
      if (position.current !== SNAP_FULL) return true;
      // Full sheet: only pull down when the content is scrolled to the top.
      return g.dy > 0 && scrollOffset.current <= 0;
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: shouldDrag,
      onMoveShouldSetPanResponderCapture: shouldDrag,
      onPanResponderGrant: () => {
        translateY.stopAnimation();
        translateY.setOffset(position.current);
        translateY.setValue(0);
      },
      onPanResponderMove: (_, g) => {
        translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        translateY.flattenOffset();
        const y = Math.max(SNAP_FULL, position.current + g.dy);
        const v = g.vy;
        let target;
        if (v < -0.5) {
          target = SNAP_FULL;
        } else if (v > 0.5) {
          target = y < SNAP_HALF ? SNAP_HALF : SNAP_CLOSED;
        } else {
          // Nearest snap point
          const points = [SNAP_FULL, SNAP_HALF, SNAP_CLOSED];
          target = points.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
        }
        if (target === SNAP_CLOSED) close();
        else snapTo(target, v);
      },
      onPanResponderTerminate: () => {
        translateY.flattenOffset();
        snapTo(position.current);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted || !ticket) return null;

  // Don't let the sheet be dragged above the full position
  const sheetY = translateY.interpolate({
    inputRange: [SNAP_FULL, SNAP_CLOSED],
    outputRange: [SNAP_FULL, SNAP_CLOSED],
    extrapolateLeft: 'clamp',
  });

  // Keep the footer pinned to the bottom of the visible part of the sheet
  const footerY = translateY.interpolate({
    inputRange: [SNAP_FULL, SNAP_HALF, SNAP_CLOSED],
    outputRange: [0, -SNAP_HALF, -SNAP_HALF],
    extrapolate: 'clamp',
  });

  const backdropOpacity = translateY.interpolate({
    inputRange: [SNAP_FULL, SNAP_HALF, SNAP_CLOSED],
    outputRange: [0.5, 0.3, 0],
    extrapolate: 'clamp',
  });

  const hintOpacity = translateY.interpolate({
    inputRange: [SNAP_HALF - 60, SNAP_HALF],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const footerPadding = Math.max(insets.bottom, 12);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={close}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[styles.sheet, { transform: [{ translateY: sheetY }] }]}
        {...panResponder.panHandlers}
      >
        {/* Handle - tap toggles half / full */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.handleArea}
          onPress={() => snapTo(isFull ? SNAP_HALF : SNAP_FULL)}
        >
          <View style={styles.handle} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={styles.sparkleBadge}>
              <SparkleIcon size={16} />
            </View>
            <Text style={styles.title}>AI Draft</Text>
          </View>
          <TouchableOpacity onPress={close} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <CloseIcon />
          </TouchableOpacity>
        </View>

        <View style={styles.toneRow}>
          {TONES.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTone(t)}
              style={[styles.chip, tone === t && styles.chipActive]}
            >
              <Text style={[styles.chipText, tone === t && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: FOOTER_HEIGHT + footerPadding + 16 }}
          scrollEnabled={isFull}
          onScroll={(e) => { scrollOffset.current = e.nativeEvent.contentOffset.y; }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.draftCard}>
            {loading ? (
              <View style={styles.skeletonWrap}>
                <SkeletonLine width="90%" pulse={pulse} />
                <SkeletonLine width="100%" pulse={pulse} />
                <SkeletonLine width="75%" pulse={pulse} />
                <SkeletonLine width="60%" pulse={pulse} />
              </View>
            ) : (
              <Text style={styles.draftText}>{draft && draft.text}</Text>
            )}
          </View>

          <Animated.Text style={[styles.hint, { opacity: hintOpacity }]}>
            Swipe up to see context & sources
          </Animated.Text>

          {/* Extra detail, visible once the sheet is expanded */}
          <Text style={styles.sectionTitle}>Replying to</Text>
          <View style={styles.quoteCard}>
            <Text style={styles.quoteSender}>{ticket.username} · {ticket.channel}</Text>
            <Text style={styles.quoteText}>{ticket.message}</Text>
          </View>

          <Text style={styles.sectionTitle}>Sources used</Text>
          {(draft ? draft.sources : []).map((s) => (
            <View key={s} style={styles.sourceRow}>
              <View style={styles.sourceDot} />
              <Text style={styles.sourceText}>{s}</Text>
            </View>
          ))}

          <Text style={styles.disclaimer}>
            AI drafts can make mistakes. Review before sending.
          </Text>
        </ScrollView>

        <Animated.View
          style={[
            styles.footer,
            { paddingBottom: footerPadding, transform: [{ translateY: footerY }] },
          ]}
        >
          <TouchableOpacity
            style={styles.secondaryButton}
            disabled={loading}
            onPress={() => {
              setLoading(true);
              clearTimeout(regenTimer.current);
              regenTimer.current = setTimeout(() => {
                setDraft(buildDraft(ticket, tone));
                setLoading(false);
              }, 900);
            }}
          >
            <Text style={styles.secondaryText}>Regenerate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            disabled={loading}
            onPress={() => {
              onUseDraft && onUseDraft(draft.text);
              close();
            }}
          >
            <Text style={styles.primaryText}>Use draft</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  sheet: {
    position: 'absolute',
    top: TOP_GAP,
    left: 0,
    right: 0,
    height: SHEET_HEIGHT,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 16,
  },
  handleArea: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D9D9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(238, 67, 35, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#292929',
  },
  toneRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDEDED',
  },
  chipActive: {
    backgroundColor: BRAND,
    borderColor: BRAND,
  },
  chipText: {
    fontSize: 13,
    color: '#5D5C5D',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  draftCard: {
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#FFF6F4',
    borderWidth: 1,
    borderColor: 'rgba(238, 67, 35, 0.2)',
    minHeight: 120,
  },
  draftText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#292929',
  },
  skeletonWrap: {
    gap: 10,
  },
  skeleton: {
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(238, 67, 35, 0.15)',
  },
  hint: {
    textAlign: 'center',
    fontSize: 12,
    color: 'rgba(93, 92, 93, 0.6)',
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5D5C5D',
    marginTop: 20,
    marginBottom: 8,
    marginHorizontal: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quoteCard: {
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
  },
  quoteSender: {
    fontSize: 13,
    fontWeight: '700',
    color: '#292929',
    marginBottom: 4,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5D5C5D',
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(46, 46, 46, 0.08)',
  },
  sourceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BRAND,
  },
  sourceText: {
    fontSize: 14,
    color: '#292929',
    flex: 1,
  },
  disclaimer: {
    fontSize: 12,
    color: 'rgba(93, 92, 93, 0.6)',
    marginTop: 16,
    marginHorizontal: 16,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  secondaryButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EDEDED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#292929',
  },
  primaryButton: {
    flex: 1.4,
    height: 48,
    borderRadius: 14,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
