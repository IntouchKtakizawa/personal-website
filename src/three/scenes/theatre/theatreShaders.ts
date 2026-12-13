// Shaders for the miniature theatre. All three read the same lighting-desk
// state (fed in as uniforms each frame), so the floor pools, the beams in the
// haze and the cyclorama always agree with each other and with the console.

export const MAX_FIXTURES = 6;

/** Shared vertex shader: world position, view-space normal, fog. */
export const worldVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  varying vec3 vLocal;
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/**
 * Stage deck: boards, plus every fixture's pool of light computed
 * analytically (soft-edged disc at its focus point, radius from zoom).
 * Uniform positions are in the deck's local XZ (metres from centre).
 */
export const deckFragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uSeam;
  uniform vec3 uWash;
  uniform vec3 uCol[${MAX_FIXTURES}];
  uniform vec2 uPos[${MAX_FIXTURES}];
  uniform float uRad[${MAX_FIXTURES}];
  uniform float uAmbient;
  varying vec3 vLocal;
  varying vec2 vUv;
  #include <fog_pars_fragment>

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    // The plane is rotated flat, so local (x, y) is stage (x, -z).
    vec2 p = vec2(vLocal.x, -vLocal.y);

    // Boards running across the stage, with a little per-board tone.
    float board = floor(p.y / 0.22);
    float seam = 1.0 - smoothstep(0.0, fwidth(p.y) * 1.5, abs(fract(p.y / 0.22) - 0.5) * 0.22 - 0.105);
    vec3 base = uBase * (0.92 + 0.12 * hash(board));
    base = mix(base, uSeam, seam * 0.6);

    vec3 light = vec3(uAmbient) + uWash;
    for (int i = 0; i < ${MAX_FIXTURES}; i++) {
      float d = length(p - uPos[i]);
      float r = uRad[i];
      // Bright core, soft field edge, like a profile slightly out of focus.
      float pool = smoothstep(r, r * 0.55, d);
      light += uCol[i] * pool * 1.6;
    }
    gl_FragColor = vec4(base * light, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** Cyclorama: the back wall, lit from a groundrow so it glows strongest low down. */
export const cycFragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uCyc;
  uniform vec3 uWash;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  void main() {
    float ground = pow(1.0 - vUv.y, 1.6);
    float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    vec3 col = uBase * (0.35 + uWash * 0.5) + uCyc * (0.1 + ground * 0.9) * edge;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/**
 * A beam in the haze: an open cone from the lens to the floor, drawn
 * additively. Brightest near the lens, soft at the silhouette edges (where we
 * look through less haze), and with slowly drifting haze texture.
 */
export const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uLevel;
  uniform float uTime;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying vec3 vNormalW;

  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n = dot(i, vec3(1.0, 57.0, 113.0));
    float a = fract(sin(n) * 43758.5), b = fract(sin(n + 1.0) * 43758.5);
    float c = fract(sin(n + 57.0) * 43758.5), d = fract(sin(n + 58.0) * 43758.5);
    float e = fract(sin(n + 113.0) * 43758.5), g = fract(sin(n + 114.0) * 43758.5);
    float h = fract(sin(n + 170.0) * 43758.5), k = fract(sin(n + 171.0) * 43758.5);
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float facing = abs(dot(normalize(vNormalW), viewDir));
    float soft = pow(facing, 2.2);
    // uv.y is 1 at the lens, 0 at the floor.
    float along = mix(0.35, 1.0, pow(vUv.y, 1.4));
    float haze = 0.65 + 0.35 * noise(vWorld * 2.2 + vec3(0.0, uTime * 0.25, uTime * 0.12));
    float a = uLevel * soft * along * haze;
    gl_FragColor = vec4(uColor, a); // AdditiveBlending: src * alpha + dst
    #include <colorspace_fragment>
  }
`;
