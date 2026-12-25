export const energyStreamVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPhase;
  uniform float uAmp;
  uniform vec2 uPointer;
  uniform float uPointerStrength;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vPulse;
  varying float vWidthMod;
  varying float vDepthFade;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Multi-frequency living turbulence along the stream
    float waveA = sin(uv.x * 12.0 - uTime * uSpeed + uPhase) * uAmp;
    float waveB = cos(uv.x * 7.5 - uTime * (uSpeed * 0.72) + uPhase * 1.6) * (uAmp * 0.58);
    float waveC = sin(uv.x * 21.0 - uTime * (uSpeed * 1.35) + uPhase * 2.4) * (uAmp * 0.22);
    pos.y += waveA + waveB + waveC;
    pos.z += sin(uv.x * 9.0 + uTime * (uSpeed * 0.48) + uPhase) * (uAmp * 0.4);

    // Dynamic radial breathing (width variation along the curve)
    vWidthMod = 0.72 + 0.28 * sin(uv.x * 9.0 - uTime * (uSpeed * 1.2) + uPhase);
    pos += normal * (vWidthMod - 0.85) * 0.045;

    // Gentle cursor-responsive bend in NDC space
    vec4 mvBase = modelViewMatrix * vec4(pos, 1.0);
    vec4 clipBase = projectionMatrix * mvBase;
    vec2 ndc = clipBase.xy / max(clipBase.w, 0.001);
    float distToCursor = length(ndc - uPointer);
    float influence = smoothstep(0.62, 0.0, distToCursor) * uPointerStrength;
    pos.y += (uPointer.y - ndc.y) * influence * 0.36;
    pos.x += (uPointer.x - ndc.x) * influence * 0.14;

    // Dual travelling energy pulses along each ribbon
    float p1 = pow(max(0.0, sin(uv.x * 14.0 - uTime * (uSpeed * 1.95) + uPhase)), 9.0);
    float p2 = pow(max(0.0, sin(uv.x * 8.0 - uTime * (uSpeed * 1.15) + uPhase * 2.3)), 7.0);
    vPulse = clamp(p1 + p2 * 0.65, 0.0, 1.2);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);

    // Smooth depth fade so distant streams sit calmly behind UI
    vDepthFade = clamp(smoothstep(16.0, 6.0, -mvPosition.z), 0.32, 1.0);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const energyStreamFragmentShader = /* glsl */ `
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  uniform vec3 uColorAccent;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uPhase;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vPulse;
  varying float vWidthMod;
  varying float vDepthFade;

  void main() {
    // Fresnel-style soft edge falloff
    float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float softEdge = pow(ndv, 1.75);
    float rim = pow(1.0 - ndv, 2.2) * 0.4;

    // Three braided internal light filaments + electrical micro-branching
    float f1 = sin(vUv.y * 18.84955 + vUv.x * 16.0 - uTime * uSpeed * 2.1 + uPhase);
    float f2 = sin(vUv.y * 31.4159 - vUv.x * 11.0 + uTime * uSpeed * 1.4 + uPhase * 2.1);
    float f3 = sin(vUv.y * 43.9823 + vUv.x * 23.0 - uTime * uSpeed * 2.8 + uPhase * 0.7);
    float filament = smoothstep(0.18, 0.96, f1 * 0.5 + f2 * 0.3 + f3 * 0.2);

    // Subtle electrical crackle spark along ridge
    float spark = pow(max(0.0, f3 * f1), 5.0);

    // Fade tips cleanly into cosmic depth
    float tipFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

    // Slightly calm down behind the center reading band for crisp legibility
    float centerCalm = mix(0.68, 1.0, smoothstep(0.0, 0.38, abs(vUv.x - 0.5)));

    vec3 col = mix(uColorEdge, uColorCore, softEdge * 0.65 + filament * 0.35);
    col = mix(col, uColorAccent, clamp(vPulse * 0.68 + spark * 0.55, 0.0, 1.0));

    float intensity = (0.24 + 0.44 * softEdge + 0.42 * filament + 0.65 * vPulse + 0.35 * spark + rim) * vWidthMod;
    float alpha = clamp(intensity * tipFade * vDepthFade * centerCalm * uOpacity, 0.0, 0.78);

    gl_FragColor = vec4(col * intensity, alpha);
  }
`;
