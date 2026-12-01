import * as THREE from 'three';

/**
 * Samples a zero-allocation, multi-octave 3D wind & eddy turbulence field.
 * Combines slow sweeping salon/garden breezes with localized curl eddies and thermal updrafts.
 */
export function sampleWindTurbulence(
  x: number,
  y: number,
  z: number,
  time: number,
  out: THREE.Vector3,
  strength = 1.0
): THREE.Vector3 {
  // Slow sweeping synoptic breeze
  const gustEnvelope = 0.72 + 0.38 * Math.sin(time * 0.37 + z * 0.18);
  const macroX = Math.sin(time * 0.52 + z * 0.24 + y * 0.15) * 0.65;
  const macroZ = Math.cos(time * 0.44 + x * 0.22 - y * 0.12) * 0.48;

  // Spatial curl-like eddies
  const eddyX =
    Math.sin(y * 1.15 - time * 1.35 + z * 0.78) * 0.42 +
    Math.cos(z * 1.75 + time * 1.95) * 0.22;
  const eddyZ =
    Math.cos(x * 1.12 + time * 1.25 - y * 0.82) * 0.42 +
    Math.sin(x * 1.65 - time * 1.8) * 0.22;

  // Gentle vertical thermal currents
  const thermalY =
    Math.sin(x * 0.85 + z * 0.92 + time * 1.08) * 0.28 +
    Math.cos((x - z) * 1.35 - time * 1.45) * 0.14;

  out.set(
    (macroX + eddyX) * gustEnvelope * strength,
    thermalY * strength,
    (macroZ + eddyZ) * gustEnvelope * strength
  );
  return out;
}

/**
 * Resolves soft collision against an upright cylinder obstacle (fountain, cake tier, column).
 * Supports both landing/gliding on the flat top cap and deflecting off the curved side wall.
 */
export function collideCylinder(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  cx: number,
  cz: number,
  radius: number,
  minY: number,
  maxY: number,
  restitution = 0.28,
  surfaceFriction = 0.86
): boolean {
  if (pos.y < minY || pos.y > maxY + 0.04) return false;

  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return false;

  // Top cap landing / skimming when near top surface and moving downward
  if (pos.y >= maxY - 0.12 && vel.y <= 0.25) {
    pos.y = maxY + 0.015;
    if (vel.y < -0.18) {
      vel.y = -vel.y * restitution;
    } else {
      vel.y = 0;
    }
    vel.x *= surfaceFriction;
    vel.z *= surfaceFriction;
    return true;
  }

  // Side-wall radial deflection
  const dist = Math.sqrt(distSq);
  const nx = dist > 0.0001 ? dx / dist : 1;
  const nz = dist > 0.0001 ? dz / dist : 0;
  pos.x = cx + nx * (radius + 0.015);
  pos.z = cz + nz * (radius + 0.015);

  const vn = vel.x * nx + vel.z * nz;
  if (vn < 0) {
    vel.x -= (1 + restitution) * vn * nx;
    vel.z -= (1 + restitution) * vn * nz;
  }
  vel.x *= 0.92;
  vel.z *= 0.92;
  return true;
}

/**
 * Resolves soft collision against an axis-aligned box obstacle (planter beds, garden benches).
 */
export function collideBox(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  restitution = 0.25,
  surfaceFriction = 0.85
): boolean {
  if (
    pos.x < minX ||
    pos.x > maxX ||
    pos.y < minY ||
    pos.y > maxY + 0.03 ||
    pos.z < minZ ||
    pos.z > maxZ
  ) {
    return false;
  }

  // Top face landing / deflection
  if (pos.y >= maxY - 0.12 && vel.y <= 0.25) {
    pos.y = maxY + 0.015;
    vel.y = vel.y < -0.16 ? -vel.y * restitution : 0;
    vel.x *= surfaceFriction;
    vel.z *= surfaceFriction;
    return true;
  }

  // Push out along shallowest X/Z penetration axis
  const penLeft = pos.x - minX;
  const penRight = maxX - pos.x;
  const penFront = maxZ - pos.z;
  const penBack = pos.z - minZ;
  const minPen = Math.min(penLeft, penRight, penFront, penBack);

  if (minPen === penLeft) {
    pos.x = minX - 0.015;
    if (vel.x > 0) vel.x = -vel.x * restitution;
  } else if (minPen === penRight) {
    pos.x = maxX + 0.015;
    if (vel.x < 0) vel.x = -vel.x * restitution;
  } else if (minPen === penBack) {
    pos.z = minZ - 0.015;
    if (vel.z > 0) vel.z = -vel.z * restitution;
  } else {
    pos.z = maxZ + 0.015;
    if (vel.z < 0) vel.z = -vel.z * restitution;
  }
  return true;
}

/**
 * Resolves soft floor bounce & slide friction, returning true if the particle is touching the floor.
 */
export function collideFloor(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  floorY = 0.03,
  restitution = 0.24,
  slideFriction = 0.84
): boolean {
  if (pos.y > floorY) return false;
  pos.y = floorY;
  if (vel.y < -0.22) {
    vel.y = -vel.y * restitution;
  } else {
    vel.y = 0;
  }
  vel.x *= slideFriction;
  vel.z *= slideFriction;
  return true;
}
