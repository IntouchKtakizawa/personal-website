// Stage floor: an anti-aliased grid with tape-mark crosses, a soft pool of
// light that follows the camera's subject, and a slow scan line. Fog-aware.
export const floorVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const floorFragment = /* glsl */ `
  uniform vec3 uFloor;
  uniform vec3 uGrid;
  uniform vec3 uAccent;
  uniform vec2 uFocus;
  uniform float uTime;
  uniform float uPool;
  uniform float uScan;
  varying vec3 vWorld;
  #include <fog_pars_fragment>

  float gridLine(vec2 p, float spacing, float width) {
    vec2 g = abs(fract(p / spacing - 0.5) - 0.5) * spacing;
    vec2 w = fwidth(p) * width;
    vec2 l = 1.0 - smoothstep(vec2(0.0), w, g);
    return max(l.x, l.y);
  }

  void main() {
    vec2 p = vWorld.xz;
    float d = length(p - uFocus);
    float minor = gridLine(p, 1.0, 0.9) * 0.35;
    float major = gridLine(p, 5.0, 1.3) * 0.8;
    // Fade the grid out away from the subject so it reads as a stage, not graph paper.
    float fade = 1.0 - smoothstep(4.0, 22.0, d);
    vec3 col = uFloor;
    col = mix(col, uGrid, max(minor, major) * fade);

    // Tape-mark crosses every 5 m near the subject.
    vec2 cell = abs(fract(p / 5.0 + 0.5) - 0.5) * 5.0;
    float cross = (1.0 - smoothstep(0.0, 0.03 + fwidth(p.x), min(cell.x, cell.y))) * step(max(cell.x, cell.y), 0.28);
    col = mix(col, uAccent, cross * 0.7 * fade);

    // Pool of light under the subject.
    float pool = exp(-d * d * 0.03) * uPool;
    col += uAccent * pool * 0.06 + vec3(pool * 0.05);

    // A slow scan line travelling along the stage.
    float scan = exp(-pow((p.y + mod(uTime * 6.0, 120.0) - 60.0 - uFocus.y), 2.0) * 0.6) * uScan * fade;
    col += uAccent * scan * 0.18;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;
