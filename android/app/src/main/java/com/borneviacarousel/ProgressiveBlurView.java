package com.borneviacarousel;

import android.content.Context;
import android.graphics.BlendMode;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.RenderEffect;
import android.graphics.Shader;
import android.os.Build;
import android.util.Log;

import androidx.annotation.RequiresApi;

import com.facebook.react.views.view.ReactViewGroup;

import java.util.ArrayList;

/**
 * A container whose own content is blurred towards its top and/or bottom edge — the
 * "scroll edge effect". Headers / buttons drawn on top of it stay sharp.
 *
 * Implementation (Android 12+, API 31): the platform's optimized Gaussian blur
 * (RenderEffect.createBlurEffect — downsampled internally, far cheaper than a custom
 * per-pixel shader) is masked by a vertical alpha gradient and composited over the sharp
 * content:
 *
 *   result = content  SRC_OVER  (blur(content)  SRC_IN  gradientMask)
 *
 * Progressive edges ramp the mask from opaque at the edge to transparent; flat edges keep
 * it fully opaque for the bar's height (a regular frosted bar). Each edge has its own
 * radius. Older Android renders unblurred.
 */
public class ProgressiveBlurView extends ReactViewGroup {
  private static final String TAG = "ProgressiveBlurView";

  private float topDp = 0f;
  private float bottomDp = 0f;
  private float radiusDp = 14f;
  private float flatRadiusDp = 16f;
  private boolean topFlat = false;
  private boolean bottomFlat = false;
  private boolean blurEnabled = true;
  private boolean failed = false;

  private boolean updatePosted = false;
  // Several props usually change in the same frame (heights, radius, flat flags, size):
  // coalesce them into one effect update.
  private final Runnable applyRunnable = () -> {
    updatePosted = false;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !failed) applyEffect();
  };

  public ProgressiveBlurView(Context context) {
    super(context);
  }

  public void setTopHeight(float dp) {
    if (dp == topDp) return;
    topDp = dp;
    updateEffect();
  }

  public void setBottomHeight(float dp) {
    if (dp == bottomDp) return;
    bottomDp = dp;
    updateEffect();
  }

  public void setMaxRadius(float dp) {
    if (dp == radiusDp) return;
    radiusDp = dp;
    updateEffect();
  }

  public void setFlatRadius(float dp) {
    if (dp == flatRadiusDp) return;
    flatRadiusDp = dp;
    updateEffect();
  }

  public void setTopFlat(boolean flat) {
    if (flat == topFlat) return;
    topFlat = flat;
    updateEffect();
  }

  public void setBottomFlat(boolean flat) {
    if (flat == bottomFlat) return;
    bottomFlat = flat;
    updateEffect();
  }

  /** JS turns the blur off while the screen is animating in/out, or globally from Settings. */
  public void setBlurEnabled(boolean enabled) {
    if (enabled == blurEnabled) return;
    blurEnabled = enabled;
    updateEffect();
  }

  @Override
  protected void onSizeChanged(int w, int h, int oldw, int oldh) {
    super.onSizeChanged(w, h, oldw, oldh);
    updateEffect();
  }

  private void updateEffect() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || failed || updatePosted) return;
    updatePosted = true;
    post(applyRunnable);
  }

  @RequiresApi(api = Build.VERSION_CODES.S)
  private void applyEffect() {
    int w = getWidth();
    int h = getHeight();
    if (w == 0 || h == 0) return;
    if (!blurEnabled || (topDp <= 0 && bottomDp <= 0) || radiusDp <= 0) {
      setRenderEffect(null);
      return;
    }
    try {
      float d = getResources().getDisplayMetrics().density;
      RenderEffect result = RenderEffect.createOffsetEffect(0f, 0f); // the sharp content
      if (topDp > 0) {
        result = over(result, edgeLayer(true, topDp * d, (topFlat ? flatRadiusDp : radiusDp) * d, topFlat, h));
      }
      if (bottomDp > 0) {
        result = over(result, edgeLayer(false, bottomDp * d, (bottomFlat ? flatRadiusDp : radiusDp) * d, bottomFlat, h));
      }
      setRenderEffect(result);
    } catch (Throwable t) {
      // Never crash the app over a visual effect: fall back to no blur.
      failed = true;
      Log.w(TAG, "Progressive blur unavailable", t);
      setRenderEffect(null);
    }
  }

  @RequiresApi(api = Build.VERSION_CODES.S)
  private static RenderEffect over(RenderEffect below, RenderEffect above) {
    return RenderEffect.createBlendModeEffect(below, above, BlendMode.SRC_OVER);
  }

  /** Blurred copy of the content, visible only where the edge mask is opaque. */
  @RequiresApi(api = Build.VERSION_CODES.S)
  private static RenderEffect edgeLayer(boolean top, float zonePx, float radiusPx, boolean flat, int height) {
    float r = Math.max(radiusPx, 1f);
    RenderEffect blurred = RenderEffect.createBlurEffect(r, r, Shader.TileMode.CLAMP);
    RenderEffect mask = RenderEffect.createShaderEffect(edgeMask(top, zonePx, flat, height));
    return RenderEffect.createBlendModeEffect(mask, blurred, BlendMode.SRC_IN);
  }

  /**
   * Vertical alpha mask. Stops are listed as distances from the blurred edge (0 = edge),
   * then converted to ascending gradient positions.
   */
  private static Shader edgeMask(boolean top, float zonePx, boolean flat, int height) {
    float z = Math.max(1f, Math.min(zonePx, height - 1f));
    ArrayList<float[]> stops = new ArrayList<>(); // {distanceFromEdge, alpha}
    if (flat) {
      stops.add(new float[] {0f, 1f});
      stops.add(new float[] {z - 0.5f, 1f});
      stops.add(new float[] {z + 0.5f, 0f});
    } else {
      float[] t = {0f, 0.25f, 0.5f, 0.75f, 1f};
      float[] a = {1f, 0.84f, 0.5f, 0.16f, 0f};
      for (int i = 0; i < t.length; i++) stops.add(new float[] {t[i] * z, a[i]});
    }
    stops.add(new float[] {height, 0f});

    int n = stops.size();
    float[] positions = new float[n];
    int[] colors = new int[n];
    for (int i = 0; i < n; i++) {
      // top: distance == y; bottom: y = height - distance, so walk the list backwards
      float[] s = top ? stops.get(i) : stops.get(n - 1 - i);
      float y = top ? s[0] : height - s[0];
      positions[i] = Math.max(0f, Math.min(1f, y / height));
      colors[i] = Color.argb(Math.round(s[1] * 255), 0, 0, 0);
    }
    return new LinearGradient(0, 0, 0, height, colors, positions, Shader.TileMode.CLAMP);
  }
}
