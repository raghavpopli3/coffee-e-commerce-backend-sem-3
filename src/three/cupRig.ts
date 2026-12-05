import * as THREE from 'three';
import type { CoffeeBook } from '../data/coffeeBooks';
import {
  makeCeramicGlazeTexture,
  makeCoffeeSurfaceTexture,
} from './cupTextures';

export interface SharedCupAssets {
  box: THREE.BoxGeometry;
  plane: THREE.PlaneGeometry;
  walnut: THREE.MeshStandardMaterial;
  walnutDark: THREE.MeshStandardMaterial;
  contactShadowTexture: THREE.CanvasTexture;
  steamTexture: THREE.CanvasTexture;
}

export interface SteamPlume {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
  speed: number;
  baseScale: number;
}

export interface CupRig {
  data: CoffeeBook;
  root: THREE.Group;
  motion: THREE.Group;
  saucerGroup: THREE.Group;
  vesselGroup: THREE.Group;
  liquidGroup: THREE.Group;
  cremaGroup: THREE.Group;
  steamGroup: THREE.Group;
  steamPlumes: SteamPlume[];
  hit: THREE.Mesh;
  contactShadow: THREE.Mesh;
  opacity: number;
  explodeAmount: number;
  lastOffset: number | null;
  fadeMaterials: { material: THREE.Material; baseOpacity: number }[];
  base: {
    width: number;
    height: number;
    depth: number;
    bottomOffset: number;
  };
}

function createLatheMesh(
  profile: [number, number][],
  material: THREE.Material,
  name: string,
  segments = 48,
  cast = true,
  receive = true
): THREE.Mesh {
  const points = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.LatheGeometry(points, segments);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function createHandleMesh(
  curvePoints: [number, number, number][],
  tubeRadius: number,
  material: THREE.Material,
  name: string
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    curvePoints.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const geometry = new THREE.TubeGeometry(curve, 32, tubeRadius, 14, false);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function registerFade(
  fadeMaterials: { material: THREE.Material; baseOpacity: number }[],
  material: THREE.Material,
  baseOpacity = 1
) {
  material.transparent = true;
  material.opacity = baseOpacity;
  fadeMaterials.push({ material, baseOpacity });
}

function addDemitasseSpoon(
  saucerGroup: THREE.Group,
  metalMaterial: THREE.Material,
  saucerRadius: number,
  namePrefix: string
) {
  const spoonGroup = new THREE.Group();
  spoonGroup.name = `${namePrefix}-spoon`;
  spoonGroup.position.set(0.08, 0.055, saucerRadius * 0.62);
  spoonGroup.rotation.y = -0.32;

  // Spoon handle
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.014, 0.44, 12),
    metalMaterial
  );
  handle.rotation.z = Math.PI * 0.5;
  handle.scale.set(1, 1, 0.42);
  handle.position.set(-0.08, 0.008, 0);
  handle.castShadow = true;
  spoonGroup.add(handle);

  // Spoon bowl
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 18, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
    metalMaterial
  );
  bowl.scale.set(1.38, 0.48, 0.85);
  bowl.position.set(0.18, 0.025, 0);
  bowl.castShadow = true;
  spoonGroup.add(bowl);

  saucerGroup.add(spoonGroup);
}

/**
 * Builds one of seven distinct composite 3D coffee cups & vessels, grounded at y = 0 inside `motion`.
 */
export function createCupRig(
  renderer: THREE.WebGLRenderer,
  shared: SharedCupAssets,
  book: CoffeeBook,
  index: number,
  hitTargets: THREE.Object3D[],
  isSoftwareGl: boolean
): CupRig {
  const root = new THREE.Group();
  root.name = `cup-${book.id}`;
  root.userData.index = index;

  const motion = new THREE.Group();
  motion.name = `${book.id}-motion`;
  root.add(motion);

  // Layered anatomy sub-groups (all bottom-grounded around local y = 0)
  const saucerGroup = new THREE.Group();
  saucerGroup.name = `${book.id}-saucer-layer`;
  const vesselGroup = new THREE.Group();
  vesselGroup.name = `${book.id}-vessel-layer`;
  const liquidGroup = new THREE.Group();
  liquidGroup.name = `${book.id}-liquid-layer`;
  const cremaGroup = new THREE.Group();
  cremaGroup.name = `${book.id}-crema-layer`;
  const steamGroup = new THREE.Group();
  steamGroup.name = `${book.id}-steam-layer`;

  motion.add(saucerGroup, vesselGroup, liquidGroup, cremaGroup, steamGroup);

  const fadeMaterials: { material: THREE.Material; baseOpacity: number }[] = [];

  const isFluted = book.cupStyle === 'fluted-taster' || book.cupStyle === 'turkish-fincan';
  const ceramicTex = makeCeramicGlazeTexture(renderer, book, isFluted);
  const surfaceTex = makeCoffeeSurfaceTexture(renderer, book);

  const isDarkFoil = book.id === 'french-press';
  const isGlassyOuter =
    book.cupStyle === 'glass-press' || book.cupStyle === 'rocks-ice';

  // Primary Ceramic Glaze
  const ceramicMaterial = new THREE.MeshPhysicalMaterial({
    map: ceramicTex.map,
    bumpMap: ceramicTex.bump,
    bumpScale: isFluted ? 0.015 : 0.0035,
    roughness:
      book.cupStyle === 'cappuccino-bowl' || book.cupStyle === 'turkish-fincan'
        ? 0.22
        : book.cupStyle === 'tulip-ceramic'
          ? 0.42
          : 0.34,
    metalness: 0.03,
    clearcoat:
      book.cupStyle === 'cappuccino-bowl' ? 0.85 : book.cupStyle === 'demitasse' ? 0.45 : 0.35,
    clearcoatRoughness: 0.16,
  });
  registerFade(fadeMaterials, ceramicMaterial, 1);

  // Warm Ivory Porcelain Interior Glaze
  const interiorGlazeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf7f1e6,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
  });
  registerFade(fadeMaterials, interiorGlazeMaterial, 1);

  // Metallic Accent (Copper, Gold, Silver, Brass, Obsidian Metal)
  const metalAccentMaterial = new THREE.MeshPhysicalMaterial({
    color: book.foil,
    roughness: isDarkFoil ? 0.28 : 0.18,
    metalness: isDarkFoil ? 0.55 : 0.92,
    clearcoat: 0.25,
    clearcoatRoughness: 0.15,
  });
  registerFade(fadeMaterials, metalAccentMaterial, 1);

  // Dark Saucer / Slate / Wood Coaster Material
  const saucerMaterial =
    book.cupStyle === 'tulip-ceramic'
      ? shared.walnut.clone()
      : book.cupStyle === 'rocks-ice'
        ? new THREE.MeshPhysicalMaterial({
            color: 0x101c45,
            roughness: 0.65,
            metalness: 0.08,
            clearcoat: 0.15,
          })
        : ceramicMaterial.clone();
  registerFade(fadeMaterials, saucerMaterial, 1);

  // Borosilicate / Crystal Glass Material (for French Press & Cold Brew)
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: book.cupStyle === 'rocks-ice' ? 0xeaf4ff : 0xf7f9f2,
    roughness: 0.07,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.52,
    reflectivity: 0.95,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassBaseOpacity = isSoftwareGl ? 0.34 : 0.32;
  registerFade(fadeMaterials, glassMaterial, glassBaseOpacity);

  // Coffee Liquid Body Material
  const liquidBodyMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(book.liquidColor),
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
  });
  registerFade(fadeMaterials, liquidBodyMaterial, 1);

  // Top Crema / Latte Art Meniscus Material
  const surfaceMaterial = new THREE.MeshPhysicalMaterial({
    map: surfaceTex,
    roughness:
      book.cupStyle === 'cappuccino-bowl' || book.cupStyle === 'tulip-ceramic'
        ? 0.42
        : book.cupStyle === 'demitasse' || book.cupStyle === 'turkish-fincan'
          ? 0.36
          : 0.12,
    metalness: 0.0,
    clearcoat:
      book.cupStyle === 'fluted-taster' || book.cupStyle === 'rocks-ice' ? 0.9 : 0.28,
    clearcoatRoughness: 0.18,
  });
  registerFade(fadeMaterials, surfaceMaterial, 1);

  // Dimensions tracked per cup for liquid/crema placement & steam
  let cupTopY = 0.85;
  let liquidTopY = 0.72;
  let liquidRadiusTop = 0.34;
  let liquidRadiusBot = 0.22;
  let liquidBaseY = 0.16;
  let saucerRadius = 0.56;
  let totalHeight = 0.95;

  if (book.cupStyle === 'demitasse') {
    // I. Espresso — Thick-walled stoneware demitasse + matching saucer + copper rim + espresso spoon
    saucerRadius = 0.54;
    cupTopY = 0.68;
    liquidBaseY = 0.18;
    liquidTopY = 0.58;
    liquidRadiusBot = 0.19;
    liquidRadiusTop = 0.285;
    totalHeight = 0.78;

    // Sculpted saucer
    const saucerProfile: [number, number][] = [
      [0.0, 0.0],
      [0.24, 0.0],
      [0.27, 0.025],
      [0.52, 0.068],
      [0.54, 0.082],
      [0.52, 0.094],
      [0.25, 0.048],
      [0.21, 0.038],
      [0.0, 0.036],
    ];
    saucerGroup.add(createLatheMesh(saucerProfile, saucerMaterial, `${book.id}-saucer`));
    addDemitasseSpoon(saucerGroup, metalAccentMaterial, saucerRadius, book.id);

    // Thick-walled outer cup
    const cupOuter: [number, number][] = [
      [0.0, 0.042],
      [0.19, 0.042],
      [0.21, 0.08],
      [0.245, 0.22],
      [0.315, 0.48],
      [0.345, 0.65],
      [0.33, 0.68],
      [0.3, 0.675],
    ];
    vesselGroup.add(createLatheMesh(cupOuter, ceramicMaterial, `${book.id}-cup-outer`));

    // Warm ivory inner cavity
    const cupInner: [number, number][] = [
      [0.3, 0.675],
      [0.27, 0.45],
      [0.21, 0.21],
      [0.16, 0.13],
      [0.0, 0.12],
    ];
    vesselGroup.add(createLatheMesh(cupInner, interiorGlazeMaterial, `${book.id}-cup-inner`, 40, false, true));

    // Burnished copper rim band
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.322, 0.012, 14, 48),
      metalAccentMaterial
    );
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = 0.676;
    vesselGroup.add(rimRing);

    // Iconic thick espresso ear handle
    vesselGroup.add(
      createHandleMesh(
        [
          [0.315, 0.56, 0],
          [0.46, 0.55, 0],
          [0.49, 0.4, 0],
          [0.41, 0.27, 0],
          [0.25, 0.25, 0],
        ],
        0.036,
        ceramicMaterial,
        `${book.id}-handle`
      )
    );
  } else if (book.cupStyle === 'fluted-taster') {
    // II. Pour-Over — Flared kiln-terracotta tasting cup with gold collar & ceramic coaster tray
    saucerRadius = 0.52;
    cupTopY = 0.94;
    liquidBaseY = 0.16;
    liquidTopY = 0.82;
    liquidRadiusBot = 0.23;
    liquidRadiusTop = 0.345;
    totalHeight = 1.04;

    // Minimal low-rim ceramic tray
    const trayProfile: [number, number][] = [
      [0.0, 0.0],
      [0.46, 0.0],
      [0.52, 0.04],
      [0.5, 0.056],
      [0.44, 0.032],
      [0.0, 0.032],
    ];
    saucerGroup.add(createLatheMesh(trayProfile, saucerMaterial, `${book.id}-tray`));

    // Flared sensory tasting vessel
    const cupOuter: [number, number][] = [
      [0.0, 0.036],
      [0.24, 0.036],
      [0.26, 0.1],
      [0.355, 0.36],
      [0.365, 0.62],
      [0.335, 0.78],
      [0.385, 0.92],
      [0.372, 0.945],
      [0.348, 0.935],
    ];
    vesselGroup.add(createLatheMesh(cupOuter, ceramicMaterial, `${book.id}-vessel-outer`));

    const cupInner: [number, number][] = [
      [0.348, 0.935],
      [0.31, 0.77],
      [0.325, 0.44],
      [0.22, 0.14],
      [0.0, 0.12],
    ];
    vesselGroup.add(createLatheMesh(cupInner, interiorGlazeMaterial, `${book.id}-vessel-inner`, 40, false, true));

    // Antique gold waist collar ring
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.352, 0.014, 14, 48),
      metalAccentMaterial
    );
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.72;
    vesselGroup.add(collar);
  } else if (book.cupStyle === 'glass-press') {
    // III. French Press — Clear borosilicate glass tumbler in harvest-citron metallic cage & handle
    saucerRadius = 0.46;
    cupTopY = 1.06;
    liquidBaseY = 0.14;
    liquidTopY = 0.9;
    liquidRadiusBot = 0.285;
    liquidRadiusTop = 0.295;
    totalHeight = 1.14;

    // Matte dark coaster base
    const coasterMat = new THREE.MeshPhysicalMaterial({
      color: 0x191c15,
      roughness: 0.72,
      metalness: 0.1,
    });
    registerFade(fadeMaterials, coasterMat, 1);

    const coasterProfile: [number, number][] = [
      [0.0, 0.0],
      [0.44, 0.0],
      [0.46, 0.045],
      [0.43, 0.055],
      [0.0, 0.055],
    ];
    saucerGroup.add(createLatheMesh(coasterProfile, coasterMat, `${book.id}-coaster`));

    // Outer & inner borosilicate cylinder
    const glassProfile: [number, number][] = [
      [0.0, 0.058],
      [0.31, 0.058],
      [0.335, 0.09],
      [0.34, 1.04],
      [0.325, 1.06],
      [0.305, 1.04],
      [0.3, 0.13],
      [0.0, 0.12],
    ];
    const glassMesh = createLatheMesh(
      glassProfile,
      glassMaterial,
      `${book.id}-glass`,
      48,
      false,
      false
    );
    glassMesh.renderOrder = 3;
    vesselGroup.add(glassMesh);

    // Harvest-citron architectural metal holder bands
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: book.color,
      roughness: 0.26,
      metalness: 0.65,
      clearcoat: 0.4,
    });
    registerFade(fadeMaterials, frameMat, 1);

    [0.14, 0.88].forEach((y, i) => {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.352, 0.352, 0.068, 48, 1, true),
        frameMat
      );
      band.position.y = y;
      band.name = `${book.id}-band-${i}`;
      vesselGroup.add(band);
    });

    // 4 vertical struts joining bands
    for (let s = 0; s < 4; s += 1) {
      const angle = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.78, 0.024),
        frameMat
      );
      strut.position.set(Math.cos(angle) * 0.35, 0.51, Math.sin(angle) * 0.35);
      strut.rotation.y = -angle;
      vesselGroup.add(strut);
    }

    // Modern D-shaped architectural handle
    vesselGroup.add(
      createHandleMesh(
        [
          [0.345, 0.87, 0],
          [0.54, 0.87, 0],
          [0.55, 0.51, 0],
          [0.54, 0.16, 0],
          [0.345, 0.16, 0],
        ],
        0.026,
        metalAccentMaterial,
        `${book.id}-handle`
      )
    );
  } else if (book.cupStyle === 'rocks-ice') {
    // IV. Cold Brew — Heavy-base crystal rocks glass + floating translucent ice cubes + silver stirrer
    saucerRadius = 0.5;
    cupTopY = 0.96;
    liquidBaseY = 0.22;
    liquidTopY = 0.78;
    liquidRadiusBot = 0.305;
    liquidRadiusTop = 0.345;
    totalHeight = 1.1;

    // Midnight cobalt slate coaster with brushed silver ring
    const coasterProfile: [number, number][] = [
      [0.0, 0.0],
      [0.48, 0.0],
      [0.5, 0.036],
      [0.47, 0.048],
      [0.0, 0.048],
    ];
    saucerGroup.add(createLatheMesh(coasterProfile, saucerMaterial, `${book.id}-coaster`));
    const silverRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.008, 12, 48),
      metalAccentMaterial
    );
    silverRing.rotation.x = Math.PI * 0.5;
    silverRing.position.y = 0.05;
    saucerGroup.add(silverRing);

    // Heavy thick-bottomed glass tumbler
    const rocksProfile: [number, number][] = [
      [0.0, 0.052],
      [0.33, 0.052],
      [0.35, 0.12],
      [0.39, 0.94],
      [0.375, 0.96],
      [0.355, 0.94],
      [0.32, 0.22],
      [0.0, 0.2],
    ];
    const rocksGlass = createLatheMesh(
      rocksProfile,
      glassMaterial,
      `${book.id}-rocks-glass`,
      12, // Crisp 12-facet crystal cut
      false,
      false
    );
    rocksGlass.renderOrder = 3;
    vesselGroup.add(rocksGlass);

    // Thick refracting glass base block
    const glassBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.325, 0.315, 0.15, 12),
      glassMaterial
    );
    glassBase.position.y = 0.13;
    glassBase.renderOrder = 2;
    vesselGroup.add(glassBase);

    // 3 Translucent Floating Hand-Cut Ice Cubes inside cremaGroup (top layer)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2f3ff,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    });
    registerFade(fadeMaterials, iceMat, 0.72);

    const iceConfigs: [number, number, number, number, number, number, number][] = [
      [-0.1, 0.77, 0.07, 0.22, 0.32, 0.45, 0.19],
      [0.12, 0.75, -0.06, -0.28, 0.85, -0.22, 0.175],
      [-0.01, 0.73, -0.13, 0.42, -0.45, 0.18, 0.16],
    ];
    iceConfigs.forEach(([x, y, z, rx, ry, rz, size], i) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.92, size), iceMat);
      cube.position.set(x, y, z);
      cube.rotation.set(rx, ry, rz);
      cube.name = `${book.id}-ice-${i}`;
      cube.renderOrder = 4;
      cremaGroup.add(cube);
    });

    // Brushed silver cocktail/cold-brew stirrer leaning in glass
    const stirrer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.009, 1.05, 12),
      metalAccentMaterial
    );
    stirrer.position.set(0.16, 0.62, -0.05);
    stirrer.rotation.z = -0.26;
    stirrer.rotation.x = 0.08;
    stirrer.castShadow = true;
    vesselGroup.add(stirrer);
  } else if (book.cupStyle === 'cappuccino-bowl') {
    // V. Cappuccino — Classic wide-bellied Italian ceramic bowl + wide saucer + domed rosetta microfoam
    saucerRadius = 0.64;
    cupTopY = 0.72;
    liquidBaseY = 0.17;
    liquidTopY = 0.68;
    liquidRadiusBot = 0.23;
    liquidRadiusTop = 0.425;
    totalHeight = 0.84;

    // Wide saucer with rose-gold rim inlay
    const saucerProfile: [number, number][] = [
      [0.0, 0.0],
      [0.28, 0.0],
      [0.32, 0.025],
      [0.62, 0.075],
      [0.64, 0.09],
      [0.61, 0.1],
      [0.3, 0.05],
      [0.24, 0.04],
      [0.0, 0.038],
    ];
    saucerGroup.add(createLatheMesh(saucerProfile, saucerMaterial, `${book.id}-saucer`));
    const saucerTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.615, 0.008, 12, 56),
      metalAccentMaterial
    );
    saucerTrim.rotation.x = Math.PI * 0.5;
    saucerTrim.position.y = 0.098;
    saucerGroup.add(saucerTrim);
    addDemitasseSpoon(saucerGroup, metalAccentMaterial, saucerRadius, book.id);

    // Wide Italian tulip bowl
    const bowlOuter: [number, number][] = [
      [0.0, 0.044],
      [0.23, 0.044],
      [0.25, 0.09],
      [0.36, 0.24],
      [0.44, 0.48],
      [0.47, 0.7],
      [0.455, 0.725],
      [0.43, 0.715],
    ];
    vesselGroup.add(createLatheMesh(bowlOuter, ceramicMaterial, `${book.id}-bowl-outer`));

    const bowlInner: [number, number][] = [
      [0.43, 0.715],
      [0.4, 0.47],
      [0.31, 0.23],
      [0.2, 0.13],
      [0.0, 0.12],
    ];
    vesselGroup.add(createLatheMesh(bowlInner, interiorGlazeMaterial, `${book.id}-bowl-inner`, 48, false, true));

    // Generous curved Italian loop handle
    vesselGroup.add(
      createHandleMesh(
        [
          [0.445, 0.61, 0],
          [0.61, 0.59, 0],
          [0.64, 0.42, 0],
          [0.54, 0.26, 0],
          [0.35, 0.24, 0],
        ],
        0.038,
        ceramicMaterial,
        `${book.id}-handle`
      )
    );
  } else if (book.cupStyle === 'turkish-fincan') {
    // VI. Turkish Coffee — White porcelain fincan nestled in hammered rose-copper zarf + brass tray + lokum cube
    saucerRadius = 0.58;
    cupTopY = 0.78;
    liquidBaseY = 0.22;
    liquidTopY = 0.7;
    liquidRadiusBot = 0.18;
    liquidRadiusTop = 0.295;
    totalHeight = 0.88;

    // Ornate hammered metal tray
    const trayProfile: [number, number][] = [
      [0.0, 0.0],
      [0.48, 0.0],
      [0.55, 0.042],
      [0.58, 0.062],
      [0.56, 0.072],
      [0.47, 0.036],
      [0.0, 0.034],
    ];
    saucerGroup.add(createLatheMesh(trayProfile, metalAccentMaterial, `${book.id}-brass-tray`));

    // Miniature rose-dusted Turkish delight (lokum) cube resting on tray
    const lokumMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4c7c9,
      roughness: 0.78,
      metalness: 0.0,
    });
    registerFade(fadeMaterials, lokumMat, 1);
    const lokum = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.11), lokumMat);
    lokum.position.set(-0.34, 0.075, 0.24);
    lokum.rotation.y = 0.45;
    lokum.castShadow = true;
    saucerGroup.add(lokum);

    // Outer filigree zarf holder (pedestal + flared cup sleeve)
    const zarfProfile: [number, number][] = [
      [0.0, 0.038],
      [0.2, 0.038],
      [0.14, 0.11],
      [0.15, 0.17],
      [0.26, 0.3],
      [0.325, 0.56],
      [0.345, 0.65],
      [0.325, 0.66],
    ];
    vesselGroup.add(createLatheMesh(zarfProfile, ceramicMaterial, `${book.id}-zarf-holder`));

    // Inner gleaming porcelain fincan rising cleanly above the zarf
    const fincanProfile: [number, number][] = [
      [0.0, 0.16],
      [0.17, 0.18],
      [0.28, 0.54],
      [0.33, 0.76],
      [0.315, 0.785],
      [0.295, 0.765],
      [0.245, 0.52],
      [0.15, 0.2],
      [0.0, 0.19],
    ];
    vesselGroup.add(createLatheMesh(fincanProfile, interiorGlazeMaterial, `${book.id}-fincan-porcelain`));

    // Decorative rose-gold beading rings around zarf
    [0.17, 0.645].forEach((y, i) => {
      const bead = new THREE.Mesh(
        new THREE.TorusGeometry(i === 0 ? 0.155 : 0.335, 0.014, 14, 48),
        metalAccentMaterial
      );
      bead.rotation.x = Math.PI * 0.5;
      bead.position.y = y;
      vesselGroup.add(bead);
    });

    // Ornate S-scroll brass handle
    vesselGroup.add(
      createHandleMesh(
        [
          [0.32, 0.62, 0],
          [0.47, 0.66, 0],
          [0.5, 0.48, 0],
          [0.41, 0.35, 0],
          [0.28, 0.33, 0],
        ],
        0.024,
        metalAccentMaterial,
        `${book.id}-handle`
      )
    );
  } else {
    // VII. Flat White — Modern porcelain-mist tulip ceramic cup + pewter rim + turned walnut coaster
    saucerRadius = 0.52;
    cupTopY = 0.78;
    liquidBaseY = 0.15;
    liquidTopY = 0.74;
    liquidRadiusBot = 0.22;
    liquidRadiusTop = 0.365;
    totalHeight = 0.88;

    // Turned walnut wooden coaster with recessed rim
    const coasterProfile: [number, number][] = [
      [0.0, 0.0],
      [0.49, 0.0],
      [0.52, 0.032],
      [0.51, 0.056],
      [0.46, 0.056],
      [0.44, 0.036],
      [0.0, 0.036],
    ];
    saucerGroup.add(createLatheMesh(coasterProfile, saucerMaterial, `${book.id}-walnut-coaster`));

    // Sculpted modern tulip silhouette
    const tulipOuter: [number, number][] = [
      [0.0, 0.04],
      [0.21, 0.04],
      [0.23, 0.09],
      [0.33, 0.28],
      [0.39, 0.56],
      [0.4, 0.76],
      [0.388, 0.785],
      [0.368, 0.775],
    ];
    vesselGroup.add(createLatheMesh(tulipOuter, ceramicMaterial, `${book.id}-tulip-outer`));

    const tulipInner: [number, number][] = [
      [0.368, 0.775],
      [0.355, 0.54],
      [0.295, 0.27],
      [0.19, 0.13],
      [0.0, 0.12],
    ];
    vesselGroup.add(createLatheMesh(tulipInner, interiorGlazeMaterial, `${book.id}-tulip-inner`, 48, false, true));

    // Brushed pewter accent ring at base foot
    const footBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.228, 0.01, 12, 48),
      metalAccentMaterial
    );
    footBand.rotation.x = Math.PI * 0.5;
    footBand.position.y = 0.088;
    vesselGroup.add(footBand);

    // Minimalist crisp angular-loop barista handle
    vesselGroup.add(
      createHandleMesh(
        [
          [0.385, 0.65, 0],
          [0.54, 0.65, 0],
          [0.55, 0.44, 0],
          [0.45, 0.3, 0],
          [0.32, 0.28, 0],
        ],
        0.032,
        ceramicMaterial,
        `${book.id}-handle`
      )
    );
  }

  // Liquid Body Volume (visible through glass cups AND rises dramatically during Brew Anatomy view!)
  const liquidHeight = Math.max(0.18, liquidTopY - liquidBaseY);
  const liquidGeo = new THREE.CylinderGeometry(
    liquidRadiusTop * (isGlassyOuter ? 0.96 : 0.94),
    liquidRadiusBot * (isGlassyOuter ? 0.96 : 0.94),
    liquidHeight,
    40
  );
  const liquidMesh = new THREE.Mesh(liquidGeo, liquidBodyMaterial);
  liquidMesh.position.y = liquidBaseY + liquidHeight * 0.5;
  liquidMesh.name = `${book.id}-liquid-volume`;
  liquidMesh.renderOrder = 1;
  liquidGroup.add(liquidMesh);

  // Top Coffee Surface / Domed Microfoam Meniscus
  const isDomedFoam =
    book.cupStyle === 'cappuccino-bowl' || book.cupStyle === 'tulip-ceramic';
  const meniscusRadius = liquidRadiusTop * (isGlassyOuter ? 0.96 : 0.99);
  const surfaceGeo = isDomedFoam
    ? new THREE.SphereGeometry(
        meniscusRadius,
        40,
        16,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.26
      )
    : new THREE.CircleGeometry(meniscusRadius, 40);

  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMaterial);
  surfaceMesh.name = `${book.id}-coffee-surface`;
  if (isDomedFoam) {
    surfaceMesh.scale.set(1, 0.22, 1);
    surfaceMesh.position.y = liquidTopY - meniscusRadius * 0.16;
  } else {
    surfaceMesh.rotation.x = -Math.PI * 0.5;
    surfaceMesh.position.y = liquidTopY + 0.004;
  }
  surfaceMesh.renderOrder = 2;
  cremaGroup.add(surfaceMesh);

  // Rising Volumetric Steam Wisps (for hot coffee types)
  const steamPlumes: SteamPlume[] = [];
  if (book.hasSteam) {
    for (let p = 0; p < 3; p += 1) {
      const steamMat = new THREE.MeshBasicMaterial({
        map: shared.steamTexture,
        color: 0xfff5e8,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const plumeMesh = new THREE.Mesh(shared.plane, steamMat);
      plumeMesh.name = `${book.id}-steam-${p}`;
      const baseScale = 0.42 + p * 0.12;
      plumeMesh.scale.set(baseScale * 0.72, baseScale * 1.45, 1);
      plumeMesh.position.set(
        (p - 1) * 0.09,
        cupTopY + 0.26 + p * 0.12,
        (p % 2 === 0 ? 1 : -1) * 0.05
      );
      plumeMesh.rotation.y = p * 1.04;
      plumeMesh.renderOrder = 5;
      steamGroup.add(plumeMesh);
      steamPlumes.push({
        mesh: plumeMesh,
        baseY: cupTopY + 0.2,
        phase: book.seed * 0.37 + p * 2.1,
        speed: 0.55 + p * 0.14,
        baseScale,
      });
    }
  }

  // Center motion vertically around mid-cup so detail orbit revolves cleanly around the vessel!
  const midHeight = totalHeight * 0.46;
  motion.position.y = -midHeight;

  // Raycast Hit Target Proxy covering saucer + cup + handle
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hit = new THREE.Mesh(shared.box, hitMaterial);
  hit.name = `${book.id}-hit-target`;
  hit.scale.set(saucerRadius * 2.25, totalHeight * 1.28, saucerRadius * 2.25);
  hit.position.set(0.05, totalHeight * 0.5, 0);
  hit.userData.index = index;
  motion.add(hit);
  hitTargets.push(hit);

  // Soft Shelf Contact Shadow directly under saucer foot
  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(book.palette.shelfDark),
    alphaMap: shared.contactShadowTexture,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const contactShadow = new THREE.Mesh(shared.plane, contactShadowMaterial);
  contactShadow.name = `${book.id}-contact-shadow`;
  contactShadow.scale.set(saucerRadius * 2.35, saucerRadius * 2.15, 1);
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.set(0, -midHeight + 0.006, 0.01);
  root.add(contactShadow);

  return {
    data: book,
    root,
    motion,
    saucerGroup,
    vesselGroup,
    liquidGroup,
    cremaGroup,
    steamGroup,
    steamPlumes,
    hit,
    contactShadow,
    opacity: 1,
    explodeAmount: 0,
    lastOffset: null,
    fadeMaterials,
    base: {
      width: saucerRadius * 2,
      height: totalHeight,
      depth: saucerRadius * 2,
      bottomOffset: midHeight,
    },
  };
}
