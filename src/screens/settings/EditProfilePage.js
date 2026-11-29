import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SettingsScaffold, Section, PrimaryButton, settingsStyles } from '../../components/settings/SettingsUI';
import ConfirmDialog from '../../components/ConfirmDialog';
import { PopIn } from '../../components/chat/Composer';
import { CheckSmallIcon } from '../../components/chat/ChatIcons';
import { useTicketDetail } from '../../components/TicketDetailContext';
import { AVATAR_COLORS, STATUS_OPTIONS } from '../../data/profile';
import { initialsOf } from '../../data/teams';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Field = ({ label, error, ...props }) => {
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!error) return;
    shake.setValue(0);
    Animated.sequence([8, -6, 4, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 50, useNativeDriver: true }))).start();
  }, [error, shake]);
  return (
    <View>
      <Text style={settingsStyles.label}>{label}</Text>
      <Animated.View style={{ transform: [{ translateX: shake }] }}>
        <TextInput style={[settingsStyles.input, error && settingsStyles.inputError]} placeholderTextColor="rgba(46,46,46,0.45)" {...props} />
      </Animated.View>
      {error ? (
        <PopIn from={-4}>
          <Text style={settingsStyles.error}>{error}</Text>
        </PopIn>
      ) : null}
    </View>
  );
};

export default function EditProfilePage({ progress, onClose }) {
  const { prefs, updatePrefs, showToast } = useTicketDetail();
  const [draft, setDraft] = useState(prefs.profile);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(null);

  const set = (k, v) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: null }));
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(prefs.profile);

  const save = (close) => {
    const e = {};
    if (!draft.name.trim()) e.name = 'Name is required';
    if (!EMAIL_RE.test(draft.email.trim())) e.email = 'Enter a valid email address';
    if (draft.phone && draft.phone.replace(/\D/g, '').length < 8) e.phone = 'Phone number looks too short';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    setTimeout(() => {
      updatePrefs('profile', { ...draft, name: draft.name.trim(), email: draft.email.trim() });
      setSaving(false);
      showToast('Profile updated');
      close();
    }, 700);
  };

  return (
    <SettingsScaffold
      title="Edit profile"
      progress={progress}
      onClose={onClose}
      onBack={(close) => (dirty && !saving ? setConfirmDiscard(() => close) : close())}
      footer={null}
      overlay={
        <ConfirmDialog
          visible={!!confirmDiscard}
          title="Discard changes?"
          body="Your profile edits haven't been saved."
          confirmLabel="Discard"
          destructive
          onCancel={() => setConfirmDiscard(null)}
          onConfirm={() => {
            const close = confirmDiscard;
            setConfirmDiscard(null);
            close();
          }}
        />
      }
    >
      {({ close }) => (
        <>
          {/* Avatar preview + colour */}
          <View style={styles.avatarBlock}>
            <View style={[styles.avatar, { backgroundColor: draft.color }]}>
              <Text style={styles.avatarText}>{initialsOf(draft.name || '?')}</Text>
              <View style={[styles.statusDot, { backgroundColor: STATUS_OPTIONS.find((s) => s.key === draft.status).color }]} />
            </View>
            <View style={styles.swatches}>
              {AVATAR_COLORS.map((c) => (
                <Pressable key={c} onPress={() => set('color', c)} style={[styles.swatchRing, draft.color === c && { borderColor: c }]} accessibilityLabel={`Avatar colour ${c}`}>
                  <View style={[styles.swatch, { backgroundColor: c }]}>{draft.color === c && <CheckSmallIcon size={12} />}</View>
                </Pressable>
              ))}
            </View>
          </View>

          <Field label="Full name" value={draft.name} onChangeText={(v) => set('name', v)} error={errors.name} placeholder="Your name" />
          <Field label="Email" value={draft.email} onChangeText={(v) => set('email', v)} error={errors.email} keyboardType="email-address" autoCapitalize="none" placeholder="name@company.com" />
          <Field label="Phone" value={draft.phone} onChangeText={(v) => set('phone', v)} error={errors.phone} keyboardType="phone-pad" placeholder="+62 …" />
          <Field label="Job title" value={draft.title} onChangeText={(v) => set('title', v)} placeholder="e.g. Support Agent" />

          <Section title="Availability" footer="Busy and Offline pause new ticket assignments.">
            {STATUS_OPTIONS.map((o) => (
              <Pressable key={o.key} onPress={() => set('status', o.key)} style={({ pressed }) => [styles.statusRow, pressed && { backgroundColor: '#F7F7F7' }]}>
                <View style={[styles.dot, { backgroundColor: o.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusLabel}>{o.label}</Text>
                  <Text style={styles.statusHint}>{o.hint}</Text>
                </View>
                {draft.status === o.key && (
                  <PopIn from={0}>
                    <CheckSmallIcon size={18} color="#EE4323" />
                  </PopIn>
                )}
              </Pressable>
            ))}
          </Section>

          <PrimaryButton
            label={saving ? 'Saving…' : dirty ? 'Save changes' : 'No changes'}
            loading={saving}
            disabled={!dirty}
            onPress={() => save(close)}
            style={{ marginTop: 24 }}
          />
        </>
      )}
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  avatarBlock: { alignItems: 'center', marginTop: 8, marginBottom: 6, gap: 14 },
  avatar: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 30, fontWeight: '800' },
  statusDot: { position: 'absolute', right: 2, bottom: 2, width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: '#FFFFFF' },
  swatches: { flexDirection: 'row', gap: 8 },
  swatchRing: { padding: 3, borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  statusLabel: { fontSize: 15, fontWeight: '600', color: '#292929' },
  statusHint: { fontSize: 12, color: 'rgba(93,92,93,0.75)', marginTop: 1 },
});
