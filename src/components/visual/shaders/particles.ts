export const particlesVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aColorMix;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  uniform float uPointerStrength;

  varying float vTwinkle;
  varying float vColorMix;

  void main() {
    vec3 pos = position;

    // Slow continuous orbital drift
    pos.x += sin(uTime * 0.18 + aPhase) * 0.28;
    pos.y += cos(uTime * 0.14 + aPhase * 1.3) * 0.22;

    // Subtle twinkle modulation
    vTwinkle = 0.52 + 0.48 * sin(uTime * (1.2 + aColorMix * 1.4) + aPhase * 3.1);
    vColorMix = aColorMix;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipPos = projectionMatrix * mvPosition;
    vec2 ndc = clipPos.xy / max(clipPos.w, 0.001);

    // Gentle cursor deflection
    float d = length(ndc - uPointer);
    float push = smoothstep(0.45, 0.0, d) * uPointerStrength;
    mvPosition.xy += normalize(ndc - uPointer + vec2(0.0001)) * push * 0.35;

    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / max(-mvPosition.z, 1.5)), 1.0, 7.0);
  }
`;

export const particlesFragmentShader = /* glsl */ `
  uniform vec3 uColorCyan;
  uniform vec3 uColorEmerald;
  uniform vec3 uColorGold;
  uniform float uOpacity;

  varying float vTwinkle;
  varying float vColorMix;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);
    if (dist > 0.5) discard;

    float glow = smoothstep(0.5, 0.0, dist);
    glow = pow(glow, 2.2);

    vec3 col = mix(uColorCyan, uColorEmerald, smoothstep(0.0, 0.6, vColorMix));
    col = mix(col, uColorGold, smoothstep(0.72, 1.0, vColorMix));

    gl_FragColor = vec4(col, glow * vTwinkle * uOpacity);
  }
`;
