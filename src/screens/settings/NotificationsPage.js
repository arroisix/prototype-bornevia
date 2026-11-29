import React from 'react';
import { LayoutAnimation, StyleSheet, Text, View } from 'react-native';
import { SettingsScaffold, Section, ToggleRow, Segmented } from '../../components/settings/SettingsUI';
import { useTicketDetail } from '../../components/TicketDetailContext';
import { BellIcon, ChatIcon, ClockIcon, MailIcon, MoonIcon, UserPlusIcon, UsersIcon, VolumeIcon, DeviceIcon, StarIcon } from '../../components/MenuIcons';
import { QUIET_PRESETS } from '../../data/profile';

const TINT = { tint: '#FDECE8', color: '#EE4323' };

export default function NotificationsPage({ progress, onClose }) {
  const { prefs, updatePrefs, showToast } = useTicketDetail();
  const n = prefs.notifications;
  const set = (patch) => updatePrefs('notifications', patch);
  const off = !n.push;
  const quietKey = `${n.quietFrom}-${n.quietTo}`;

  return (
    <SettingsScaffold title="Notifications" progress={progress} onClose={onClose}>
      <Section footer={off ? 'Push is off — you will only see new activity inside the app.' : 'Alerts for activity on your tickets and teams.'}>
        <ToggleRow
          icon={BellIcon}
          iconColor={TINT.color}
          iconTint={TINT.tint}
          title="Push notifications"
          subtitle={n.push ? 'On for this device' : 'Off'}
          value={n.push}
          onValueChange={(v) => {
            LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
            set({ push: v });
            showToast({ text: v ? 'Push notifications on' : 'Push notifications off', tone: 'info' });
          }}
        />
      </Section>

      <Section title="Notify me about">
        <ToggleRow icon={UserPlusIcon} title="Tickets assigned to me" value={n.assigned} disabled={off} onValueChange={(v) => set({ assigned: v })} />
        <ToggleRow icon={ChatIcon} title="Customer replies" subtitle="On tickets you're assigned to" value={n.replies} disabled={off} onValueChange={(v) => set({ replies: v })} />
        <ToggleRow icon={StarIcon} title="Mentions" subtitle="When a teammate @mentions you" value={n.mentions} disabled={off} onValueChange={(v) => set({ mentions: v })} />
        <ToggleRow icon={ClockIcon} title="SLA warnings" subtitle="15 min before a first-response deadline" value={n.sla} disabled={off} onValueChange={(v) => set({ sla: v })} />
        <ToggleRow icon={UsersIcon} title="Team updates" subtitle="Members joining or leaving your teams" value={n.teamUpdates} disabled={off} onValueChange={(v) => set({ teamUpdates: v })} />
      </Section>

      <Section title="Sound & vibration">
        <ToggleRow icon={VolumeIcon} title="Sound" value={n.sound} disabled={off} onValueChange={(v) => set({ sound: v })} />
        <ToggleRow icon={DeviceIcon} title="Vibrate" value={n.vibrate} disabled={off} onValueChange={(v) => set({ vibrate: v })} />
      </Section>

      <Section title="Quiet hours" footer={n.quietHours ? `Push alerts are muted from ${n.quietFrom} to ${n.quietTo}. SLA warnings still come through.` : 'Mute push alerts overnight.'}>
        <ToggleRow
          icon={MoonIcon}
          title="Quiet hours"
          value={n.quietHours}
          disabled={off}
          onValueChange={(v) => {
            LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
            set({ quietHours: v });
          }}
        />
        {n.quietHours && !off && (
          <View>
            <Segmented
              options={QUIET_PRESETS.map((p) => ({ key: `${p.from}-${p.to}`, label: `${p.from} – ${p.to}` }))}
              value={quietKey}
              onChange={(k) => {
                const [from, to] = k.split('-');
                set({ quietFrom: from, quietTo: to });
              }}
            />
          </View>
        )}
      </Section>

      <Section title="Email">
        <ToggleRow icon={MailIcon} title="Daily summary" subtitle={`Sent to ${prefs.profile.email} at 08:00`} value={n.dailySummary} onValueChange={(v) => set({ dailySummary: v })} />
      </Section>

      <Text style={styles.note}>Changes are saved automatically.</Text>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  note: { textAlign: 'center', fontSize: 12, color: 'rgba(93,92,93,0.6)', marginTop: 20 },
});
