// Flow paths from the DevFoundy hub to each product: a thin tube whose
// surface carries short pulses travelling outward (uv.x runs hub -> product).
// uActive (0..1) brightens the selected path; uDim fades the others.
export const flowVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const flowFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uActive;
  uniform float uDim;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  varying vec2 vUv;

  void main() {
    float along = vUv.x;
    // Pulse train moving outward. Each pulse has a soft tail behind it.
    float speed = mix(0.32, 0.6, uActive);
    float k = fract(along * mix(3.0, 4.0, uActive) - uTime * speed + uPhase);
    float pulse = smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.08, 0.42, k));
    // Fade in at the hub and out at the product so the tube reads as a beam.
    float ends = smoothstep(0.0, 0.06, along) * (1.0 - smoothstep(0.94, 1.0, along));
    // A faint rim from the tube's circumference makes it read as round.
    float rim = 0.65 + 0.35 * sin(vUv.y * 6.2831853);

    float strength = mix(0.55, 1.0, uActive) * (1.0 - 0.7 * uDim);
    vec3 col = mix(uBase, uAccent, clamp(0.25 + uActive * 0.45 + pulse * 0.8, 0.0, 1.0));
    float alpha = (mix(0.22, 0.42, uActive) * rim + pulse * mix(0.55, 1.0, uActive)) * strength * ends;

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;
