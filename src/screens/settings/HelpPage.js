import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Linking, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SettingsScaffold, Section, Row, ToggleRow, PrimaryButton, settingsStyles } from '../../components/settings/SettingsUI';
import BottomSheet from '../../components/chat/BottomSheet';
import { PopIn } from '../../components/chat/Composer';
import { CloseIcon, SparkleIcon } from '../../components/chat/ChatIcons';
import { useTicketDetail } from '../../components/TicketDetailContext';
import { BugIcon, ChevronDownIcon, InfoIcon, MailIcon, SearchIcon } from '../../components/MenuIcons';
import { APP_VERSION, FAQ, SUPPORT_EMAIL, WHATS_NEW } from '../../data/profile';
import { BRAND, BRAND_SOFT } from '../../theme/brand';

const FaqItem = ({ item, open, onToggle }) => {
  const rot = useRef(new Animated.Value(open ? 1 : 0)).current;
  React.useEffect(() => {
    Animated.spring(rot, { toValue: open ? 1 : 0, tension: 160, friction: 16, useNativeDriver: true }).start();
  }, [open, rot]);
  return (
    <Pressable onPress={onToggle} style={({ pressed }) => [styles.faq, pressed && { backgroundColor: '#F8F8F8' }]}>
      <View style={styles.faqTop}>
        <Text style={[styles.faqQ, open && { color: BRAND }]}>{item.q}</Text>
        <Animated.View style={{ transform: [{ rotate: rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <ChevronDownIcon size={18} color={open ? BRAND : 'rgba(0,0,0,0.35)'} />
        </Animated.View>
      </View>
      {open && <Text style={styles.faqA}>{item.a}</Text>}
    </Pressable>
  );
};

const CATEGORIES = ['Bug', 'Notifications', 'Performance', 'Account', 'Other'];

const ReportProblemSheet = forwardRef(function ReportProblemSheet({ onSent, onClosed }, ref) {
  const sheet = useRef(null);
  useImperativeHandle(ref, () => ({ close: () => sheet.current?.close() }));
  const [category, setCategory] = useState('Bug');
  const [text, setText] = useState('');
  const [diagnostics, setDiagnostics] = useState(true);
  const [state, setState] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState(null);

  const send = () => {
    if (text.trim().length < 10) {
      setError('Tell us a bit more (at least 10 characters)');
      return;
    }
    setState('sending');
    setTimeout(() => {
      setState('sent');
      setTimeout(() => {
        onSent(category);
        sheet.current?.close();
      }, 700);
    }, 1000);
  };

  return (
    <BottomSheet
      ref={sheet}
      expandable
      startExpanded
      onClosed={onClosed}
      header={({ close }) => (
        <View style={styles.sheetHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle}>Report a problem</Text>
            <Text style={styles.sheetSubtitle}>Goes straight to the Bornevia team</Text>
          </View>
          <TouchableOpacity style={styles.sheetClose} onPress={close} accessibilityLabel="Close">
            <CloseIcon size={18} />
          </TouchableOpacity>
        </View>
      )}
      footer={
        <PrimaryButton
          label={state === 'sending' ? 'Sending…' : state === 'sent' ? '✓ Report sent' : 'Send report'}
          loading={state === 'sending'}
          tone={state === 'sent' ? 'success' : 'brand'}
          onPress={send}
        />
      }
    >
      <View style={styles.sheetBody}>
        <Text style={settingsStyles.label}>What's it about?</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipActive]}>
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={settingsStyles.label}>What happened?</Text>
        <TextInput
          style={[settingsStyles.input, styles.textArea, error && settingsStyles.inputError]}
          value={text}
          onChangeText={(v) => {
            setText(v);
            setError(null);
          }}
          placeholder="Steps to reproduce, what you expected, what you saw…"
          placeholderTextColor="rgba(46,46,46,0.45)"
          multiline
          textAlignVertical="top"
        />
        {error && (
          <PopIn from={-4}>
            <Text style={settingsStyles.error}>{error}</Text>
          </PopIn>
        )}
        <View style={styles.diagRow}>
          <View style={{ flex: 1 }}>
            <ToggleRow title="Include diagnostics" subtitle={`App ${APP_VERSION}, device model, recent errors`} value={diagnostics} onValueChange={setDiagnostics} />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
});

export default function HelpPage({ progress, onClose }) {
  const { showToast, prefs } = useTicketDetail();
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState(null);
  const [reporting, setReporting] = useState(false);
  const sheetRef = useRef(null);

  const q = query.trim().toLowerCase();
  const results = FAQ.map((f, i) => ({ ...f, i })).filter((f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));

  const toggle = (i) => {
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
    setOpenIdx((cur) => (cur === i ? null : i));
  };

  const emailSupport = async () => {
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Help with Bornevia')}&body=${encodeURIComponent(`\n\n—\n${prefs.profile.name} (${prefs.profile.email})\nApp ${APP_VERSION}`)}`;
    try {
      await Linking.openURL(url);
    } catch (e) {
      showToast({ text: `No email app found. Write to ${SUPPORT_EMAIL}`, tone: 'info' });
    }
  };

  return (
    <SettingsScaffold
      title="Help & Support"
      progress={progress}
      onClose={onClose}
      overlay={
        reporting && (
          <ReportProblemSheet
            ref={sheetRef}
            onSent={(cat) => showToast(`Thanks! Your ${cat.toLowerCase()} report was sent`)}
            onClosed={() => setReporting(false)}
          />
        )
      }
    >
      <View style={styles.search}>
        <SearchIcon size={18} color="rgba(46,46,46,0.5)" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search help articles"
          placeholderTextColor="rgba(46,46,46,0.5)"
          value={query}
          onChangeText={(v) => {
            LayoutAnimation.configureNext(LayoutAnimation.create(160, 'easeInEaseOut', 'opacity'));
            setQuery(v);
          }}
        />
      </View>

      <Section title={q ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'Frequently asked'}>
        {results.length ? (
          results.map((f) => <FaqItem key={f.i} item={f} open={openIdx === f.i} onToggle={() => toggle(f.i)} />)
        ) : (
          <Text style={styles.empty}>No articles match “{query}”. Try another word or report a problem below.</Text>
        )}
      </Section>

      <Section title="Contact us" footer="We usually reply within a few hours on working days.">
        <Row icon={BugIcon} iconColor={BRAND} iconTint={BRAND_SOFT} title="Report a problem" subtitle="Send a bug report with diagnostics" onPress={() => setReporting(true)} />
        <Row icon={MailIcon} title="Email support" subtitle={SUPPORT_EMAIL} onPress={emailSupport} />
      </Section>

      <Section title="What's new">
        {WHATS_NEW.map((w) => (
          <View key={w.title} style={styles.newRow}>
            <View style={styles.newIcon}>
              <SparkleIcon size={14} color={BRAND} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.newTitle}>{w.title}</Text>
              <Text style={styles.newBody}>{w.body}</Text>
            </View>
          </View>
        ))}
      </Section>

      <Section>
        <Row icon={InfoIcon} title="App version" value={APP_VERSION} chevron={false} />
      </Section>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EDEDED',
    backgroundColor: '#FAFAFA',
    paddingHorizontal: 14,
    marginTop: 4,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#000000', padding: 0 },
  faq: { paddingHorizontal: 14, paddingVertical: 14 },
  faqTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faqQ: { flex: 1, fontSize: 15, fontWeight: '600', color: '#292929' },
  faqA: { fontSize: 14, color: '#5D5C5D', lineHeight: 20, marginTop: 8 },
  empty: { fontSize: 13, color: 'rgba(93,92,93,0.75)', padding: 16, textAlign: 'center' },
  newRow: { flexDirection: 'row', gap: 12, padding: 14 },
  newIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: BRAND_SOFT, justifyContent: 'center', alignItems: 'center' },
  newTitle: { fontSize: 14, fontWeight: '700', color: '#292929' },
  newBody: { fontSize: 13, color: '#5D5C5D', marginTop: 2, lineHeight: 18 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#000000' },
  sheetSubtitle: { fontSize: 12, color: 'rgba(93,92,93,0.75)', marginTop: 1 },
  sheetClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center' },
  sheetBody: { paddingHorizontal: 16, paddingBottom: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1.5, borderColor: '#E5E5E5' },
  chipActive: { borderColor: BRAND, backgroundColor: BRAND_SOFT },
  chipText: { fontSize: 13, fontWeight: '600', color: '#3B3F45' },
  chipTextActive: { color: BRAND },
  textArea: { height: 120, paddingTop: 12 },
  diagRow: { marginTop: 12, marginHorizontal: -14 },
});
