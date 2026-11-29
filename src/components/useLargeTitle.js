/**
 * iOS-style large title: as content scrolls up, the big 36pt title shrinks to ~22pt and
 * the title row tightens upwards.
 *
 * Uses only transforms (scale around the left edge + translate), so it runs on the native
 * driver: pass a scrollY fed by Animated.event({ useNativeDriver: true }). No layout work
 * per frame, which keeps scrolling at full frame rate.
 */
export default function useLargeTitle(scrollY, distance = 56) {
  const range = { inputRange: [0, distance], extrapolate: 'clamp' };
  return {
    // Apply to the title <Animated.Text>.
    titleStyle: {
      transformOrigin: 'left center',
      transform: [{ scale: scrollY.interpolate({ ...range, outputRange: [1, 22 / 36] }) }],
    },
    // Apply to the row holding the title and its action buttons.
    rowStyle: {
      transform: [{ translateY: scrollY.interpolate({ ...range, outputRange: [0, -8] }) }],
    },
  };
}
