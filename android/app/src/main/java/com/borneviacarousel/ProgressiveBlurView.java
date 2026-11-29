package com.borneviacarousel;

import android.content.Context;
import android.graphics.RenderEffect;
import android.graphics.RuntimeShader;
import android.os.Build;
import android.util.Log;

import androidx.annotation.RequiresApi;

import com.facebook.react.views.view.ReactViewGroup;

/**
 * A container whose own content is blurred progressively towards its top and/or bottom
 * edge (strongest at the edge, zero further in) — the "scroll edge" effect.
 *
 * Implemented as a GPU RenderEffect on this view: two chained AGSL passes (horizontal +
 * vertical) of a Gaussian whose radius depends on the pixel's distance from the edge.
 * Because only this view's content is blurred, headers / buttons drawn on top of it stay
 * sharp. Requires Android 13 (API 33, RuntimeShader); older versions render unblurred.
 */
public class ProgressiveBlurView extends ReactViewGroup {
  private static final String TAG = "ProgressiveBlurView";

  // Variable-radius 1D Gaussian. `dir` = (1,0) for the horizontal pass, (0,1) vertical.
  private static final String SHADER =
      "uniform shader content;\n"
          + "uniform float width;\n"
          + "uniform float height;\n"
          + "uniform float topH;\n"
          + "uniform float bottomH;\n"
          + "uniform float maxR;\n"
          + "uniform float flatR;\n"
          + "uniform float topFlat;\n"
          + "uniform float bottomFlat;\n"
          + "uniform float2 dir;\n"
          // Flat edge = uniform frosted blur under a bar; otherwise smoothstep ramp to the edge.
          + "float radiusAt(float y) {\n"
          + "  if (topH > 0.0 && y < topH) {\n"
          + "    if (topFlat > 0.5) { return flatR; }\n"
          + "    float t = clamp(1.0 - y / topH, 0.0, 1.0);\n"
          + "    return maxR * t * t * (3.0 - 2.0 * t);\n"
          + "  }\n"
          + "  if (bottomH > 0.0 && y > height - bottomH) {\n"
          + "    if (bottomFlat > 0.5) { return flatR; }\n"
          + "    float t = clamp((y - (height - bottomH)) / bottomH, 0.0, 1.0);\n"
          + "    return maxR * t * t * (3.0 - 2.0 * t);\n"
          + "  }\n"
          + "  return 0.0;\n"
          + "}\n"
          + "half4 main(float2 p) {\n"
          + "  float r = radiusAt(p.y);\n"
          + "  if (r < 0.5) { return content.eval(p); }\n"
          + "  float4 sum = float4(0.0);\n"
          + "  float wsum = 0.0;\n"
          + "  for (int i = -4; i <= 4; i++) {\n"
          + "    float fi = float(i);\n"
          + "    float w = exp(-(fi * fi) / 6.0);\n"
          + "    float2 q = p + dir * fi * (r / 4.0);\n"
          + "    q = clamp(q, float2(0.5, 0.5), float2(width - 0.5, height - 0.5));\n"
          + "    sum += float4(content.eval(q)) * w;\n"
          + "    wsum += w;\n"
          + "  }\n"
          + "  return half4(sum / wsum);\n"
          + "}\n";

  private float topDp = 0f;
  private float bottomDp = 0f;
  private float radiusDp = 14f;
  private float flatRadiusDp = 16f;
  private boolean topFlat = false;
  private boolean bottomFlat = false;
  private boolean blurEnabled = true;
  private boolean failed = false;

  // Compiled once per view and reused; only uniforms change afterwards. (Re-compiling the
  // AGSL on every prop/layout change was a major source of hitches when opening screens.)
  private Object horizontalShader; // RuntimeShader (API 33+)
  private Object verticalShader;
  private boolean updatePosted = false;
  // Several props usually change in the same frame (heights, radius, flat flags, size):
  // coalesce them into one effect update.
  private final Runnable applyRunnable = () -> {
    updatePosted = false;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !failed) applyEffect();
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

  /** JS turns the blur off while the screen is animating in/out (content changes every frame). */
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
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || failed || updatePosted) return;
    updatePosted = true;
    post(applyRunnable);
  }

  @RequiresApi(api = Build.VERSION_CODES.TIRAMISU)
  private void applyEffect() {
    int w = getWidth();
    int h = getHeight();
    if (w == 0 || h == 0) return;
    if (!blurEnabled || (topDp <= 0 && bottomDp <= 0) || radiusDp <= 0) {
      setRenderEffect(null);
      return;
    }
    try {
      if (horizontalShader == null) {
        horizontalShader = new RuntimeShader(SHADER);
        verticalShader = new RuntimeShader(SHADER);
      }
      float d = getResources().getDisplayMetrics().density;
      RuntimeShader hs = (RuntimeShader) horizontalShader;
      RuntimeShader vs = (RuntimeShader) verticalShader;
      setUniforms(hs, w, h, d, 1f, 0f);
      setUniforms(vs, w, h, d, 0f, 1f);
      RenderEffect horizontal = RenderEffect.createRuntimeShaderEffect(hs, "content");
      RenderEffect vertical = RenderEffect.createRuntimeShaderEffect(vs, "content");
      setRenderEffect(RenderEffect.createChainEffect(vertical, horizontal));
    } catch (Throwable t) {
      // Never crash the app over a visual effect: fall back to no blur.
      failed = true;
      Log.w(TAG, "Progressive blur unavailable", t);
      setRenderEffect(null);
    }
  }

  @RequiresApi(api = Build.VERSION_CODES.TIRAMISU)
  private void setUniforms(RuntimeShader shader, int w, int h, float density, float dx, float dy) {
    shader.setFloatUniform("width", w);
    shader.setFloatUniform("height", h);
    shader.setFloatUniform("topH", topDp * density);
    shader.setFloatUniform("bottomH", bottomDp * density);
    shader.setFloatUniform("maxR", radiusDp * density);
    shader.setFloatUniform("flatR", flatRadiusDp * density);
    shader.setFloatUniform("topFlat", topFlat ? 1f : 0f);
    shader.setFloatUniform("bottomFlat", bottomFlat ? 1f : 0f);
    shader.setFloatUniform("dir", dx, dy);
  }
}
