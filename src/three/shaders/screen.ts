// Project screens: the screenshot is shown as a self-lit display with a
// procedural reveal (noise dissolve with a glowing edge), a faint scanline
// sweep on hover, edge vignette and a dim factor for out-of-focus screens.
export const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const screenFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uReveal;
  uniform float uHover;
  uniform float uDim;
  uniform float uTime;
  uniform vec3 uAccent;
  uniform vec3 uBlank;
  uniform vec2 uCover;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec2 tuv = (vUv - 0.5) * uCover + 0.5;
    vec3 img = uHasMap > 0.5 ? texture2D(uMap, tuv).rgb : uBlank;

    // Reveal: cells switch on from a noise field, with an accent edge.
    float n = noise(vUv * vec2(14.0, 9.0)) * 0.75 + vUv.y * 0.25;
    float r = uReveal * 1.25;
    float on = smoothstep(r - 0.08, r, n);
    float edge = smoothstep(r - 0.12, r - 0.04, n) - on;
    vec3 col = mix(img, uBlank, on);
    col += uAccent * edge * 1.6;

    // Hover: a single bright scan band moving down the screen.
    float band = exp(-pow((fract(vUv.y + uTime * 0.35) - 0.5) * 18.0, 2.0));
    col += uAccent * band * 0.10 * uHover;
    col *= 0.96 + 0.04 * sin(vUv.y * 900.0) * uHover;

    // Display vignette and focus dimming.
    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * 0.55;
    col *= mix(1.0, 0.32, uDim);
    col *= 0.9;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;
