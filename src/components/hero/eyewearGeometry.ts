import * as THREE from "three";

export type Pointer2D = { current: { x: number; y: number } };

export const frameSpec = {
  width: 1.42,
  height: 0.46,
  radius: 0.12,
  lensWidth: 0.6,
  lensHeight: 0.36,
  lensTopRadius: 0.15,
  lensBottomRadius: 0.115,
  lensOffsetX: 0.35,
  depth: 0.055,
  bevel: 0.028,
  hingeX: 0.705,
  hingeY: 0.13,
};

function roundedRect(
  width: number,
  height: number,
  radiusTop: number,
  radiusBottom: number,
  offsetX = 0,
): THREE.Shape {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(offsetX - halfWidth + radiusBottom, -halfHeight);
  shape.lineTo(offsetX + halfWidth - radiusBottom, -halfHeight);
  shape.quadraticCurveTo(offsetX + halfWidth, -halfHeight, offsetX + halfWidth, -halfHeight + radiusBottom);
  shape.lineTo(offsetX + halfWidth, halfHeight - radiusTop);
  shape.quadraticCurveTo(offsetX + halfWidth, halfHeight, offsetX + halfWidth - radiusTop, halfHeight);
  shape.lineTo(offsetX - halfWidth + radiusTop, halfHeight);
  shape.quadraticCurveTo(offsetX - halfWidth, halfHeight, offsetX - halfWidth, halfHeight - radiusTop);
  shape.lineTo(offsetX - halfWidth, -halfHeight + radiusBottom);
  shape.quadraticCurveTo(offsetX - halfWidth, -halfHeight, offsetX - halfWidth + radiusBottom, -halfHeight);
  return shape;
}

export function createFrontGeometry(): THREE.ExtrudeGeometry {
  const outer = roundedRect(frameSpec.width, frameSpec.height, frameSpec.radius, frameSpec.radius);
  for (const side of [-1, 1]) {
    const lens = roundedRect(
      frameSpec.lensWidth,
      frameSpec.lensHeight,
      frameSpec.lensTopRadius,
      frameSpec.lensBottomRadius,
      side * frameSpec.lensOffsetX,
    );
    outer.holes.push(new THREE.Path(lens.getPoints(40)));
  }
  const geometry = new THREE.ExtrudeGeometry(outer, {
    depth: frameSpec.depth,
    bevelEnabled: true,
    bevelThickness: frameSpec.bevel,
    bevelSize: frameSpec.bevel,
    bevelSegments: 3,
    curveSegments: 32,
  });
  geometry.translate(0, 0, -frameSpec.depth / 2);
  return geometry;
}

export function createLensGeometry(): THREE.ExtrudeGeometry {
  const lens = roundedRect(
    frameSpec.lensWidth * 0.955,
    frameSpec.lensHeight * 0.94,
    frameSpec.lensTopRadius * 0.94,
    frameSpec.lensBottomRadius * 0.94,
  );
  const geometry = new THREE.ExtrudeGeometry(lens, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 32,
  });
  geometry.translate(0, 0, -0.009);
  return geometry;
}

export function createTempleGeometry(): THREE.ExtrudeGeometry {
  const profile = new THREE.Shape();
  profile.moveTo(0, 0.033);
  profile.lineTo(0.8, 0.012);
  profile.quadraticCurveTo(1.0, -0.012, 1.04, -0.22);
  profile.quadraticCurveTo(1.05, -0.272, 1.0, -0.276);
  profile.quadraticCurveTo(0.93, -0.278, 0.9, -0.23);
  profile.quadraticCurveTo(0.87, -0.12, 0.82, -0.012);
  profile.lineTo(0, -0.033);
  profile.closePath();
  return new THREE.ExtrudeGeometry(profile, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 22,
  });
}

export function createShadowTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(0,0,0,0.55)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.22)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
