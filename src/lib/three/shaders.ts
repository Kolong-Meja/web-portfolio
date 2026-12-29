export const orbVertexShader = `
  uniform float uTime;
  uniform vec3 uRipples[RIPPLE_COUNT];

  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying float vWaveBand;
  varying float vRipple;

  void main() {
    // Keep the swells horizontal as the sphere rotates. Cross currents bend the crests.
    vec3 n = normalMatrix * normal;
    vec3 p = mat3(modelViewMatrix) * position;
    float drift = 1.6 * p.x + 0.85 * p.z + 0.75 * uTime;
    float level = p.y + 0.22 * sin(drift);
    vec3 a = vec3(0.45, 3.2, 1.3);
    vec3 b = vec3(-1.4, 5.8, 1.95);
    vec3 c = vec3(2.3, 9.2, -1.2);
    vec3 water = vec3(p.x, level, p.z);
    vec3 phase = vec3(dot(water, a), dot(water, b), dot(water, c))
      - uTime * vec3(1.7, 2.3, 3.1);
    vec3 waves = sin(phase);
    vec3 amplitude = vec3(0.14, 0.065, 0.027);
    float height = dot(waves, amplitude);
    vec3 slope = cos(phase) * amplitude;
    vec3 surface = a * slope.x + b * slope.y + c * slope.z;
    surface.xz += surface.y * 0.22 * cos(drift) * vec2(1.6, 0.85);
    vWaveBand = smoothstep(-0.6, 0.95, dot(waves, vec3(0.52, 0.32, 0.16)));
    vNormal = n - (surface - n * dot(n, surface));
    vec3 pos = p + modelViewMatrix[3].xyz + n * height;
    vec2 screen = pos.xy * projectionMatrix[0][0] / -pos.z;
    vRipple = 0.0;
    for (int i = 0; i < RIPPLE_COUNT; i++) {
      float age = uTime - uRipples[i].z;
      if (age >= 1.42) continue;
      vec2 offset = screen - uRipples[i].xy;
      float d = length(offset);
      float front = d - age * 0.88;
      float envelope = 1.0 - smoothstep(0.0, 0.26, abs(front));
      float strength = envelope * smoothstep(0.0, 0.09, age) * (1.0 - smoothstep(0.12, 1.42, age));
      float angle = front * 28.0;
      vRipple += cos(angle) * strength;
      vNormal.xy += offset / max(d, 0.001) * (0.95 * sin(angle) * strength);
    }
    pos += n * (0.105 * clamp(vRipple, -1.2, 1.2));
    vViewPosition = -pos;
    gl_Position = projectionMatrix * vec4(pos, 1.0);
  }
`;

export const orbFragmentShader = `
  uniform vec3 uBaseColor;
  uniform vec3 uRimColor;
  uniform vec3 uHighlightColor;
  uniform vec3 uAccentColor;
  uniform vec2 uPointer;
  uniform float uResolution;
  uniform float uTouchInfluence;

  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying float vWaveBand;
  varying float vRipple;

  void main() {
    vec3 viewDir = normalize(vViewPosition);
    vec3 n = normalize(vNormal);
    float edge = 1.0 - max(dot(viewDir, n), 0.0);
    float reflection = smoothstep(-0.35, 0.8, n.y) * vWaveBand;
    vec3 color = uBaseColor + uRimColor * edge * edge
      + uHighlightColor * (0.16 * edge + 0.46 * reflection + 0.09 * vWaveBand);

    float wake = max(vRipple, 0.0);
    color += uAccentColor * (0.32 * wake * wake);
    if (uTouchInfluence > 0.001) {
      vec2 offset = gl_FragCoord.xy * (2.0 / uResolution) - 1.0 - uPointer;
      float r2 = dot(offset, offset);
      float halo = 1.0 / (1.0 + 45.0 * r2);
      color += uAccentColor * 0.52 * halo * halo * uTouchInfluence;
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;
