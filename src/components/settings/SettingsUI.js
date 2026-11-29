import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, BackHandler, Pressable, StatusBar, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BlurHeader from '../BlurHeader';
import { ProgressiveBlurContainer, useSettledBlur } from '../ProgressiveBlur';
import { BackArrowIcon, ChevronRightIcon } from '../MenuIcons';
import { BRAND } from '../../theme/brand';

/** Pushed settings page: blurred header with back button, scrolling body, optional footer. */
export function SettingsScaffold({ title, progress, onClose: onCloseProp, onBack, children, footer, overlay }) {
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [blurOn, wrapClose] = useSettledBlur();
  const onClose = useMemo(() => wrapClose(onCloseProp), [wrapClose, onCloseProp]);
  // Pages with unsaved changes can intercept back (e.g. to confirm discarding).
  const handleBack = onBack ? () => onBack(onClose) : onClose;
  const headerH = Math.max(insets.top, 24) + 56;
  const footerH = footer ? Math.max(insets.bottom, 12) + 74 : 0;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  });

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <ProgressiveBlurContainer top={headerH + 16} bottom={footer ? footerH : 0} enabled={blurOn}>
        <Animated.ScrollView
          contentContainerStyle={{ paddingTop: headerH + 4, paddingBottom: (footer ? footerH : Math.max(insets.bottom, 12)) + 28, paddingHorizontal: 16 }}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0, 1] }),
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
            }}
          >
            <Text style={styles.largeTitle}>{title}</Text>
            {typeof children === 'function' ? children({ close: onClose }) : children}
          </Animated.View>
        </Animated.ScrollView>
      </ProgressiveBlurContainer>

      <BlurHeader height={headerH} scrollY={scrollY}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 6 }]}>
          <TouchableOpacity onPress={handleBack} style={styles.iconBtn} accessibilityLabel="Back" hitSlop={8}>
            <BackArrowIcon size={24} color="#000000" />
          </TouchableOpacity>
          <Animated.Text
            numberOfLines={1}
            style={[styles.headerTitle, { opacity: scrollY.interpolate({ inputRange: [20, 50], outputRange: [0, 1], extrapolate: 'clamp' }) }]}
          >
            {title}
          </Animated.Text>
          <View style={styles.iconBtn} />
        </View>
      </BlurHeader>

      {footer && (
        <BlurHeader position="bottom" style={{ paddingBottom: Math.max(insets.bottom, 12), paddingTop: 10, paddingHorizontal: 16 }}>
          {footer}
        </BlurHeader>
      )}
      {overlay}
    </View>
  );
}

export const Section = ({ title, footer, children, style }) => (
  <View style={[styles.section, style]}>
    {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
    <View style={styles.card}>
      {React.Children.toArray(children)
        .filter(Boolean)
        .map((child, i, arr) => (
          <View key={i} style={i < arr.length - 1 && styles.divider}>
            {child}
          </View>
        ))}
    </View>
    {footer ? <Text style={styles.sectionFooter}>{footer}</Text> : null}
  </View>
);

const RowIcon = ({ icon: Icon, color, tint }) =>
  Icon ? (
    <View style={[styles.rowIcon, { backgroundColor: tint || '#F4F4F4' }]}>
      <Icon size={18} color={color || '#3B3F45'} />
    </View>
  ) : null;

/** Navigation / action row. */
export const Row = ({ icon, iconColor, iconTint, title, subtitle, value, valueColor, onPress, destructive, chevron = true, right, disabled }) => (
  <Pressable
    onPress={disabled ? undefined : onPress}
    style={({ pressed }) => [styles.row, pressed && onPress && styles.rowPressed, disabled && styles.disabled]}
  >
    <RowIcon icon={icon} color={destructive ? '#D93025' : iconColor} tint={destructive ? '#FDECEA' : iconTint} />
    <View style={styles.flex}>
      <Text style={[styles.rowTitle, destructive && { color: '#D93025' }]}>{title}</Text>
      {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
    </View>
    {value != null ? <Text style={[styles.rowValue, valueColor && { color: valueColor }]}>{value}</Text> : null}
    {right}
    {chevron && onPress ? <ChevronRightIcon size={16} color="rgba(0,0,0,0.3)" /> : null}
  </Pressable>
);

/** Row with a switch. */
export const ToggleRow = ({ icon, iconColor, iconTint, title, subtitle, value, onValueChange, disabled }) => (
  <Pressable onPress={disabled ? undefined : () => onValueChange(!value)} style={[styles.row, disabled && styles.disabled]}>
    <RowIcon icon={icon} color={iconColor} tint={iconTint} />
    <View style={styles.flex}>
      <Text style={styles.rowTitle}>{title}</Text>
      {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: '#E2E2E2', true: BRAND }}
      thumbColor="#FFFFFF"
      ios_backgroundColor="#E2E2E2"
    />
  </Pressable>
);

/** Inline segmented choice. options: [{ key, label }] */
export const Segmented = ({ options, value, onChange }) => (
  <View style={styles.segment}>
    {options.map((o) => {
      const active = o.key === value;
      return (
        <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segmentItem, active && styles.segmentActive]}>
          <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

/** − value + stepper */
export const Stepper = ({ value, min = 1, max = 20, onChange }) => (
  <View style={styles.stepper}>
    <TouchableOpacity style={[styles.stepBtn, value <= min && styles.disabled]} onPress={() => value > min && onChange(value - 1)} accessibilityLabel="Decrease">
      <Text style={styles.stepText}>−</Text>
    </TouchableOpacity>
    <Text style={styles.stepValue}>{value}</Text>
    <TouchableOpacity style={[styles.stepBtn, value >= max && styles.disabled]} onPress={() => value < max && onChange(value + 1)} accessibilityLabel="Increase">
      <Text style={styles.stepText}>+</Text>
    </TouchableOpacity>
  </View>
);

export const PrimaryButton = ({ label, onPress, loading, disabled, tone = 'brand', style }) => (
  <Pressable
    onPress={disabled || loading ? undefined : onPress}
    style={({ pressed }) => [
      styles.primary,
      tone === 'danger' && { backgroundColor: '#D93025' },
      tone === 'success' && { backgroundColor: '#1E9E5A' },
      (disabled || loading) && { opacity: 0.5 },
      pressed && styles.pressed,
      style,
    ]}
  >
    <Text style={styles.primaryText}>{label}</Text>
  </Pressable>
);

export const settingsStyles = StyleSheet.create({
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: '#E8E8E8',
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#000000',
    backgroundColor: '#FAFAFA',
  },
  inputError: { borderColor: '#D93025', backgroundColor: '#FFF6F5' },
  label: { fontSize: 13, fontWeight: '700', color: '#3B3F45', marginBottom: 6, marginTop: 14 },
  error: { color: '#D93025', fontSize: 12, fontWeight: '600', marginTop: 6 },
  hint: { color: 'rgba(93,92,93,0.75)', fontSize: 12, marginTop: 6 },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: '#000000', textAlign: 'center' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  largeTitle: { fontSize: 30, fontWeight: '800', color: '#000000', marginTop: 4, marginBottom: 8 },
  section: { marginTop: 18 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(93,92,93,0.7)',
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionFooter: { fontSize: 12, color: 'rgba(93,92,93,0.7)', marginTop: 8, marginHorizontal: 4, lineHeight: 17 },
  card: { borderWidth: 1, borderColor: '#EBEBEB', borderRadius: 18, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  divider: { borderBottomWidth: 1, borderBottomColor: '#F2F2F2' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  rowPressed: { backgroundColor: '#F7F7F7' },
  rowIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#292929' },
  rowSubtitle: { fontSize: 12, color: 'rgba(93,92,93,0.75)', marginTop: 2, lineHeight: 16 },
  rowValue: { fontSize: 14, fontWeight: '600', color: 'rgba(93,92,93,0.8)' },
  disabled: { opacity: 0.4 },
  segment: { flexDirection: 'row', backgroundColor: '#F3F3F3', borderRadius: 12, padding: 4, margin: 12 },
  segmentItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  segmentActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: { fontSize: 13, fontWeight: '600', color: 'rgba(41,41,41,0.55)' },
  segmentTextActive: { color: '#292929' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#F3F3F3', justifyContent: 'center', alignItems: 'center' },
  stepText: { fontSize: 18, fontWeight: '700', color: '#292929', marginTop: -2 },
  stepValue: { minWidth: 22, textAlign: 'center', fontSize: 15, fontWeight: '700', color: '#292929' },
  primary: { height: 50, borderRadius: 16, backgroundColor: BRAND, justifyContent: 'center', alignItems: 'center' },
  primaryText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
