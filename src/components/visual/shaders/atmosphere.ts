export const atmosphereVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const atmosphereFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepEmerald;
  uniform vec3 uCosmicBlue;
  uniform vec3 uBifrostCyan;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.02;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.045;

    float n1 = fbm(uv * vec2(2.6, 1.8) + vec2(t, -t * 0.6));
    float n2 = fbm(uv * vec2(3.8, 2.4) - vec2(t * 0.7, t * 0.35));
    float mist = smoothstep(0.28, 0.85, n1 * 0.62 + n2 * 0.38);

    // Keep center subtly clearer so typography remains sharp & legible
    float radial = smoothstep(0.0, 0.92, length((uv - vec2(0.5, 0.5)) * vec2(1.25, 1.5)));

    vec3 col = mix(uCosmicBlue, uDeepEmerald, n1);
    col = mix(col, uBifrostCyan, n2 * 0.22);

    float alpha = mist * (0.14 + 0.16 * radial);
    gl_FragColor = vec4(col, alpha);
  }
`;
