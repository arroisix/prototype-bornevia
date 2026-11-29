import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SettingsScaffold, Section, Row, ToggleRow, PrimaryButton, settingsStyles } from '../../components/settings/SettingsUI';
import BottomSheet from '../../components/chat/BottomSheet';
import ConfirmDialog from '../../components/ConfirmDialog';
import { PopIn } from '../../components/chat/Composer';
import { CheckSmallIcon, CloseIcon } from '../../components/chat/ChatIcons';
import { useTicketDetail } from '../../components/TicketDetailContext';
import { DeviceIcon, DownloadIcon, FingerprintIcon, KeyIcon, LogOutIcon, ShieldIcon, TrashIcon } from '../../components/MenuIcons';
import { SESSIONS } from '../../data/profile';

const SheetHeader = ({ title, subtitle, close }) => (
  <View style={styles.sheetHeader}>
    <View style={{ flex: 1 }}>
      <Text style={styles.sheetTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
    </View>
    <TouchableOpacity style={styles.sheetClose} onPress={close} accessibilityLabel="Close">
      <CloseIcon size={18} />
    </TouchableOpacity>
  </View>
);

// ---------- Change password ----------

const strengthOf = (pw) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score; // 0..4
};
const STRENGTH = [
  { label: 'Too weak', color: '#D93025' },
  { label: 'Weak', color: '#D93025' },
  { label: 'Fair', color: '#F5B041' },
  { label: 'Good', color: '#58A6FF' },
  { label: 'Strong', color: '#1E9E5A' },
];

const ChangePasswordSheet = forwardRef(function ChangePasswordSheet({ onDone, onClosed }, ref) {
  const sheet = useRef(null);
  useImperativeHandle(ref, () => ({ close: () => sheet.current?.close() }));
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [state, setState] = useState('idle'); // idle | saving | done
  const meter = useRef(new Animated.Value(0)).current;
  const score = strengthOf(next);

  useEffect(() => {
    Animated.spring(meter, { toValue: next ? Math.max(score, 0.5) / 4 : 0, tension: 120, friction: 14, useNativeDriver: true }).start();
  }, [score, next, meter]);

  const rules = [
    { ok: next.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Z]/.test(next), label: 'One uppercase letter' },
    { ok: /\d/.test(next), label: 'One number' },
  ];

  const submit = () => {
    if (!current) return setError('Enter your current password');
    if (current.length < 4) return setError('Current password is incorrect');
    if (rules.some((r) => !r.ok)) return setError('New password does not meet the requirements');
    if (next === current) return setError('Choose a password you haven’t used before');
    if (next !== confirm) return setError('Passwords don’t match');
    setError(null);
    setState('saving');
    setTimeout(() => {
      setState('done');
      setTimeout(() => {
        onDone();
        sheet.current?.close();
      }, 700);
    }, 900);
  };

  return (
    <BottomSheet
      ref={sheet}
      expandable
      startExpanded
      onClosed={onClosed}
      header={({ close }) => <SheetHeader title="Change password" subtitle="You'll stay signed in on this device" close={close} />}
      footer={
        <PrimaryButton
          label={state === 'saving' ? 'Updating…' : state === 'done' ? '✓ Password updated' : 'Update password'}
          loading={state === 'saving'}
          tone={state === 'done' ? 'success' : 'brand'}
          onPress={submit}
        />
      }
    >
      <View style={styles.sheetBody}>
        <Text style={settingsStyles.label}>Current password</Text>
        <TextInput style={settingsStyles.input} secureTextEntry value={current} onChangeText={(v) => { setCurrent(v); setError(null); }} placeholder="••••••••" placeholderTextColor="rgba(46,46,46,0.4)" />
        <Text style={settingsStyles.label}>New password</Text>
        <TextInput style={settingsStyles.input} secureTextEntry value={next} onChangeText={(v) => { setNext(v); setError(null); }} placeholder="At least 8 characters" placeholderTextColor="rgba(46,46,46,0.4)" />
        <View style={styles.meterTrack}>
          <Animated.View style={[styles.meterFill, { backgroundColor: STRENGTH[score].color, transformOrigin: 'left', transform: [{ scaleX: meter }] }]} />
        </View>
        {!!next && <Text style={[styles.meterLabel, { color: STRENGTH[score].color }]}>{STRENGTH[score].label}</Text>}
        <View style={styles.rules}>
          {rules.map((r) => (
            <View key={r.label} style={styles.rule}>
              <View style={[styles.ruleDot, r.ok && styles.ruleDotOk]}>{r.ok && <CheckSmallIcon size={9} />}</View>
              <Text style={[styles.ruleText, r.ok && { color: '#1E9E5A' }]}>{r.label}</Text>
            </View>
          ))}
        </View>
        <Text style={settingsStyles.label}>Confirm new password</Text>
        <TextInput style={[settingsStyles.input, !!confirm && confirm !== next && settingsStyles.inputError]} secureTextEntry value={confirm} onChangeText={(v) => { setConfirm(v); setError(null); }} placeholder="Repeat new password" placeholderTextColor="rgba(46,46,46,0.4)" />
        {error && (
          <PopIn from={-4}>
            <Text style={settingsStyles.error}>{error}</Text>
          </PopIn>
        )}
      </View>
    </BottomSheet>
  );
});

// ---------- Two-factor setup ----------

const FakeQR = () => {
  const cells = Array.from({ length: 121 }, (_, i) => ((i * 7919) % 13) % 3 === 0 || [0, 1, 2, 11, 13, 22, 23, 24, 8, 9, 10, 19, 21, 30, 31, 32, 88, 89, 90, 99, 101, 110, 111, 112].includes(i));
  return (
    <View style={styles.qr}>
      {cells.map((on, i) => (
        <View key={i} style={[styles.qrCell, on && styles.qrCellOn]} />
      ))}
    </View>
  );
};

const TwoFactorSheet = forwardRef(function TwoFactorSheet({ onEnabled, onClosed }, ref) {
  const sheet = useRef(null);
  useImperativeHandle(ref, () => ({ close: () => sheet.current?.close() }));
  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const [state, setState] = useState('idle'); // idle | verifying | error | done
  const inputRef = useRef(null);

  const verify = () => {
    if (code.length !== 6) return;
    setState('verifying');
    setTimeout(() => {
      if (code === '000000') {
        setState('error');
        return;
      }
      setState('done');
      setTimeout(() => {
        onEnabled();
        sheet.current?.close();
      }, 800);
    }, 900);
  };

  return (
    <BottomSheet
      ref={sheet}
      expandable
      startExpanded
      onClosed={onClosed}
      header={({ close }) => <SheetHeader title="Two-factor authentication" subtitle={`Step ${step} of 2`} close={close} />}
      footer={
        step === 1 ? (
          <PrimaryButton
            label="I've added the account"
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
              setStep(2);
              setTimeout(() => inputRef.current?.focus(), 300);
            }}
          />
        ) : (
          <PrimaryButton
            label={state === 'verifying' ? 'Verifying…' : state === 'done' ? '✓ Two-factor enabled' : 'Verify & enable'}
            loading={state === 'verifying'}
            disabled={code.length !== 6}
            tone={state === 'done' ? 'success' : 'brand'}
            onPress={verify}
          />
        )
      }
    >
      <View style={styles.sheetBody}>
        {step === 1 ? (
          <PopIn>
            <Text style={styles.body}>Scan this code with an authenticator app (Google Authenticator, 1Password, Authy).</Text>
            <FakeQR />
            <Text style={styles.secretLabel}>Or enter this key manually</Text>
            <Text style={styles.secret}>JBSW Y3DP EHPK 3PXP</Text>
          </PopIn>
        ) : (
          <PopIn>
            <Text style={styles.body}>Enter the 6-digit code from your authenticator app.</Text>
            <Pressable onPress={() => inputRef.current?.focus()} style={styles.codeRow}>
              {Array.from({ length: 6 }, (_, i) => (
                <View key={i} style={[styles.codeBox, code.length === i && styles.codeBoxActive, state === 'error' && styles.codeBoxError]}>
                  <Text style={styles.codeDigit}>{code[i] || ''}</Text>
                </View>
              ))}
            </Pressable>
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={(v) => {
                setCode(v.replace(/\D/g, '').slice(0, 6));
                if (state === 'error') setState('idle');
              }}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.hiddenInput}
            />
            {state === 'error' && (
              <PopIn from={-4}>
                <Text style={[settingsStyles.error, { textAlign: 'center' }]}>That code didn't work. Check the time on your phone and try again.</Text>
              </PopIn>
            )}
          </PopIn>
        )}
      </View>
    </BottomSheet>
  );
});

// ---------- Page ----------

export default function PrivacyPage({ progress, onClose }) {
  const { prefs, updatePrefs, showToast, logout } = useTicketDetail();
  const sec = prefs.security;
  const [sheet, setSheet] = useState(null); // 'password' | '2fa'
  const [sessions, setSessions] = useState(SESSIONS);
  const [dialog, setDialog] = useState(null); // '2fa-off' | 'signout-all' | 'delete'
  const [deleteText, setDeleteText] = useState('');
  const [exportState, setExportState] = useState('idle'); // idle | preparing | ready
  const [exportPct, setExportPct] = useState(0);
  const sheetRef = useRef(null);

  const relayout = () => LayoutAnimation.configureNext(LayoutAnimation.create(240, 'easeInEaseOut', 'opacity'));

  const startExport = () => {
    if (exportState === 'preparing') return;
    setExportState('preparing');
    setExportPct(0);
    let pct = 0;
    const id = setInterval(() => {
      pct += 20;
      setExportPct(pct);
      if (pct >= 100) {
        clearInterval(id);
        setExportState('ready');
        showToast({ text: `Your data export was sent to ${prefs.profile.email}` });
      }
    }, 350);
  };

  const closeDialog = () => {
    setDialog(null);
    setDeleteText('');
  };

  return (
    <SettingsScaffold
      title="Privacy & security"
      progress={progress}
      onClose={onClose}
      overlay={
        <>
          {sheet === 'password' && (
            <ChangePasswordSheet
              ref={sheetRef}
              onDone={() => {
                updatePrefs('security', { passwordChanged: 'Just now' });
                showToast('Password updated');
              }}
              onClosed={() => setSheet(null)}
            />
          )}
          {sheet === '2fa' && (
            <TwoFactorSheet
              ref={sheetRef}
              onEnabled={() => {
                updatePrefs('security', { twoFactor: true });
                showToast('Two-factor authentication is on');
              }}
              onClosed={() => setSheet(null)}
            />
          )}
          <ConfirmDialog
            visible={dialog === '2fa-off'}
            title="Turn off two-factor?"
            body="Your account will only be protected by your password."
            confirmLabel="Turn off"
            destructive
            onCancel={closeDialog}
            onConfirm={() => {
              closeDialog();
              updatePrefs('security', { twoFactor: false });
              showToast({ text: 'Two-factor authentication is off', tone: 'danger' });
            }}
          />
          <ConfirmDialog
            visible={dialog === 'signout-all'}
            title="Sign out other devices?"
            body={`${sessions.length - 1} other ${sessions.length - 1 === 1 ? 'session' : 'sessions'} will be signed out.`}
            confirmLabel="Sign out"
            destructive
            onCancel={closeDialog}
            onConfirm={() => {
              closeDialog();
              relayout();
              setSessions((s) => s.filter((x) => x.current));
              showToast('Signed out of all other devices');
            }}
          />
          <ConfirmDialog
            visible={dialog === 'delete'}
            title="Delete your account?"
            body="This permanently removes your profile and signs you out. Type DELETE to confirm."
            confirmLabel="Delete account"
            destructive
            input={{ value: deleteText, onChangeText: setDeleteText, placeholder: 'DELETE' }}
            onCancel={closeDialog}
            onConfirm={() => {
              if (deleteText.trim().toUpperCase() !== 'DELETE') return;
              closeDialog();
              showToast({ text: 'Account deleted', tone: 'danger' });
              setTimeout(() => logout && logout(), 600);
            }}
          />
        </>
      }
    >
      <Section title="Sign-in">
        <Row icon={KeyIcon} title="Change password" subtitle={`Last changed ${sec.passwordChanged}`} onPress={() => setSheet('password')} />
        <ToggleRow
          icon={ShieldIcon}
          iconColor={sec.twoFactor ? '#1E9E5A' : undefined}
          iconTint={sec.twoFactor ? '#E6F6EC' : undefined}
          title="Two-factor authentication"
          subtitle={sec.twoFactor ? 'On · authenticator app' : 'Add a second step when signing in'}
          value={sec.twoFactor}
          onValueChange={(v) => (v ? setSheet('2fa') : setDialog('2fa-off'))}
        />
        <ToggleRow
          icon={FingerprintIcon}
          title="Unlock with fingerprint"
          subtitle="Ask for your fingerprint when opening the app"
          value={sec.biometric}
          onValueChange={(v) => updatePrefs('security', { biometric: v })}
        />
      </Section>

      <Section title="Where you're signed in" footer="Signed-out devices need your password to sign in again.">
        {sessions.map((s) => (
          <Row
            key={s.id}
            icon={DeviceIcon}
            iconColor={s.current ? '#1E9E5A' : undefined}
            iconTint={s.current ? '#E6F6EC' : undefined}
            title={s.device}
            subtitle={`${s.place} · ${s.when}`}
            chevron={false}
            right={
              s.current ? (
                <Text style={styles.currentTag}>This device</Text>
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    relayout();
                    setSessions((list) => list.filter((x) => x.id !== s.id));
                    showToast(`Signed out of ${s.device.split(' · ')[0]}`);
                  }}
                  style={styles.signOutBtn}
                >
                  <Text style={styles.signOutText}>Sign out</Text>
                </TouchableOpacity>
              )
            }
          />
        ))}
        {sessions.length > 1 && <Row icon={LogOutIcon} title="Sign out of all other devices" destructive onPress={() => setDialog('signout-all')} chevron={false} />}
      </Section>

      <Section title="Your data">
        <Row
          icon={DownloadIcon}
          title="Download my data"
          subtitle={
            exportState === 'preparing'
              ? `Preparing export… ${exportPct}%`
              : exportState === 'ready'
              ? `Sent to ${prefs.profile.email}`
              : 'Profile, tickets and activity as a ZIP'
          }
          value={exportState === 'ready' ? '✓' : null}
          valueColor="#1E9E5A"
          onPress={exportState === 'preparing' ? undefined : startExport}
        />
        <Row icon={TrashIcon} title="Delete account" subtitle="Permanently remove your account" destructive onPress={() => setDialog('delete')} />
      </Section>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#000000' },
  sheetSubtitle: { fontSize: 12, color: 'rgba(93,92,93,0.75)', marginTop: 1 },
  sheetClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center' },
  sheetBody: { paddingHorizontal: 16, paddingBottom: 16 },
  body: { fontSize: 14, color: '#3B3F45', lineHeight: 20 },
  meterTrack: { height: 6, borderRadius: 3, backgroundColor: '#F0F0F0', marginTop: 10, overflow: 'hidden' },
  meterFill: { height: '100%', width: '100%', borderRadius: 3 },
  meterLabel: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  rules: { marginTop: 8, gap: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: '#D4D4D4', justifyContent: 'center', alignItems: 'center' },
  ruleDotOk: { backgroundColor: '#1E9E5A', borderColor: '#1E9E5A' },
  ruleText: { fontSize: 12, color: 'rgba(93,92,93,0.8)' },
  qr: { width: 176, height: 176, flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', marginVertical: 18, padding: 8, borderRadius: 12, borderWidth: 1, borderColor: '#EDEDED' },
  qrCell: { width: 160 / 11, height: 160 / 11 },
  qrCellOn: { backgroundColor: '#111111' },
  secretLabel: { fontSize: 12, color: 'rgba(93,92,93,0.75)', textAlign: 'center' },
  secret: { fontSize: 16, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center', marginTop: 4, color: '#292929' },
  codeRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 18 },
  codeBox: { width: 44, height: 54, borderRadius: 12, borderWidth: 1.5, borderColor: '#E2E2E2', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FAFAFA' },
  codeBoxActive: { borderColor: '#EE4323', backgroundColor: '#FFFFFF' },
  codeBoxError: { borderColor: '#D93025', backgroundColor: '#FFF6F5' },
  codeDigit: { fontSize: 22, fontWeight: '800', color: '#292929' },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  currentTag: { fontSize: 11, fontWeight: '800', color: '#1E9E5A', backgroundColor: '#E6F6EC', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  signOutBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#E5E5E5' },
  signOutText: { fontSize: 12, fontWeight: '700', color: '#292929' },
});
