import clips from "./motion.json";
import { clamp, lerp, smoothstep } from "./seededNoise";

// Sampled in Blender from the eight 30 fps Mixamo actions. Distances are in
// metres, angles in radians. No FBX, GLB or skeletal renderer is needed here.
export function sample(values: number[], phase: number) {
  const f = clamp(phase) * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(f));
  return lerp(values[i], values[i + 1], f - i);
}

export function chargePose(story: number, blue: boolean) {
  const start = blue ? 0.086 : 0.194;
  const finish = blue ? 0.14 : 0.248;
  const phase = clamp((story - start) / (finish - start));
  // Give the short compression in the source clip more scroll distance.
  const gather = smoothstep(0, 0.45, phase);
  const burst = smoothstep(0.45, 0.68, phase);
  const relax = smoothstep(0.74, 1, phase);
  return {
    phase: 0.2 * gather + 0.185 * burst + 0.32 * relax,
    gather: gather - burst,
    release: burst - relax,
    grip: phase >= 0.07 && phase < 0.945,
    aura: smoothstep(finish, finish + 0.012, story),
  };
}

// The drawings start with a heel strike. Align that event with the first
// maximum separation of the reference ankles, then play one full cycle.
const { Walk, Jump, Fly, Reach, Crouch } = clips;
const separation = Walk.lFoot.map((x, i) => x - Walk.rFoot[i]);
const strike = separation.indexOf(Math.max(...separation)) / (separation.length - 1);
export function walkDistance(phase: number) {
  const path = Walk.travel;
  const length = path[path.length - 1] - path[0];
  const f = phase + strike;
  return clamp((sample(path, f % 1) + Math.floor(f) * length - sample(path, strike)) / length);
}

export function anticipation(bend: number, drive: number) {
  // Stop before the rear knee touches the ground.
  const f = lerp(0.125, 0.336, bend);
  const lift = clamp((sample(Jump.hip, drive * 0.11) - Jump.hip[0]) / 0.23);
  const load = clamp((Crouch.hip[0] - sample(Crouch.hip, f)) / 0.33) * (1 - lift);
  return {
    load,
    lean: lerp(sample(Crouch.lean, f), Jump.lean[0], lift),
    near: sample(Crouch.rForward, f),
    far: sample(Crouch.lForward, f),
    lift,
  };
}

export function airPose(story: number) {
  const jump = clamp((story - 0.51) / 0.122);
  const flight = clamp((story - 0.555) / 0.235);
  const reach = clamp((story - 0.573) / 0.132);
  const glide = smoothstep(0.547, 0.61, story);
  const extension = clamp((sample(Reach.rForward, reach) - Reach.rForward[0]) / 0.482);
  const elevation = sample(Reach.rLift, reach);

  return {
    height: (sample(Jump.hip, jump) - Jump.hip[0]) * (1 - glide),
    angle: lerp(sample(Jump.lean, jump) - 0.25, sample(Fly.lean, flight) - 1.32, glide),
    knee: sample(Jump.lLeg, jump) - Jump.lLeg[0],
    kick: sample(Jump.rLeg, jump) - Jump.rLeg[0],
    elbow: sample(Jump.rBend, jump) - 1.285,
    launchBend: 1 - smoothstep(0.566, 0.599, story),
    trail: sample(Fly.lLift, flight) + 0.1,
    lead: sample(Fly.rLift, flight) + 0.1,
    bend: sample(Reach.rBend, reach),
    elevation,
    extension,
  };
}
