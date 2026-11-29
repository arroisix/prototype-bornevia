import React, { useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, TextInput, View } from 'react-native';
import { SettingsScaffold, Section, Row, ToggleRow, Stepper, settingsStyles } from '../../components/settings/SettingsUI';
import MessageBubble from '../../components/chat/MessageBubble';
import { useTicketDetail } from '../../components/TicketDetailContext';
import { DropIcon, EditIcon, InfoIcon, LayersIcon, MotionIcon, RefreshIcon, UserPlusIcon, UsersIcon } from '../../components/MenuIcons';
import { getChannelTheme } from '../../components/ChannelIcons';
import { APP_VERSION } from '../../data/profile';

export default function AppSettingsPage({ progress, onClose }) {
  const { prefs, updatePrefs, showToast } = useTicketDetail();
  const app = prefs.app;
  const set = (patch) => updatePrefs('app', patch);
  const [cache, setCache] = useState({ state: 'idle', size: '48.2 MB' });

  const clearCache = () => {
    if (cache.state === 'clearing') return;
    setCache({ state: 'clearing', size: cache.size });
    setTimeout(() => {
      setCache({ state: 'done', size: '0.4 MB' });
      showToast(`Freed ${cache.size === '0.4 MB' ? '0 MB' : '47.8 MB'} of cached media`);
    }, 1100);
  };

  return (
    <SettingsScaffold title="Settings" progress={progress} onClose={onClose}>
      <Section title="Appearance & performance" footer="Turning off blur and motion makes scrolling and transitions lighter on older phones.">
        <ToggleRow
          icon={DropIcon}
          title="Blur effects"
          subtitle="Frosted headers and edge blur"
          value={app.blur}
          onValueChange={(v) => {
            set({ blur: v });
            showToast({ text: v ? 'Blur effects on' : 'Blur effects off', tone: 'info' });
          }}
        />
        <ToggleRow
          icon={MotionIcon}
          title="Reduce motion"
          subtitle="Quick fades instead of sliding screens"
          value={app.reduceMotion}
          onValueChange={(v) => set({ reduceMotion: v })}
        />
      </Section>

      <Section title="Ticket assignment" footer={app.autoAssign ? `You'll receive new tickets until you have ${app.maxTickets} open. Your status must be Online.` : 'New tickets stay in your teams’ shared queue until someone picks them up.'}>
        <ToggleRow
          icon={UserPlusIcon}
          title="Auto-assign new tickets"
          value={app.autoAssign}
          onValueChange={(v) => {
            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
            set({ autoAssign: v });
          }}
        />
        {app.autoAssign && (
          <Row
            icon={UsersIcon}
            title="Max open tickets"
            subtitle="Pause assignments at this many"
            chevron={false}
            right={<Stepper value={app.maxTickets} min={1} max={30} onChange={(v) => set({ maxTickets: v })} />}
          />
        )}
      </Section>

      <Section title="Reply signature" footer="Added to the end of every reply you send.">
        <ToggleRow
          icon={EditIcon}
          title="Add signature to replies"
          value={app.signatureOn}
          onValueChange={(v) => {
            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
            set({ signatureOn: v });
          }}
        />
        {app.signatureOn && (
          <View style={styles.signatureBox}>
            <TextInput
              style={[settingsStyles.input, styles.signatureInput]}
              value={app.signature}
              onChangeText={(v) => set({ signature: v })}
              placeholder="e.g. — James, Bornevia Support"
              placeholderTextColor="rgba(46,46,46,0.45)"
              multiline
            />
            <Text style={styles.previewLabel}>Preview</Text>
            <MessageBubble
              theme={getChannelTheme('Email')}
              message={{ id: 'preview', from: 'agent', text: `Thanks for your patience — your line is back to normal.\n\n${app.signature}`, time: 'now', status: 'sent' }}
            />
          </View>
        )}
      </Section>

      <Section title="Storage">
        <Row
          icon={LayersIcon}
          title="Clear cache"
          subtitle={cache.state === 'clearing' ? 'Clearing…' : `Cached images and attachments · ${cache.size}`}
          value={cache.state === 'done' ? '✓' : null}
          valueColor="#1E9E5A"
          onPress={clearCache}
          chevron={false}
        />
        <Row
          icon={RefreshIcon}
          title="Reset settings"
          subtitle="Restore blur, motion, assignment and signature defaults"
          chevron={false}
          onPress={() => {
            set({ blur: true, reduceMotion: false, autoAssign: true, maxTickets: 8, signatureOn: false });
            showToast({ text: 'Settings restored to defaults', tone: 'info' });
          }}
        />
      </Section>

      <Section title="About">
        <Row icon={InfoIcon} title="Version" value={APP_VERSION} chevron={false} />
      </Section>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  signatureBox: { padding: 14, paddingTop: 4 },
  signatureInput: { height: undefined, minHeight: 48, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  previewLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(93,92,93,0.7)', marginTop: 12, marginBottom: -4 },
});
