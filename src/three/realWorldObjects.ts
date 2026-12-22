import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createCompassDialTexture,
  createEarthMapTexture,
  createEspressoCremaTexture,
  createMarbleTexture,
  createMetalRoughnessTexture,
  createWatchDialTexture,
  createWoodBumpTexture,
  createWoodTexture,
} from './studioEngine';

export {
  REAL_WORLD_OBJECTS,
  WORLD_ARTIFACTS,
  type Block3DCell,
  type RealWorldObjectId,
  type RealWorldObjectMeta,
  type WorldArtifactSpec,
} from './realWorldCatalog';
import {
  WORLD_ARTIFACTS,
  type Block3DCell,
  type RealWorldObjectId,
} from './realWorldCatalog';

function createBeveledBlockGeometry(size = 0.88, bevel = 0.06): THREE.ExtrudeGeometry {
  const half = size / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-half, -half);
  shape.lineTo(half, -half);
  shape.lineTo(half, half);
  shape.lineTo(-half, half);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function enableShadows(group: THREE.Object3D, castShadow: boolean): void {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = castShadow;
      mesh.receiveShadow = castShadow;
    }
  });
}

/**
 * Builds an authentic multi-part real-world 3D object (4–9 distinct parts, varied PBR
 * roughness & metalness, bottom-center grounded at y = 0).
 */
export function buildRealWorldObject(
  id: RealWorldObjectId,
  isSoftwareGl: boolean,
  maxAnisotropy = 4
): THREE.Group {
  const group = new THREE.Group();
  const brassTex = createBrushedMetalTexture('#d4a64a', '#fff0b8', maxAnisotropy);
  const steelTex = createBrushedMetalTexture('#bcc5d3', '#ffffff', maxAnisotropy);
  const metalRough = createMetalRoughnessTexture(maxAnisotropy);
  const oakTex = createWoodTexture('#c7965a', '#7c4d21', maxAnisotropy);
  const walnutTex = createWoodTexture('#5c3923', '#2e1a0e', maxAnisotropy);
  const woodBump = createWoodBumpTexture(maxAnisotropy);

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe7bd5e,
    map: brassTex,
    roughnessMap: metalRough,
    metalness: 0.94,
    roughness: 0.24,
    anisotropy: isSoftwareGl ? 0 : 0.72,
    clearcoat: 0.38,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.35,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xd5dfec,
    map: steelTex,
    roughnessMap: metalRough,
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: isSoftwareGl ? 0 : 0.65,
    clearcoat: 0.25,
    envMapIntensity: 1.3,
  });
  const oakMat = new THREE.MeshPhysicalMaterial({
    map: oakTex,
    bumpMap: woodBump,
    bumpScale: 0.022,
    roughness: 0.56,
    metalness: 0.03,
    clearcoat: 0.24,
    clearcoatRoughness: 0.42,
  });
  const walnutMat = new THREE.MeshPhysicalMaterial({
    map: walnutTex,
    bumpMap: woodBump,
    bumpScale: 0.024,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.34,
    clearcoatRoughness: 0.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2faff,
    metalness: 0.02,
    roughness: 0.05,
    ior: 1.54,
    reflectivity: 0.95,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });

  if (id === 'coffee_mug') {
    const cremaTex = createEspressoCremaTexture(maxAnisotropy);
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0xd95d39,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.25,
    });
    const creamCeramic = new THREE.MeshPhysicalMaterial({
      color: 0xf7f1e8,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });
    const espressoMat = new THREE.MeshPhysicalMaterial({
      map: cremaTex,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });

    // 1. Ceramic Saucer (48 smooth lathe segments)
    const saucerPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.54, 0),
      new THREE.Vector2(0.76, 0.08),
      new THREE.Vector2(0.72, 0.12),
      new THREE.Vector2(0.42, 0.04),
      new THREE.Vector2(0.01, 0.04),
    ];
    const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), creamCeramic);
    group.add(saucer);

    // 2. Lathed Glazed Stoneware Mug Body
    const mugPts = [
      new THREE.Vector2(0.01, 0.04),
      new THREE.Vector2(0.36, 0.04),
      new THREE.Vector2(0.42, 0.12),
      new THREE.Vector2(0.45, 0.84),
      new THREE.Vector2(0.43, 0.88),
      new THREE.Vector2(0.39, 0.88),
      new THREE.Vector2(0.38, 0.72),
      new THREE.Vector2(0.01, 0.72),
    ];
    const mug = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 48), ceramicMat);
    group.add(mug);

    // 3. Curved Tube Handle
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.72, 0),
      new THREE.Vector3(0.68, 0.68, 0),
      new THREE.Vector3(0.71, 0.45, 0),
      new THREE.Vector3(0.62, 0.24, 0),
      new THREE.Vector3(0.4, 0.22, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.055, 16, false), ceramicMat);
    group.add(handle);

    // 4. Espresso liquid with artisan crema latte rosette + glazed rim
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.04, 40), espressoMat);
    liquid.position.y = 0.76;
    group.add(liquid);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.022, 16, 48), creamCeramic);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.87;
    group.add(rim);
  } else if (id === 'brass_compass') {
    const compassDialTex = createCompassDialTexture(maxAnisotropy);
    // 1. Weighted Brass Base Housing
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.2, 48), brassMat);
    housing.position.y = 0.1;
    group.add(housing);

    // 2. Knurled Bezel Rim
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 18, 48), brassMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.21;
    group.add(bezel);

    // 3. Engraved Deep Navy Compass Rose Dial (high-res CanvasTexture)
    const dialMat = new THREE.MeshPhysicalMaterial({
      map: compassDialTex,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.6,
    });
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.03, 44), dialMat);
    dial.position.y = 0.2;
    group.add(dial);

    // 4. Cardinal Gold Ticks (4 raised compass pips)
    for (let i = 0; i < 4; i++) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.095), brassMat);
      const a = (i * Math.PI) / 2;
      tick.position.set(Math.sin(a) * 0.42, 0.225, Math.cos(a) * 0.42);
      tick.rotation.y = a;
      group.add(tick);
    }

    // 5. Dual-tone Magnetic Needle (Lacquered Crimson North + Brushed Steel South)
    const northNeedle = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.34, 4),
      new THREE.MeshPhysicalMaterial({ color: 0xe63946, roughness: 0.22, metalness: 0.38, clearcoat: 0.7 })
    );
    northNeedle.rotation.x = Math.PI / 2;
    northNeedle.rotation.z = -0.38;
    northNeedle.position.set(0.06, 0.255, 0.15);
    group.add(northNeedle);

    const southNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 4), steelMat);
    southNeedle.rotation.x = -Math.PI / 2;
    southNeedle.rotation.z = 0.38;
    southNeedle.position.set(-0.06, 0.255, -0.15);
    group.add(southNeedle);

    // 6. Center Pivot Pin + Sapphire Crystal Dome + Top Bail Loop
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 20), brassMat);
    pin.position.y = 0.26;
    group.add(pin);

    const crystal = new THREE.Mesh(
      new THREE.SphereGeometry(0.51, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.36),
      glassMat
    );
    crystal.position.y = 0.06;
    crystal.renderOrder = 2;
    group.add(crystal);

    const bail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 14, 28), brassMat);
    bail.position.set(0, 0.16, -0.66);
    bail.rotation.x = Math.PI / 2;
    group.add(bail);
    group.rotation.x = 0.34;
    group.position.y = 0.18;
  } else if (id === 'vintage_key') {
    const keyPivot = new THREE.Group();
    // 1. Ornate Bow Ring
    const bowOuter = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 12, 28), brassMat);
    bowOuter.position.set(-0.5, 0.32, 0);
    keyPivot.add(bowOuter);

    const bowInner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 10, 20), brassMat);
    bowInner.position.set(-0.5, 0.32, 0);
    keyPivot.add(bowInner);

    // 2. Decorative Collar Rings
    const collar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 20), brassMat);
    collar1.rotation.z = Math.PI / 2;
    collar1.position.set(-0.18, 0.32, 0);
    keyPivot.add(collar1);

    // 3. Tapered Barrel Shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 20), brassMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.32, 0.32, 0);
    keyPivot.add(shaft);

    // 4. Precision Key Bit & Notched Teeth
    const bitBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.065), brassMat);
    bitBase.position.set(0.62, 0.21, 0);
    keyPivot.add(bitBase);

    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.065), brassMat);
    tooth1.position.set(0.51, 0.11, 0);
    keyPivot.add(tooth1);

    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.065), brassMat);
    tooth2.position.set(0.72, 0.09, 0);
    keyPivot.add(tooth2);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), brassMat);
    tip.position.set(0.86, 0.32, 0);
    keyPivot.add(tip);

    // Tilt slightly upward on a walnut display stand
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.42), walnutMat);
    stand.position.set(0.12, 0.04, 0);
    group.add(stand);
    keyPivot.position.set(-0.1, 0.04, 0);
    group.add(keyPivot);
  } else if (id === 'desk_lamp') {
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x262c3a, roughness: 0.72, metalness: 0.18 });
    const shadeMat = new THREE.MeshPhysicalMaterial({
      color: 0x168068,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.65,
      side: THREE.DoubleSide,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff5cc,
      emissive: 0xffc857,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    // 1. Weighted Slate Base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.12, 32), slateMat);
    base.position.y = 0.06;
    group.add(base);

    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.08, 24), brassMat);
    baseRing.position.y = 0.15;
    group.add(baseRing);

    // 2. Curved Brass Neck
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0),
      new THREE.Vector3(-0.12, 0.62, 0),
      new THREE.Vector3(-0.08, 1.02, 0),
      new THREE.Vector3(0.18, 1.06, 0),
    ]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 22, 0.04, 12, false), brassMat);
    group.add(neck);

    // 3. Flared Emerald Enamel Shade
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.34, 32, 1, true), shadeMat);
    shade.position.set(0.24, 0.88, 0);
    shade.rotation.z = 0.22;
    group.add(shade);

    const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.1, 20), brassMat);
    shadeCap.position.set(0.2, 1.04, 0);
    shadeCap.rotation.z = 0.22;
    group.add(shadeCap);

    // 4. Warm Glowing Bulb + Pull-Chain Bead
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 18), bulbMat);
    bulb.position.set(0.26, 0.8, 0);
    group.add(bulb);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8), brassMat);
    chain.position.set(0.12, 0.68, 0);
    group.add(chain);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), brassMat);
    bead.position.set(0.12, 0.54, 0);
    group.add(bead);
  } else if (id === 'pocket_watch') {
    const watchDialTex = createWatchDialTexture(maxAnisotropy);
    const ivoryMat = new THREE.MeshPhysicalMaterial({
      map: watchDialTex,
      roughness: 0.32,
      metalness: 0.04,
      clearcoat: 0.55,
    });
    const handMat = new THREE.MeshPhysicalMaterial({
      color: 0x162447,
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.4,
    });

    const watchBody = new THREE.Group();
    // 1. Machined Steel Case (48 segments)
    const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 48), steelMat);
    caseMesh.rotation.x = Math.PI / 2;
    watchBody.add(caseMesh);

    // 2. Polished Bezel Ring
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 18, 48), steelMat);
    bezel.position.z = 0.085;
    watchBody.add(bezel);

    // 3. Swiss Guilloché Ivory Roman Dial (high-res CanvasTexture)
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.445, 48), ivoryMat);
    dial.position.z = 0.096;
    watchBody.add(dial);

    // 4. Blued-Steel Hour & Minute Hands + Brass Center Cap + Domed Crystal
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.015), handMat);
    hourHand.position.set(-0.07, 0.07, 0.112);
    hourHand.rotation.z = 0.78;
    watchBody.add(hourHand);

    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.31, 0.015), handMat);
    minHand.position.set(0.09, 0.11, 0.122);
    minHand.rotation.z = -0.64;
    watchBody.add(minHand);

    const centerCap = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 16), brassMat);
    centerCap.position.z = 0.128;
    watchBody.add(centerCap);

    const watchCrystal = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.28),
      glassMat
    );
    watchCrystal.rotation.x = Math.PI / 2;
    watchCrystal.position.z = -0.18;
    watchCrystal.renderOrder = 2;
    watchBody.add(watchCrystal);

    // 5. Winding Crown & Top Bow
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 20), brassMat);
    stem.position.set(0, 0.56, 0);
    watchBody.add(stem);

    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 14, 32), steelMat);
    bow.position.set(0, 0.68, 0);
    watchBody.add(bow);

    watchBody.position.y = 0.54;
    watchBody.rotation.x = -0.18;
    group.add(watchBody);

    // Grounded walnut display stand
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 36), walnutMat);
    stand.position.y = 0.04;
    group.add(stand);
  } else if (id === 'chess_crown') {
    const feltMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.92, metalness: 0 });
    // 1. Felt Base Cushion
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.4, 0.04, 28), feltMat);
    felt.position.y = 0.02;
    group.add(felt);

    // 2. Turned Walnut Body (LatheGeometry)
    const lathePts = [
      new THREE.Vector2(0.01, 0.04),
      new THREE.Vector2(0.4, 0.04),
      new THREE.Vector2(0.38, 0.14),
      new THREE.Vector2(0.28, 0.24),
      new THREE.Vector2(0.22, 0.52),
      new THREE.Vector2(0.17, 0.72),
      new THREE.Vector2(0.29, 0.78),
      new THREE.Vector2(0.22, 0.85),
      new THREE.Vector2(0.3, 1.04),
      new THREE.Vector2(0.18, 1.12),
      new THREE.Vector2(0.01, 1.12),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 32), walnutMat);
    group.add(body);

    // 3. Brushed Brass Collar Band
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 12, 28), brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.78;
    group.add(collar);

    // 4. Sculpted Brass Cross Finial
    const crossVert = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.065), brassMat);
    crossVert.position.y = 1.24;
    group.add(crossVert);

    const crossHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.065), brassMat);
    crossHoriz.position.y = 1.27;
    group.add(crossHoriz);
  } else if (id === 'hourglass') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe9b949, roughness: 0.85, metalness: 0.05 });

    // 1. Top & Bottom Oak Caps
    const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.1, 32), oakMat);
    bottomCap.position.y = 0.05;
    group.add(bottomCap);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.1, 32), oakMat);
    topCap.position.y = 1.15;
    group.add(topCap);

    // 2. Three Vertical Brass Pillars
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.04, 14), brassMat);
      rod.position.set(Math.cos(a) * 0.36, 0.6, Math.sin(a) * 0.36);
      group.add(rod);
    }

    // 3. Twin Glass Bulbs (LatheGeometry)
    const bulbPts = [
      new THREE.Vector2(0.01, 0.1),
      new THREE.Vector2(0.27, 0.1),
      new THREE.Vector2(0.28, 0.32),
      new THREE.Vector2(0.04, 0.6),
      new THREE.Vector2(0.28, 0.88),
      new THREE.Vector2(0.27, 1.1),
      new THREE.Vector2(0.01, 1.1),
    ];
    const glassBulb = new THREE.Mesh(new THREE.LatheGeometry(bulbPts, 28), glassMat);
    glassBulb.renderOrder = 2;
    group.add(glassBulb);

    // 4. Golden Sand Cones & Falling Stream
    const bottomSand = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 24), sandMat);
    bottomSand.position.y = 0.24;
    group.add(bottomSand);

    const topSand = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.22, 24), sandMat);
    topSand.rotation.x = Math.PI;
    topSand.position.y = 0.76;
    group.add(topSand);

    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8), sandMat);
    stream.position.y = 0.5;
    group.add(stream);
  } else if (id === 'crystal_globe') {
    const earthTex = createEarthMapTexture(maxAnisotropy);
    const globeMat = new THREE.MeshPhysicalMaterial({
      map: earthTex,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.25,
    });

    // 1. Stepped Bronze Base & Stem
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.14, 44), brassMat);
    foot.position.y = 0.07;
    group.add(foot);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.22, 28), brassMat);
    stem.position.y = 0.22;
    group.add(stem);

    // 2. Curved Meridian Arc
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.036, 16, 44, Math.PI * 1.18), brassMat);
    arc.position.y = 0.78;
    arc.rotation.z = -Math.PI * 0.59;
    group.add(arc);

    // 3. Tilted Cartographic Earth Sphere + Equatorial Brass Band
    const globeTilt = new THREE.Group();
    globeTilt.position.y = 0.78;
    globeTilt.rotation.z = 0.38;

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.415, 48, 36), globeMat);
    globeTilt.add(sphere);

    const equator = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 12, 44), brassMat);
    equator.rotation.x = Math.PI / 2;
    globeTilt.add(equator);

    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.02, 16), brassMat);
    globeTilt.add(axis);

    group.add(globeTilt);
  }

  enableShadows(group, !isSoftwareGl);
  return group;
}

/**
 * Builds a grounded hardwood & brass 3D block architecture structure on a studio plinth.
 */
export function buildBlockStructureGroup(
  blocks: Block3DCell[],
  isSoftwareGl: boolean,
  maxAnisotropy = 4
): THREE.Group {
  const root = new THREE.Group();
  const oakTex = createWoodTexture('#d6a468', '#8d5b28', maxAnisotropy);
  const walnutTex = createWoodTexture('#6b442a', '#351e10', maxAnisotropy);
  const woodBump = createWoodBumpTexture(maxAnisotropy);
  const brassTex = createBrushedMetalTexture('#e2b652', '#fff3c4', maxAnisotropy);

  const mats: Record<Block3DCell['material'], THREE.Material> = {
    oak: new THREE.MeshStandardMaterial({
      map: oakTex,
      bumpMap: woodBump,
      bumpScale: 0.016,
      roughness: 0.58,
      metalness: 0.04,
    }),
    walnut: new THREE.MeshStandardMaterial({
      map: walnutTex,
      bumpMap: woodBump,
      bumpScale: 0.018,
      roughness: 0.52,
      metalness: 0.06,
    }),
    terracotta: new THREE.MeshPhysicalMaterial({
      color: 0xd9633e,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.42,
    }),
    slate: new THREE.MeshStandardMaterial({ color: 0x3b4861, roughness: 0.48, metalness: 0.22 }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xe6be5c,
      map: brassTex,
      roughness: 0.2,
      metalness: 0.92,
      clearcoat: 0.28,
    }),
  };

  // Studio Hardwood Turntable Base Plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.52, 0.22, 40),
    new THREE.MeshStandardMaterial({ color: 0x2a2344, roughness: 0.68, metalness: 0.16 })
  );
  plinth.position.y = -0.11;
  root.add(plinth);

  const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.032, 12, 48), mats.brass);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = 0.005;
  root.add(plinthTrim);

  // Subtle recessed grid inlay on turntable top
  const gridMat = new THREE.MeshStandardMaterial({
    color: 0x3a325c,
    roughness: 0.78,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.02, 2.86), gridMat);
  inlay.position.y = 0.01;
  root.add(inlay);

  // Center coordinates of blocks
  const xs = blocks.map((b) => b.x);
  const zs = blocks.map((b) => b.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;

  const blockGeo = createBeveledBlockGeometry(0.86, 0.055);
  const pinGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.05, 16);

  for (const b of blocks) {
    const unit = new THREE.Group();
    const cube = new THREE.Mesh(blockGeo, mats[b.material]);
    unit.add(cube);

    // Subtle brass architectural dowel detail on top of each block for tactile depth
    const hasAbove = blocks.some((o) => o.x === b.x && o.z === b.z && o.y === b.y + 1);
    if (!hasAbove) {
      const cap = new THREE.Mesh(pinGeo, b.material === 'brass' ? mats.slate : mats.brass);
      cap.position.y = 0.44;
      unit.add(cap);
    }

    unit.position.set((b.x - cx) * 0.9, b.y * 0.9 + 0.45, (b.z - cz) * 0.9);
    root.add(unit);
  }

  enableShadows(root, !isSoftwareGl);
  return root;
}

/**
 * Builds a museum-grade collectible 3D World Artifact (1 of 12 unique designs) on a plinth.
 */
export function buildWorldArtifactGroup(
  worldNumber: number,
  isSoftwareGl: boolean,
  maxAnisotropy = 4
): THREE.Group {
  const group = new THREE.Group();
  const brassTex = createBrushedMetalTexture('#e0b34c', '#fff0b3', maxAnisotropy);
  const steelTex = createBrushedMetalTexture('#cbd5e1', '#ffffff', maxAnisotropy);
  const metalRough = createMetalRoughnessTexture(maxAnisotropy);
  const marbleTex = createMarbleTexture('#f4f1ea', '#94a3b8', maxAnisotropy);
  const sandstoneTex = createMarbleTexture('#e2b97c', '#9c6c34', maxAnisotropy);
  const darkMarbleTex = createMarbleTexture('#2a2344', '#50447a', maxAnisotropy);
  const stoneBump = createWoodBumpTexture(maxAnisotropy);
  const spec = WORLD_ARTIFACTS[(worldNumber - 1) % WORLD_ARTIFACTS.length] ?? WORLD_ARTIFACTS[0];
  const accentColor = new THREE.Color(spec.accentHex);

  const plinthMat = new THREE.MeshPhysicalMaterial({
    map: darkMarbleTex,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  const carraraMat = new THREE.MeshPhysicalMaterial({
    map: marbleTex,
    bumpMap: stoneBump,
    bumpScale: 0.008,
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    bumpMap: stoneBump,
    bumpScale: 0.02,
    roughness: 0.74,
    metalness: 0.03,
  });
  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x161b26,
    roughness: 0.12,
    metalness: 0.82,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xeac462,
    map: brassTex,
    roughnessMap: metalRough,
    metalness: 0.95,
    roughness: 0.2,
    anisotropy: isSoftwareGl ? 0 : 0.75,
    clearcoat: 0.45,
    envMapIntensity: 1.4,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe4f0,
    map: steelTex,
    roughnessMap: metalRough,
    metalness: 0.92,
    roughness: 0.2,
    anisotropy: isSoftwareGl ? 0 : 0.65,
    clearcoat: 0.3,
    envMapIntensity: 1.35,
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.28,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    iridescence: isSoftwareGl ? 0 : 0.32,
    transmission: isSoftwareGl ? 0 : 0.56,
    thickness: 1.3,
    ior: 1.68,
    transparent: true,
    opacity: isSoftwareGl ? 0.82 : 1,
  });
  const glowCoreMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.35,
    roughness: 0.16,
    metalness: 0.12,
  });

  // Museum Pedestal Base (grounded y = 0)
  const baseLower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.18, 36), plinthMat);
  baseLower.position.y = 0.09;
  group.add(baseLower);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.032, 12, 42), goldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.18;
  group.add(baseRing);

  const baseUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 0.14, 32), plinthMat);
  baseUpper.position.y = 0.25;
  group.add(baseUpper);

  const hero = new THREE.Group();
  hero.position.y = 0.34;
  const variant = ((worldNumber - 1) % 12) + 1;

  if (variant === 1) {
    // W1 Bright Schoolhouse: Scholar Brass Globe
    const globe = buildRealWorldObject('crystal_globe', isSoftwareGl, maxAnisotropy);
    globe.scale.setScalar(1.06);
    hero.add(globe);
  } else if (variant === 2) {
    // W2 Emerald Jungle: Explorer Relic Compass elevated on brass cradle
    const compass = buildRealWorldObject('brass_compass', isSoftwareGl, maxAnisotropy);
    compass.scale.setScalar(1.1);
    compass.position.y = 0.16;
    hero.add(compass);

    const gemHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.024, 12, 36), glowCoreMat);
    gemHalo.rotation.x = Math.PI / 2;
    gemHalo.position.y = 0.06;
    hero.add(gemHalo);
  } else if (variant === 3) {
    // W3 Care Hospital: Vitality Crystal Vial with glowing pulse core & brass neck
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.14, 24), goldMat);
    collar.position.y = 0.08;
    hero.add(collar);

    const vesselPts = [
      new THREE.Vector2(0.01, 0.12),
      new THREE.Vector2(0.46, 0.24),
      new THREE.Vector2(0.56, 0.56),
      new THREE.Vector2(0.42, 0.92),
      new THREE.Vector2(0.2, 1.12),
      new THREE.Vector2(0.24, 1.24),
      new THREE.Vector2(0.01, 1.24),
    ];
    const vessel = new THREE.Mesh(new THREE.LatheGeometry(vesselPts, 28), crystalMat);
    hero.add(vessel);

    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.11), glowCoreMat);
    crossV.position.y = 0.58;
    hero.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.11), glowCoreMat);
    crossH.position.y = 0.58;
    hero.add(crossH);

    const stopper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.18, 20), goldMat);
    stopper.position.y = 1.32;
    hero.add(stopper);
  } else if (variant === 4) {
    // W4 Ancient Era Citadel: Sunstone Stepped Pyramid
    for (let i = 0; i < 4; i++) {
      const w = 1.22 - i * 0.24;
      const tier = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.22, w),
        i % 2 === 0 ? sandstoneMat : goldMat
      );
      tier.position.y = 0.11 + i * 0.22;
      hero.add(tier);
    }
    const capstone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 4), crystalMat);
    capstone.rotation.y = Math.PI / 4;
    capstone.position.y = 1.12;
    hero.add(capstone);
  } else if (variant === 5) {
    // W5 Anatomy & Life Lab: Synapse DNA Helix
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 1.32, 18), goldMat);
    pillar.position.y = 0.66;
    hero.add(pillar);

    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const angle = t * Math.PI * 2.5;
      const y = 0.18 + t * 1.12;
      const orbA = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), glowCoreMat);
      orbA.position.set(Math.cos(angle) * 0.38, y, Math.sin(angle) * 0.38);
      hero.add(orbA);

      const orbB = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), steelMat);
      orbB.position.set(-Math.cos(angle) * 0.38, y, -Math.sin(angle) * 0.38);
      hero.add(orbB);

      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 8), goldMat);
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      hero.add(rung);
    }
  } else if (variant === 6) {
    // W6 Pulse Science Lab: Optical Refraction Prism on brass tripod
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.56, 12), goldMat);
      leg.position.set(Math.cos(a) * 0.28, 0.24, Math.sin(a) * 0.28);
      leg.rotation.z = Math.cos(a) * 0.35;
      leg.rotation.x = -Math.sin(a) * 0.35;
      hero.add(leg);
    }
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.08, 24), steelMat);
    stage.position.y = 0.48;
    hero.add(stage);

    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.88, 3), crystalMat);
    prism.position.y = 0.96;
    prism.rotation.y = Math.PI / 6;
    hero.add(prism);

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.38, 12), glowCoreMat);
    beam.rotation.z = Math.PI / 2.25;
    beam.position.set(0.08, 0.94, 0);
    hero.add(beam);
  } else if (variant === 7) {
    // W7 Computer Lab: Quantum Silicon Cube
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowCoreMat);
    core.position.y = 0.78;
    hero.add(core);
    const subGeo = createBeveledBlockGeometry(0.36, 0.04);
    for (const sx of [-0.26, 0.26]) {
      for (const sy of [-0.26, 0.26]) {
        for (const sz of [-0.26, 0.26]) {
          const piece = new THREE.Mesh(subGeo, sx + sy + sz > 0 ? steelMat : goldMat);
          piece.position.set(sx, 0.78 + sy, sz);
          hero.add(piece);
        }
      }
    }
    hero.rotation.y = 0.45;
  } else if (variant === 8) {
    // W8 Cyber Security Lab: Obsidian Cipher Shield with emerald encryption rings
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(0, 0.62);
    shieldShape.lineTo(0.48, 0.42);
    shieldShape.lineTo(0.42, -0.14);
    shieldShape.quadraticCurveTo(0.24, -0.46, 0, -0.62);
    shieldShape.quadraticCurveTo(-0.24, -0.46, -0.42, -0.14);
    shieldShape.lineTo(-0.48, 0.42);
    shieldShape.closePath();

    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    shieldGeo.center();
    const shield = new THREE.Mesh(shieldGeo, obsidianMat);
    shield.position.y = 0.84;
    hero.add(shield);

    const coreKey = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowCoreMat);
    coreKey.position.set(0, 0.86, 0.13);
    hero.add(coreKey);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.026, 12, 40), goldMat);
    ring1.position.y = 0.84;
    ring1.rotation.set(0.95, 0.4, 0);
    hero.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.022, 12, 36), glowCoreMat);
    ring2.position.y = 0.84;
    ring2.rotation.set(-0.75, 0.8, 0.5);
    hero.add(ring2);
  } else if (variant === 9) {
    // W9 Deep Ocean Trench: Abyssal Brass Diving Lantern
    const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.14, 24), goldMat);
    bottomCap.position.y = 0.08;
    hero.add(bottomCap);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.18, 24), goldMat);
    topCap.position.y = 1.06;
    hero.add(topCap);

    const glassCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.86, 28), crystalMat);
    glassCyl.position.y = 0.56;
    hero.add(glassCyl);

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 22), glowCoreMat);
    pearl.position.y = 0.56;
    hero.add(pearl);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.94, 10), goldMat);
      bar.position.set(Math.cos(a) * 0.44, 0.56, Math.sin(a) * 0.44);
      hero.add(bar);
    }

    const bail = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 10, 24), goldMat);
    bail.position.y = 1.28;
    hero.add(bail);
  } else if (variant === 10) {
    // W10 City Architecture: Marble Triumphal Arch with gold keystone
    const baseStep = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.54), carraraMat);
    baseStep.position.y = 0.07;
    hero.add(baseStep);

    for (const sx of [-0.4, 0.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.36), carraraMat);
      col.position.set(sx, 0.58, 0);
      hero.add(col);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.4), goldMat);
      trim.position.set(sx, 1.04, 0);
      hero.add(trim);
    }

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.14, 14, 28, Math.PI),
      carraraMat
    );
    arch.position.y = 0.82;
    hero.add(arch);

    const entablature = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 0.44), carraraMat);
    entablature.position.y = 1.26;
    hero.add(entablature);

    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.46), goldMat);
    keystone.position.y = 1.2;
    hero.add(keystone);
  } else if (variant === 11) {
    // W11 Solar System Station: Helios Brass Astrolabe
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.36, 20), goldMat);
    stem.position.y = 0.18;
    hero.add(stem);

    for (let i = 0; i < 3; i++) {
      const r = 0.7 - i * 0.14;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.032, 14, 42),
        i % 2 === 0 ? goldMat : steelMat
      );
      ring.position.y = 0.92;
      ring.rotation.set(i * 0.62 + 0.3, i * 0.85, 0.25);
      hero.add(ring);
    }

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), glowCoreMat);
    core.position.y = 0.92;
    hero.add(core);
  } else {
    // W12 Cosmos & Universe: Starlight Polymath Crown
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.34, 32, 1, true), goldMat);
    band.material.side = THREE.DoubleSide;
    band.position.y = 0.42;
    hero.add(band);

    const rimBottom = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 12, 36), goldMat);
    rimBottom.rotation.x = Math.PI / 2;
    rimBottom.position.y = 0.25;
    hero.add(rimBottom);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 6), goldMat);
      spire.position.set(Math.cos(a) * 0.52, 0.78, Math.sin(a) * 0.52);
      hero.add(spire);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowCoreMat);
      gem.position.set(Math.cos(a) * 0.52, 1.1, Math.sin(a) * 0.52);
      hero.add(gem);
    }

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
    star.position.y = 0.86;
    hero.add(star);
  }

  group.add(hero);
  enableShadows(group, !isSoftwareGl);
  return group;
}
