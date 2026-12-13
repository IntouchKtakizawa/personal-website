// Constellation edges. One LineSegments draws every edge; each vertex
// carries its group index (-1 for hub-to-hub links) and an edge kind:
// 0 = hub spoke, 1 = skill-to-skill, 2 = hub-to-hub. The selected group's
// edges brighten towards the accent; the rest dim while something is chosen.
export const edgeVertex = /* glsl */ `
  attribute float aGroup;
  attribute float aKind;
  varying float vGroup;
  varying float vKind;
  void main() {
    vGroup = aGroup;
    vKind = aKind;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const edgeFragment = /* glsl */ `
  uniform float uSelGroup;
  uniform float uSel;
  uniform vec3 uInk;
  uniform vec3 uAccent;
  varying float vGroup;
  varying float vKind;

  void main() {
    float mine = 1.0 - step(0.5, abs(vGroup - uSelGroup));
    float base = vKind > 1.5 ? 0.12 : (vKind > 0.5 ? 0.34 : 0.2);
    float lit = mine * uSel;
    float alpha = base * (1.0 - uSel * 0.6) + lit * (vKind > 0.5 ? 0.62 : 0.45);
    vec3 col = mix(uInk, uAccent, lit);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;
