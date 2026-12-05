import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COFFEE_BOOKS, type CoffeeBook } from '../data/coffeeBooks';
import {
  makeContactShadowTexture,
  makeWalnutTexture,
  seededRandom,
} from './coffeeTextures';
import { createCupRig, type CupRig, type SharedCupAssets } from './cupRig';
import { makeSteamWispTexture } from './cupTextures';

export type ExperienceMode = 'hero' | 'opening' | 'detail' | 'closing';

export type CursorState = 'default' | 'cup-hover' | 'detail-cup-hover';

export const VIEW_STEP_COUNT = 5;

export interface LibrarySnapshot {
  mode: ExperienceMode;
  selectedIndex: number;
  anatomyOpen: boolean;
  currentViewStep: number;
  cursorState: CursorState;
  hoveredIndex: number;
}

export interface CoffeeLibraryCallbacks {
  onStateChange: (snapshot: LibrarySnapshot) => void;
  onReady: () => void;
  onFallback: (message: string) => void;
  onAnnounce: (message: string) => void;
  getDetailPanelLeft: () => number;
}

export interface CoffeeLibraryController {
  navigate: (direction: number) => void;
  selectCup: (index: number) => void;
  openDetail: () => void;
  closeDetail: () => void;
  setAnatomyOpen: (open: boolean) => void;
  stepView: (direction: number) => void;
  resetView: () => void;
  dispose: () => void;
}

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const lerp = THREE.MathUtils.lerp;
const smoothstep = (v: number) => v * v * (3 - 2 * v);
const smootherstep = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
const mod = (v: number, len: number) => ((v % len) + len) % len;

const SHELF_BOARD_TOP = 0.47;
const SPACING = 1.66;
const DETAIL_TRANSITION_DURATION = 0.92;
const SHELF_TRANSITION_DURATION = 0.92;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function getViewStepLabels(book: CoffeeBook): string[] {
  return [
    'Signature Vessel',
    book.surfaceLabel,
    'Brew Anatomy',
    'Recipe Ledger',
    'Sensory Balance',
  ];
}

export function createCoffeeLibraryEngine(
  canvas: HTMLCanvasElement,
  wheelContainer: HTMLElement,
  callbacks: CoffeeLibraryCallbacks
): CoffeeLibraryController {
  const isSoftwareGl = detectSoftwareWebGL();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  let renderer: THREE.WebGLRenderer;
  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  let controls: OrbitControls;
  let environmentTarget: THREE.WebGLRenderTarget | null = null;
  let shelfStage: THREE.Group;
  let cupRigs: CupRig[] = [];
  const hitTargets: THREE.Object3D[] = [];

  let rafId = 0;
  let softwareTimerId = 0;
  let lastTime = performance.now();
  let mode: ExperienceMode = 'hero';
  let transitionTime = 0;
  let position = 0;
  let targetPosition = 0;
  let selectedIndex = 0;
  let hoveredIndex = -1;
  let wheelIdle = 0;
  let activeCup: CupRig | null = null;
  let anatomyOpen = false;
  let detailCupHovered = false;
  let currentViewStep = 0;
  let pointerDirty = false;
  let suspended = false;
  let disposed = false;

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let detailViewOffsetX = 0;
  let currentViewOffsetX = 0;
  let detailSafeWidth = viewWidth * 0.6;
  let openingViewOffsetX = 0;
  let closingViewOffsetX = 0;
  let themeInitialized = false;
  let themeMoving = false;
  let lastCursorState: CursorState = 'default';

  // Smooth camera preset glide in detail mode (cancelled immediately if user orbits)
  let cameraPresetActive = false;
  const cameraPresetPosition = new THREE.Vector3();
  const cameraPresetTarget = new THREE.Vector3();

  const roomMaterials: {
    floor: THREE.MeshStandardMaterial | null;
    wall: THREE.MeshStandardMaterial | null;
    shelf: THREE.MeshStandardMaterial | null;
    shelfDark: THREE.MeshStandardMaterial | null;
    shadow: THREE.MeshBasicMaterial | null;
  } = {
    floor: null,
    wall: null,
    shelf: null,
    shelfDark: null,
    shadow: null,
  };

  const roomLights: {
    hemisphere: THREE.HemisphereLight | null;
    key: THREE.DirectionalLight | null;
    softKey: THREE.RectAreaLight | THREE.DirectionalLight | null;
    fill: THREE.DirectionalLight | null;
    rim: THREE.RectAreaLight | THREE.DirectionalLight | null;
    backFill: THREE.RectAreaLight | THREE.DirectionalLight | null;
    sideRake: THREE.RectAreaLight | null;
    topRake: THREE.RectAreaLight | null;
  } = {
    hemisphere: null,
    key: null,
    softKey: null,
    fill: null,
    rim: null,
    backFill: null,
    sideRake: null,
    topRake: null,
  };

  const themeTargets = {
    floor: new THREE.Color(0x120d0c),
    wall: new THREE.Color(0x1b1412),
    shelf: new THREE.Color(0x3e2217),
    shelfDark: new THREE.Color(0x1d0f0a),
    shadow: new THREE.Color(0x1d0f0a),
    fog: new THREE.Color(0x1b1412),
    hemisphere: new THREE.Color(0xf4e8d8),
    hemisphereGround: new THREE.Color(0x3e2217),
    key: new THREE.Color(0xf7d5b0),
    fill: new THREE.Color(0xa68b7a),
    rim: new THREE.Color(0xd4844a),
  };

  const pointer = {
    ndc: new THREE.Vector2(3, 3),
    clientX: 0,
    clientY: 0,
  };

  const detailPress = {
    active: false,
    pointerId: null as number | null,
    startX: 0,
    startY: 0,
    moved: false,
    allowClick: false,
  };

  // Pre-allocated math helpers (zero GC in loop)
  const raycaster = new THREE.Raycaster();
  const shelfCameraPosition = new THREE.Vector3();
  const shelfCameraTarget = new THREE.Vector3();
  const inspectPosition = new THREE.Vector3();
  const inspectCameraPosition = new THREE.Vector3();
  const inspectCameraTarget = new THREE.Vector3();
  const transitionCameraTarget = new THREE.Vector3();
  const openingCupPosition = new THREE.Vector3();
  const openingCupQuaternion = new THREE.Quaternion();
  const openingCupScale = new THREE.Vector3();
  const openingMotionPosition = new THREE.Vector3();
  const openingMotionQuaternion = new THREE.Quaternion();
  const restingMotionPosition = new THREE.Vector3();
  const restingMotionQuaternion = new THREE.Quaternion();
  const openingCameraPosition = new THREE.Vector3();
  const openingCameraTarget = new THREE.Vector3();
  const openingShelfPosition = new THREE.Vector3();
  const inspectShelfPosition = new THREE.Vector3(0, -4.2, -3);
  const inspectCupQuaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.04, -0.34, 0)
  );
  const inspectCupScale = new THREE.Vector3();
  const closingCupPosition = new THREE.Vector3();
  const closingCupStartPosition = new THREE.Vector3();
  const closingCupStartQuaternion = new THREE.Quaternion();
  const closingCupStartScale = new THREE.Vector3();
  const closingCupQuaternion = new THREE.Quaternion();
  const closingCupScale = new THREE.Vector3(1.12, 1.12, 1.12);
  const closingMotionPosition = new THREE.Vector3();
  const closingMotionQuaternion = new THREE.Quaternion();
  const closingCameraPosition = new THREE.Vector3();
  const closingCameraTarget = new THREE.Vector3();
  const closingShelfPosition = new THREE.Vector3();
  const shelfRestPosition = new THREE.Vector3();

  function emitState() {
    callbacks.onStateChange({
      mode,
      selectedIndex,
      anatomyOpen,
      currentViewStep,
      cursorState: lastCursorState,
      hoveredIndex,
    });
  }

  function setCursorState(next: CursorState) {
    if (lastCursorState === next) return;
    lastCursorState = next;
    emitState();
  }

  function applyThemeToDocument(book: CoffeeBook) {
    const palette = book.palette;
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--paper', palette.paper);
    rootStyle.setProperty('--paper-deep', palette.paperDeep);
    rootStyle.setProperty('--paper-pale', palette.paperPale);
    rootStyle.setProperty('--ink', palette.ink);
    rootStyle.setProperty('--ink-soft', palette.inkSoft);
    rootStyle.setProperty('--walnut', palette.shelf);
    rootStyle.setProperty('--walnut-deep', palette.shelfDark);
    rootStyle.setProperty('--rule', `color-mix(in srgb, ${palette.ink} 24%, transparent)`);
    rootStyle.setProperty('--accent', book.foil);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.paper);

    themeTargets.floor.set(palette.paperDeep);
    themeTargets.wall.set(palette.wall);
    themeTargets.shelf.set(palette.shelf);
    themeTargets.shelfDark.set(palette.shelfDark);
    themeTargets.shadow.set(palette.shelfDark);
    themeTargets.fog.set(palette.wall);
    themeTargets.hemisphere.set(palette.paperPale);
    themeTargets.hemisphereGround.set(palette.shelf);
    themeTargets.key.set(palette.light);
    themeTargets.fill.set(palette.fill);
    themeTargets.rim.set(book.foil);

    if (!themeInitialized || reducedMotion) {
      themeInitialized = true;
      setThemeColorsImmediately();
    } else {
      themeMoving = true;
      requestFrame();
    }
  }

  function setThemeColorsImmediately() {
    roomMaterials.floor?.color.copy(themeTargets.floor);
    roomMaterials.wall?.color.copy(themeTargets.wall);
    roomMaterials.shelf?.color.copy(themeTargets.shelf);
    roomMaterials.shelfDark?.color.copy(themeTargets.shelfDark);
    roomMaterials.shadow?.color.copy(themeTargets.shadow);
    if (scene?.fog) scene.fog.color.copy(themeTargets.fog);
    roomLights.hemisphere?.color.copy(themeTargets.hemisphere);
    roomLights.hemisphere?.groundColor.copy(themeTargets.hemisphereGround);
    roomLights.key?.color.copy(themeTargets.key);
    roomLights.softKey?.color.copy(themeTargets.key);
    roomLights.fill?.color.copy(themeTargets.fill);
    roomLights.rim?.color.copy(themeTargets.rim);
    roomLights.backFill?.color.copy(themeTargets.fill);
    roomLights.sideRake?.color.copy(themeTargets.key);
    roomLights.topRake?.color.copy(themeTargets.hemisphere);
    themeMoving = false;
  }

  function updateTheme(delta: number): boolean {
    if (!themeMoving) return false;
    const amount = 1 - Math.exp(-delta * 5.5);
    let largestGap = 0;

    const easeColor = (current: THREE.Color | undefined, target: THREE.Color) => {
      if (!current) return;
      const rGap = current.r - target.r;
      const gGap = current.g - target.g;
      const bGap = current.b - target.b;
      largestGap = Math.max(largestGap, rGap * rGap + gGap * gGap + bGap * bGap);
      current.lerp(target, amount);
    };

    easeColor(roomMaterials.floor?.color, themeTargets.floor);
    easeColor(roomMaterials.wall?.color, themeTargets.wall);
    easeColor(roomMaterials.shelf?.color, themeTargets.shelf);
    easeColor(roomMaterials.shelfDark?.color, themeTargets.shelfDark);
    easeColor(roomMaterials.shadow?.color, themeTargets.shadow);
    easeColor(scene?.fog?.color, themeTargets.fog);
    easeColor(roomLights.hemisphere?.color, themeTargets.hemisphere);
    easeColor(roomLights.hemisphere?.groundColor, themeTargets.hemisphereGround);
    easeColor(roomLights.key?.color, themeTargets.key);
    easeColor(roomLights.softKey?.color, themeTargets.key);
    easeColor(roomLights.fill?.color, themeTargets.fill);
    easeColor(roomLights.rim?.color, themeTargets.rim);
    easeColor(roomLights.backFill?.color, themeTargets.fill);
    easeColor(roomLights.sideRake?.color, themeTargets.key);
    easeColor(roomLights.topRake?.color, themeTargets.hemisphere);

    if (largestGap < 0.0000025) {
      setThemeColorsImmediately();
    }
    return themeMoving;
  }

  function updateSelection(index: number, announce = false) {
    const nextIndex = mod(index, COFFEE_BOOKS.length);
    if (nextIndex === selectedIndex && !announce && themeInitialized) return;
    selectedIndex = nextIndex;
    const book = COFFEE_BOOKS[selectedIndex];
    applyThemeToDocument(book);
    emitState();
    if (announce) {
      callbacks.onAnnounce(
        `Selected cup ${selectedIndex + 1} of ${COFFEE_BOOKS.length}: ${book.title}. ${book.note}`
      );
    }
  }

  function configureResponsiveTargets() {
    const narrow = viewWidth < 820;
    // Slightly elevated studio shelf camera so you can glimpse crema/latte art even on the shelf!
    shelfCameraPosition.set(0, narrow ? 2.48 : 2.34, narrow ? 8.3 : 7.6);
    shelfCameraTarget.set(0, narrow ? 1.05 : 1.02, 0);
    inspectPosition.set(narrow ? 0 : -2.15, narrow ? 2.15 : 1.48, narrow ? 0.15 : 0);
    inspectCameraPosition.set(narrow ? 0.15 : -0.78, narrow ? 3.22 : 2.66, narrow ? 4.4 : 4.05);
    inspectCameraTarget.copy(inspectPosition);

    if (narrow) {
      detailViewOffsetX = 0;
      detailSafeWidth = viewWidth;
      return;
    }

    const panelLeftRaw = callbacks.getDetailPanelLeft();
    const panelLeft = panelLeftRaw > 0 ? panelLeftRaw : viewWidth * 0.64;
    const gutter = clamp(viewWidth * 0.035, 32, 56);
    detailSafeWidth = Math.max(viewWidth * 0.42, panelLeft - gutter);
    const wideLayoutProgress = clamp((viewWidth - 820) / 620, 0, 1);
    const cupCenterRatio = lerp(0.55, 0.615, wideLayoutProgress);
    const desiredCenter = detailSafeWidth * cupCenterRatio;
    detailViewOffsetX = Math.max(0, viewWidth * 0.5 - desiredCenter);
  }

  function getInspectScale(): number {
    if (!activeCup || viewWidth < 820) return 0.92;
    const distance = inspectCameraPosition.distanceTo(inspectPosition);
    const worldHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const pixelsPerWorld = viewHeight / Math.max(worldHeight, 0.001);
    const estimatedWidth = activeCup.base.width * pixelsPerWorld * 1.1;
    const scaleForSafeWidth = (detailSafeWidth * 0.68) / Math.max(estimatedWidth, 1);
    return clamp(scaleForSafeWidth, 1.08, 1.56);
  }

  function applyDetailViewOffset() {
    if (Math.abs(currentViewOffsetX) < 0.5) {
      camera.clearViewOffset();
      return;
    }
    camera.setViewOffset(viewWidth, viewHeight, currentViewOffsetX, 0, viewWidth, viewHeight);
  }

  function applyCameraPresetForStep(step: number) {
    const baseTarget = inspectPosition;
    const narrow = viewWidth < 820;
    const distScale = narrow ? 1.12 : 1.0;

    cameraPresetTarget.copy(baseTarget);
    if (step === 0) {
      // Signature 3/4 barista angle
      cameraPresetPosition.set(
        baseTarget.x + 1.38 * distScale,
        baseTarget.y + 1.18 * distScale,
        baseTarget.z + 3.95 * distScale
      );
    } else if (step === 1) {
      // High overhead barista view into crema / rosetta latte art / ice cubes
      cameraPresetPosition.set(
        baseTarget.x + 0.22 * distScale,
        baseTarget.y + 3.15 * distScale,
        baseTarget.z + 1.65 * distScale
      );
      cameraPresetTarget.set(baseTarget.x, baseTarget.y + 0.16, baseTarget.z);
    } else if (step === 2) {
      // Brew anatomy exploded layers view
      cameraPresetPosition.set(
        baseTarget.x + 1.65 * distScale,
        baseTarget.y + 1.15 * distScale,
        baseTarget.z + 4.35 * distScale
      );
      cameraPresetTarget.set(baseTarget.x, baseTarget.y + 0.22, baseTarget.z);
    } else if (step === 3) {
      // Handle & glaze craftsmanship close-up
      cameraPresetPosition.set(
        baseTarget.x - 1.55 * distScale,
        baseTarget.y + 0.72 * distScale,
        baseTarget.z + 3.35 * distScale
      );
    } else {
      // Dramatic low sculptural rim-lit view
      cameraPresetPosition.set(
        baseTarget.x + 1.25 * distScale,
        baseTarget.y + 0.42 * distScale,
        baseTarget.z + 3.55 * distScale
      );
    }
    cameraPresetActive = true;
    if (reducedMotion) {
      camera.position.copy(cameraPresetPosition);
      controls.target.copy(cameraPresetTarget);
      controls.update();
      cameraPresetActive = false;
    }
    requestFrame();
  }

  function updateCupSteamAndAnatomy(
    rig: CupRig,
    delta: number,
    elapsed: number,
    targetExplode: number,
    hoverLift = 0
  ) {
    const speed = reducedMotion ? 1000 : 8.5;
    rig.explodeAmount = damp(rig.explodeAmount, targetExplode, speed, delta);
    const e = rig.explodeAmount;

    // Gracefully separate layers in Brew Anatomy mode (or subtle lift on shelf hover!)
    rig.saucerGroup.position.y = damp(rig.saucerGroup.position.y, -e * 0.26, speed, delta);
    rig.vesselGroup.position.y = damp(
      rig.vesselGroup.position.y,
      e * 0.04 + hoverLift,
      speed,
      delta
    );
    rig.liquidGroup.position.y = damp(
      rig.liquidGroup.position.y,
      e * 0.36 + hoverLift,
      speed,
      delta
    );
    rig.cremaGroup.position.y = damp(
      rig.cremaGroup.position.y,
      e * 0.62 + hoverLift,
      speed,
      delta
    );
    rig.steamGroup.position.y = damp(
      rig.steamGroup.position.y,
      e * 0.78 + hoverLift,
      speed,
      delta
    );

    // Animate gently curling steam wisps for hot coffees
    if (rig.steamPlumes.length > 0) {
      rig.steamPlumes.forEach((plume, idx) => {
        if (reducedMotion) {
          plume.mesh.position.y = plume.baseY + 0.12;
          (plume.mesh.material as THREE.MeshBasicMaterial).opacity = rig.opacity * 0.16;
          return;
        }
        const cycle = ((elapsed * plume.speed + plume.phase) % 2.4) / 2.4;
        const fade = Math.sin(cycle * Math.PI);
        plume.mesh.position.y = plume.baseY + cycle * 0.44;
        plume.mesh.position.x =
          (idx - 1) * 0.08 + Math.sin(elapsed * 1.15 + plume.phase) * 0.045;
        const grow = plume.baseScale * (0.78 + cycle * 0.55);
        plume.mesh.scale.set(grow * 0.7, grow * 1.4, 1);
        (plume.mesh.material as THREE.MeshBasicMaterial).opacity =
          rig.opacity * fade * (mode === 'detail' ? 0.3 : 0.24);
      });
    }
  }

  function applyCupOpacity(rig: CupRig, opacity: number) {
    rig.opacity = opacity;
    rig.fadeMaterials.forEach(({ material, baseOpacity }) => {
      material.opacity = opacity * baseOpacity;
    });
    rig.contactShadow.visible = mode === 'hero';
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = opacity * 0.28;
    rig.hit.visible = opacity > 0.12;
  }

  function alignShelfToSelection() {
    const rounded = Math.round(targetPosition);
    const current = mod(rounded, COFFEE_BOOKS.length);
    let delta = selectedIndex - current;
    if (delta > COFFEE_BOOKS.length / 2) delta -= COFFEE_BOOKS.length;
    if (delta < -COFFEE_BOOKS.length / 2) delta += COFFEE_BOOKS.length;
    targetPosition = rounded + delta;
    position = targetPosition;
  }

  function snapRigToShelfSlot(rig: CupRig, index: number) {
    let offset = index - position;
    offset -= Math.round(offset / COFFEE_BOOKS.length) * COFFEE_BOOKS.length;
    const distance = Math.abs(offset);
    const focus = 1 - clamp(distance, 0, 1);
    const fadeProgress = clamp((distance - 2.35) / 0.72, 0, 1);
    const opacity = 1 - smoothstep(fadeProgress);

    rig.root.position.set(
      offset * SPACING,
      SHELF_BOARD_TOP + rig.base.bottomOffset + focus * 0.12,
      0.08 + focus * 0.24 - Math.min(distance, 2.8) * 0.08
    );
    rig.root.rotation.set(0, -offset * 0.16 - 0.18, 0);
    rig.root.scale.setScalar(1 + focus * 0.12);
    rig.motion.position.set(0, -rig.base.bottomOffset, 0);
    rig.motion.rotation.set(0, 0, 0);
    rig.explodeAmount = 0;
    rig.saucerGroup.position.y = 0;
    rig.vesselGroup.position.y = 0;
    rig.liquidGroup.position.y = 0;
    rig.cremaGroup.position.y = 0;
    rig.steamGroup.position.y = 0;
    applyCupOpacity(rig, opacity);
    rig.lastOffset = offset;
  }

  function setPointerFromEvent(event: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    pointerDirty = true;
  }

  function cupIndexAtPointer(): number {
    raycaster.setFromCamera(pointer.ndc, camera);
    const hits = raycaster.intersectObjects(hitTargets, false);
    return hits.length ? (hits[0].object.userData.index as number) : -1;
  }

  function activeCupAtPointer(): boolean {
    if (mode !== 'detail' || !activeCup) return false;
    activeCup.root.updateWorldMatrix(true, true);
    raycaster.setFromCamera(pointer.ndc, camera);
    return raycaster.intersectObject(activeCup.hit, false).length > 0;
  }

  function setHovered(index: number) {
    if (hoveredIndex === index) return;
    hoveredIndex = index;
    setCursorState(index >= 0 ? 'cup-hover' : 'default');
    requestFrame();
  }

  function updateHover() {
    pointerDirty = false;
    if (mode === 'detail' && activeCup) {
      if (hoveredIndex !== -1) hoveredIndex = -1;
      detailCupHovered = activeCupAtPointer();
      setCursorState(detailCupHovered ? 'detail-cup-hover' : 'default');
      return;
    }
    detailCupHovered = false;
    if (mode !== 'hero') {
      setHovered(-1);
      return;
    }
    setHovered(cupIndexAtPointer());
  }

  function setAnatomyOpen(open: boolean, announce = true) {
    if (mode !== 'detail' || anatomyOpen === open) return;
    anatomyOpen = open;
    if (open && currentViewStep !== 2) {
      currentViewStep = 2;
      applyCameraPresetForStep(2);
    } else if (!open && currentViewStep === 2) {
      currentViewStep = 0;
      applyCameraPresetForStep(0);
    }
    emitState();
    if (announce && activeCup) {
      callbacks.onAnnounce(
        anatomyOpen
          ? `${activeCup.data.title} expanded into brew anatomy layers.`
          : `${activeCup.data.title} reassembled on its saucer.`
      );
    }
    requestFrame();
  }

  function stepView(direction: number) {
    if (mode !== 'detail' || !activeCup) return;
    const nextStep = clamp(currentViewStep + direction, 0, VIEW_STEP_COUNT - 1);
    if (nextStep === currentViewStep) return;
    currentViewStep = nextStep;
    anatomyOpen = nextStep === 2;
    applyCameraPresetForStep(nextStep);
    emitState();
    const labels = getViewStepLabels(activeCup.data);
    callbacks.onAnnounce(`View ${nextStep + 1} of ${VIEW_STEP_COUNT}: ${labels[nextStep]}.`);
  }

  function selectCup(index: number) {
    if (mode !== 'hero') return;
    const rounded = Math.round(targetPosition);
    const current = mod(rounded, COFFEE_BOOKS.length);
    let delta = index - current;
    if (delta > COFFEE_BOOKS.length / 2) delta -= COFFEE_BOOKS.length;
    if (delta < -COFFEE_BOOKS.length / 2) delta += COFFEE_BOOKS.length;
    targetPosition = rounded + delta;
    updateSelection(index, true);
    requestFrame();
  }

  function navigate(direction: number) {
    if (mode !== 'hero') return;
    targetPosition = Math.round(targetPosition) + direction;
    updateSelection(mod(Math.round(targetPosition), COFFEE_BOOKS.length), true);
    requestFrame();
  }

  function applyOpeningPose(progress: number) {
    if (!activeCup) return;
    const eased = smootherstep(clamp(progress, 0, 1));
    const shelfClearEased = smootherstep(clamp(progress / 0.68, 0, 1));
    inspectCupScale.setScalar(getInspectScale());
    restingMotionPosition.set(0, -activeCup.base.bottomOffset, 0);

    shelfStage.position.lerpVectors(openingShelfPosition, inspectShelfPosition, shelfClearEased);
    activeCup.root.position.lerpVectors(openingCupPosition, inspectPosition, eased);
    activeCup.root.quaternion.slerpQuaternions(openingCupQuaternion, inspectCupQuaternion, eased);
    activeCup.root.scale.lerpVectors(openingCupScale, inspectCupScale, eased);
    activeCup.motion.position.lerpVectors(openingMotionPosition, restingMotionPosition, eased);
    activeCup.motion.quaternion.slerpQuaternions(
      openingMotionQuaternion,
      restingMotionQuaternion,
      eased
    );
    camera.position.lerpVectors(openingCameraPosition, inspectCameraPosition, eased);
    transitionCameraTarget.lerpVectors(openingCameraTarget, inspectCameraTarget, eased);
    currentViewOffsetX = lerp(openingViewOffsetX, detailViewOffsetX, eased);
    applyDetailViewOffset();
    camera.lookAt(transitionCameraTarget);
  }

  function finishOpening() {
    if (!activeCup) return;
    applyOpeningPose(1);
    mode = 'detail';
    transitionTime = 1;
    cameraPresetActive = false;
    controls.target.copy(inspectCameraTarget);
    controls.enabled = true;
    controls.enableDamping = !reducedMotion && !isSoftwareGl;
    controls.update();
    emitState();
  }

  function openDetail() {
    if (mode !== 'hero') return;
    configureResponsiveTargets();
    mode = 'opening';
    transitionTime = 0;
    anatomyOpen = false;
    detailCupHovered = false;
    currentViewStep = 0;
    cameraPresetActive = false;
    detailPress.active = false;
    detailPress.allowClick = false;
    activeCup = cupRigs[selectedIndex];
    activeCup.contactShadow.visible = false;
    setHovered(-1);

    activeCup.root.updateWorldMatrix(true, true);
    activeCup.root.matrixWorld.decompose(
      openingCupPosition,
      openingCupQuaternion,
      openingCupScale
    );
    openingCameraPosition.copy(camera.position);
    openingCameraTarget.copy(transitionCameraTarget);
    openingShelfPosition.copy(shelfStage.position);
    openingMotionPosition.copy(activeCup.motion.position);
    openingMotionQuaternion.copy(activeCup.motion.quaternion);
    openingViewOffsetX = currentViewOffsetX;

    scene.add(activeCup.root);
    activeCup.root.position.copy(openingCupPosition);
    activeCup.root.quaternion.copy(openingCupQuaternion);
    activeCup.root.scale.copy(openingCupScale);
    applyDetailViewOffset();
    controls.enabled = false;
    emitState();

    callbacks.onAnnounce(
      `Inspecting ${activeCup.data.title}. Drag to orbit 360 degrees or click the cup to explore brew anatomy layers.`
    );

    if (reducedMotion) {
      finishOpening();
    }
    requestFrame();
  }

  function applyClosingPose(progress: number) {
    if (!activeCup) return;
    const eased = smootherstep(clamp(progress, 0, 1));
    const shelfReturnEased = smootherstep(clamp((progress - 0.24) / 0.76, 0, 1));
    restingMotionPosition.set(0, -activeCup.base.bottomOffset, 0);

    shelfStage.position.lerpVectors(closingShelfPosition, shelfRestPosition, shelfReturnEased);
    activeCup.root.position.lerpVectors(closingCupStartPosition, closingCupPosition, eased);
    activeCup.root.quaternion.slerpQuaternions(
      closingCupStartQuaternion,
      closingCupQuaternion,
      eased
    );
    activeCup.root.scale.lerpVectors(closingCupStartScale, closingCupScale, eased);
    activeCup.motion.position.lerpVectors(closingMotionPosition, restingMotionPosition, eased);
    activeCup.motion.quaternion.slerpQuaternions(
      closingMotionQuaternion,
      restingMotionQuaternion,
      eased
    );
    camera.position.lerpVectors(closingCameraPosition, shelfCameraPosition, eased);
    transitionCameraTarget.lerpVectors(closingCameraTarget, shelfCameraTarget, eased);
    currentViewOffsetX = lerp(closingViewOffsetX, 0, eased);
    applyDetailViewOffset();
    camera.lookAt(transitionCameraTarget);
  }

  function finishClosing() {
    if (!activeCup) return;
    applyClosingPose(1);
    shelfStage.attach(activeCup.root);
    snapRigToShelfSlot(activeCup, selectedIndex);
    activeCup.contactShadow.visible = true;
    controls.target.copy(shelfCameraTarget);
    mode = 'hero';
    transitionTime = 0;
    const closedTitle = activeCup.data.title;
    activeCup = null;
    emitState();
    callbacks.onAnnounce(`${closedTitle} returned to the walnut bar.`);
  }

  function closeDetail() {
    if (mode !== 'detail' || !activeCup) return;
    mode = 'closing';
    transitionTime = 0;
    anatomyOpen = false;
    detailCupHovered = false;
    currentViewStep = 0;
    cameraPresetActive = false;
    setCursorState('default');
    controls.enabled = false;

    closingCupStartPosition.copy(activeCup.root.position);
    closingCupStartQuaternion.copy(activeCup.root.quaternion);
    closingCupStartScale.copy(activeCup.root.scale);
    closingMotionPosition.copy(activeCup.motion.position);
    closingMotionQuaternion.copy(activeCup.motion.quaternion);
    closingCameraPosition.copy(camera.position);
    closingCameraTarget.copy(controls.target);
    closingShelfPosition.copy(shelfStage.position);
    closingViewOffsetX = currentViewOffsetX;
    transitionCameraTarget.copy(closingCameraTarget);

    alignShelfToSelection();
    closingCupPosition.set(0, SHELF_BOARD_TOP + activeCup.base.bottomOffset + 0.12, 0.32);
    closingCupQuaternion.setFromEuler(new THREE.Euler(0, -0.18, 0));

    cupRigs.forEach((rig, index) => {
      if (rig !== activeCup && rig.root.parent === shelfStage) {
        snapRigToShelfSlot(rig, index);
      }
    });

    emitState();
    callbacks.onAnnounce(`Returning ${activeCup.data.title} to the bar.`);
    if (reducedMotion) {
      finishClosing();
    }
    requestFrame();
  }

  function resetView() {
    if (mode !== 'detail' || !activeCup) return;
    currentViewStep = 0;
    anatomyOpen = false;
    applyCameraPresetForStep(0);
    emitState();
    callbacks.onAnnounce(`Inspection view reset for ${activeCup.data.title}.`);
  }

  function updateShelfLayout(delta: number, elapsed: number) {
    if (mode === 'hero') {
      position = reducedMotion ? targetPosition : damp(position, targetPosition, 9.5, delta);
      if (Math.abs(position - targetPosition) < 0.0005) position = targetPosition;

      if (wheelIdle > 0) {
        wheelIdle -= delta;
        if (wheelIdle <= 0) targetPosition = Math.round(targetPosition);
      }

      const nearest = mod(Math.round(position), COFFEE_BOOKS.length);
      if (nearest !== selectedIndex) updateSelection(nearest, false);
    }

    cupRigs.forEach((rig, index) => {
      if (rig.root.parent !== shelfStage) return;

      let offset = index - position;
      offset -= Math.round(offset / COFFEE_BOOKS.length) * COFFEE_BOOKS.length;
      const distance = Math.abs(offset);
      const wrappedAcrossSeam =
        rig.lastOffset !== null && Math.abs(offset - rig.lastOffset) > COFFEE_BOOKS.length * 0.5;
      const focus = 1 - clamp(distance, 0, 1);
      const targetX = offset * SPACING;
      const targetY = SHELF_BOARD_TOP + rig.base.bottomOffset + focus * 0.12;
      const targetZ = 0.08 + focus * 0.24 - Math.min(distance, 2.8) * 0.08;
      const targetRotationY = -offset * 0.16 - 0.18;
      const targetScale = 1 + focus * 0.12;
      const speed = reducedMotion ? 1000 : 12;

      if (wrappedAcrossSeam) {
        rig.root.position.x = targetX;
        rig.opacity = 0;
      }
      rig.lastOffset = offset;

      rig.root.position.x = damp(rig.root.position.x, targetX, speed, delta);
      rig.root.position.y = damp(rig.root.position.y, targetY, speed, delta);
      rig.root.position.z = damp(rig.root.position.z, targetZ, speed, delta);
      rig.root.rotation.y = damp(rig.root.rotation.y, targetRotationY, speed, delta);
      const nextScale = damp(rig.root.scale.x, targetScale, speed, delta);
      rig.root.scale.setScalar(nextScale);

      const fadeProgress = clamp((distance - 2.35) / 0.72, 0, 1);
      const targetOpacity = 1 - smoothstep(fadeProgress);
      const nextOpacity = reducedMotion
        ? targetOpacity
        : damp(rig.opacity, targetOpacity, 18, delta);
      applyCupOpacity(rig, nextOpacity);

      const isHovered = hoveredIndex === index && mode === 'hero';
      const hoverPreview = isHovered && !reducedMotion;
      const hoverCupLift = hoverPreview ? 0.06 : 0;

      updateCupSteamAndAnatomy(rig, delta, elapsed, 0, hoverCupLift);

      const idle = reducedMotion ? 0 : Math.sin(elapsed * 0.78 + index * 0.9) * 0.014 * focus;
      rig.motion.position.y = damp(
        rig.motion.position.y,
        -rig.base.bottomOffset + idle + (hoverPreview ? 0.025 : 0),
        9,
        delta
      );
      rig.motion.rotation.x = damp(
        rig.motion.rotation.x,
        hoverPreview ? pointer.ndc.y * 0.05 : 0,
        10,
        delta
      );
      rig.motion.rotation.z = damp(
        rig.motion.rotation.z,
        hoverPreview ? -pointer.ndc.x * 0.045 : 0,
        10,
        delta
      );
    });
  }

  function updateTransition(delta: number, elapsed: number) {
    if (mode === 'opening' && activeCup) {
      transitionTime = Math.min(1, transitionTime + delta / DETAIL_TRANSITION_DURATION);
      applyOpeningPose(transitionTime);
      updateCupSteamAndAnatomy(activeCup, delta, elapsed, 0);
      if (transitionTime >= 1) finishOpening();
    } else if (mode === 'closing' && activeCup) {
      transitionTime = Math.min(1, transitionTime + delta / SHELF_TRANSITION_DURATION);
      applyClosingPose(transitionTime);
      updateCupSteamAndAnatomy(activeCup, delta, elapsed, 0);
      if (transitionTime >= 1) finishClosing();
    } else if (mode === 'hero') {
      shelfStage.position.y = damp(shelfStage.position.y, 0, 10, delta);
      shelfStage.position.z = damp(shelfStage.position.z, 0, 10, delta);
      camera.position.x = damp(camera.position.x, shelfCameraPosition.x, 8, delta);
      camera.position.y = damp(camera.position.y, shelfCameraPosition.y, 8, delta);
      camera.position.z = damp(camera.position.z, shelfCameraPosition.z, 8, delta);
      transitionCameraTarget.copy(shelfCameraTarget);
      currentViewOffsetX = 0;
      applyDetailViewOffset();
      camera.lookAt(shelfCameraTarget);
    }
  }

  function updateDust(elapsed: number) {
    if (reducedMotion) return;
    const dust = scene.getObjectByName('roastery-dust');
    if (dust) {
      dust.rotation.y = elapsed * 0.012;
      dust.position.y = Math.sin(elapsed * 0.17) * 0.025;
    }
  }

  function scheduleAfterSoftwareDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || suspended) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          softwareTimerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          softwareTimerId = window.setTimeout(cb, 80);
        }
      };
      softwareTimerId = window.setTimeout(poll, 5);
    } else {
      softwareTimerId = window.setTimeout(cb, 80);
    }
  }

  function requestFrame() {
    if (!rafId && !softwareTimerId && !suspended && !disposed) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function frame(time: number) {
    rafId = 0;
    softwareTimerId = 0;
    if (disposed || suspended) return;

    const delta = Math.min((time - lastTime) / 1000, 0.05);
    const elapsed = time / 1000;
    lastTime = time;

    if (pointerDirty) updateHover();
    updateShelfLayout(delta, elapsed);
    updateTransition(delta, elapsed);
    updateDust(elapsed);
    const themeIsMoving = updateTheme(delta);

    if (mode === 'detail' && activeCup) {
      if (cameraPresetActive) {
        camera.position.x = damp(camera.position.x, cameraPresetPosition.x, 7.5, delta);
        camera.position.y = damp(camera.position.y, cameraPresetPosition.y, 7.5, delta);
        camera.position.z = damp(camera.position.z, cameraPresetPosition.z, 7.5, delta);
        controls.target.x = damp(controls.target.x, cameraPresetTarget.x, 7.5, delta);
        controls.target.y = damp(controls.target.y, cameraPresetTarget.y, 7.5, delta);
        controls.target.z = damp(controls.target.z, cameraPresetTarget.z, 7.5, delta);
        if (
          camera.position.distanceTo(cameraPresetPosition) < 0.01 &&
          controls.target.distanceTo(cameraPresetTarget) < 0.01
        ) {
          camera.position.copy(cameraPresetPosition);
          controls.target.copy(cameraPresetTarget);
          cameraPresetActive = false;
        }
      }
      controls.update();

      // Gentle breathing turn + hover cue in detail mode
      const targetExplode = anatomyOpen ? 1 : detailCupHovered && !reducedMotion ? 0.14 : 0;
      updateCupSteamAndAnatomy(activeCup, delta, elapsed, targetExplode);
    }

    renderer.render(scene, camera);

    const shelfMoving = Math.abs(position - targetPosition) > 0.0005 || wheelIdle > 0;
    const shouldContinue =
      !reducedMotion ||
      mode === 'opening' ||
      mode === 'closing' ||
      cameraPresetActive ||
      shelfMoving ||
      themeIsMoving;

    if (shouldContinue && !suspended && !disposed) {
      if (isSoftwareGl) {
        scheduleAfterSoftwareDraw(() => {
          softwareTimerId = 0;
          requestFrame();
        });
      } else {
        requestFrame();
      }
    }
  }

  // Event Handlers
  function onPointerMove(event: PointerEvent) {
    setPointerFromEvent(event);
    requestFrame();
  }

  function onPointerLeave() {
    pointer.ndc.set(3, 3);
    pointerDirty = false;
    detailCupHovered = false;
    setHovered(-1);
    setCursorState('default');
  }

  function onDetailPointerDown(event: PointerEvent) {
    if (mode !== 'detail' || event.button !== 0 || event.isPrimary === false) return;
    setPointerFromEvent(event);
    detailPress.allowClick = false;
    if (!activeCupAtPointer()) return;
    detailPress.active = true;
    detailPress.pointerId = event.pointerId;
    detailPress.startX = event.clientX;
    detailPress.startY = event.clientY;
    detailPress.moved = false;
  }

  function onDetailPointerMove(event: PointerEvent) {
    if (!detailPress.active || event.pointerId !== detailPress.pointerId) return;
    if (Math.hypot(event.clientX - detailPress.startX, event.clientY - detailPress.startY) > 10) {
      detailPress.moved = true;
    }
  }

  function onDetailPointerEnd(event: PointerEvent) {
    if (!detailPress.active || event.pointerId !== detailPress.pointerId) return;
    detailPress.allowClick = event.type === 'pointerup' && !detailPress.moved;
    detailPress.active = false;
    detailPress.pointerId = null;
  }

  function onCanvasClick(event: MouseEvent) {
    if (mode === 'detail' && event.button === 0) {
      if (!detailPress.allowClick) return;
      detailPress.allowClick = false;
      setPointerFromEvent(event);
      if (!activeCupAtPointer()) return;
      event.preventDefault();
      setAnatomyOpen(!anatomyOpen, true);
      return;
    }
    if (mode !== 'hero' || event.button !== 0) return;
    setPointerFromEvent(event);
    const clickedIndex = cupIndexAtPointer();
    if (clickedIndex < 0) return;
    event.preventDefault();
    selectCup(clickedIndex);
    openDetail();
  }

  function onWheel(event: WheelEvent) {
    if (mode !== 'hero') return;
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    targetPosition += clamp(delta * 0.0022, -0.72, 0.72);
    wheelIdle = 0.14;
    requestFrame();
  }

  function resize() {
    if (!renderer || !camera) return;
    viewWidth = window.innerWidth;
    viewHeight = window.innerHeight;
    configureResponsiveTargets();
    renderer.setSize(viewWidth, viewHeight, false);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, viewWidth < 820 ? 1.5 : 2)
    );
    camera.aspect = viewWidth / viewHeight;
    camera.updateProjectionMatrix();

    if (mode === 'hero') {
      camera.position.copy(shelfCameraPosition);
      transitionCameraTarget.copy(shelfCameraTarget);
      currentViewOffsetX = 0;
      applyDetailViewOffset();
      camera.lookAt(shelfCameraTarget);
    } else if (mode === 'detail' && activeCup) {
      activeCup.root.position.copy(inspectPosition);
      activeCup.root.scale.setScalar(getInspectScale());
      transitionCameraTarget.copy(inspectCameraTarget);
      currentViewOffsetX = detailViewOffsetX;
      applyDetailViewOffset();
      applyCameraPresetForStep(currentViewStep);
    }
    requestFrame();
  }

  function onVisibilityChange() {
    suspended = document.hidden;
    if (!suspended) {
      lastTime = performance.now();
      requestFrame();
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (softwareTimerId) {
        clearTimeout(softwareTimerId);
        softwareTimerId = 0;
      }
    }
  }

  function onReducedMotionChange(event: MediaQueryListEvent) {
    reducedMotion = event.matches;
    if (controls) controls.enableDamping = !reducedMotion && !isSoftwareGl;
    if (reducedMotion) {
      position = targetPosition;
    }
    requestFrame();
  }

  function handleContextLost(event: Event) {
    event.preventDefault();
    suspended = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (softwareTimerId) clearTimeout(softwareTimerId);
    rafId = 0;
    softwareTimerId = 0;
    callbacks.onFallback(
      'The 3D bar view paused after losing its graphics context. The complete coffee tasting menu remains available below; reload to restore inspection.'
    );
  }

  function dispose() {
    disposed = true;
    suspended = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (softwareTimerId) clearTimeout(softwareTimerId);
    rafId = 0;
    softwareTimerId = 0;

    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('click', onCanvasClick);
    canvas.removeEventListener('pointerdown', onDetailPointerDown, true);
    canvas.removeEventListener('pointermove', onDetailPointerMove, true);
    canvas.removeEventListener('pointerup', onDetailPointerEnd, true);
    canvas.removeEventListener('pointercancel', onDetailPointerEnd, true);
    wheelContainer.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.removeEventListener('change', onReducedMotionChange);

    controls?.dispose();
    scene?.traverse((object) => {
      if ((object as THREE.Mesh).geometry) {
        (object as THREE.Mesh).geometry.dispose();
      }
      const mat = (object as THREE.Mesh).material;
      if (mat) {
        const materials = Array.isArray(mat) ? mat : [mat];
        materials.forEach((material) => {
          Object.values(material).forEach((value) => {
            if (value && typeof value === 'object' && 'isTexture' in value) {
              (value as THREE.Texture).dispose();
            }
          });
          material.dispose();
        });
      }
    });
    environmentTarget?.dispose();
    renderer?.dispose();

    const rootStyle = document.documentElement.style;
    [
      '--paper',
      '--paper-deep',
      '--paper-pale',
      '--ink',
      '--ink-soft',
      '--walnut',
      '--walnut-deep',
      '--rule',
      '--accent',
    ].forEach((prop) => rootStyle.removeProperty(prop));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#1b1412');
  }

  // Initialization
  (async function init() {
    try {
      await Promise.all([
        document.fonts.load('500 64px "Cormorant Garamond"'),
        document.fonts.load('500 16px "Plus Jakarta Sans"'),
      ]);
    } catch {
      // System fallbacks remain usable offline
    }

    if (disposed) return;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacks.onFallback(
        'WebGL is unavailable in this browser. The complete coffee tasting menu remains readable below.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1b1412, 0.027);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    environmentTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = 0.85;
    pmremGenerator.dispose();

    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    shelfStage = new THREE.Group();
    shelfStage.name = 'continuous-bar-stage';
    scene.add(shelfStage);

    configureResponsiveTargets();
    camera.position.copy(shelfCameraPosition);
    camera.lookAt(shelfCameraTarget);

    controls = new OrbitControls(camera, canvas);
    controls.enabled = false;
    controls.enableDamping = !reducedMotion && !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.5;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.copy(shelfCameraTarget);
    controls.addEventListener('change', requestFrame);
    // Cancel scripted camera preset immediately when user drags manually
    controls.addEventListener('start', () => {
      cameraPresetActive = false;
    });

    const walnutMap = makeWalnutTexture(renderer, 7, 1.65);
    const darkWalnutMap = walnutMap.clone();
    darkWalnutMap.needsUpdate = true;

    const shared: SharedCupAssets = {
      box: new THREE.BoxGeometry(1, 1, 1),
      plane: new THREE.PlaneGeometry(1, 1),
      walnut: new THREE.MeshStandardMaterial({
        color: 0x4a2b1d,
        map: walnutMap,
        roughness: 0.56,
        metalness: 0,
      }),
      walnutDark: new THREE.MeshStandardMaterial({
        color: 0x2a170f,
        map: darkWalnutMap,
        roughness: 0.68,
        metalness: 0,
      }),
      contactShadowTexture: makeContactShadowTexture(renderer),
      steamTexture: makeSteamWispTexture(renderer),
    };

    // Room & Walnut Coffee Bar Shelf
    const floor = new THREE.Mesh(
      shared.plane,
      new THREE.MeshStandardMaterial({ color: 0x120d0c, roughness: 0.92, metalness: 0 })
    );
    floor.name = 'bar-floor';
    floor.receiveShadow = true;
    floor.scale.set(30, 20, 1);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.y = -0.02;
    scene.add(floor);

    const back = new THREE.Mesh(
      shared.plane,
      new THREE.MeshStandardMaterial({ color: 0x1b1412, roughness: 1, metalness: 0 })
    );
    back.name = 'bar-backdrop';
    back.receiveShadow = true;
    back.scale.set(28, 14, 1);
    back.position.set(0, 5.5, -3.3);
    scene.add(back);

    const shelf = new THREE.Mesh(shared.box, shared.walnut);
    shelf.name = 'walnut-bar-counter';
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    shelf.scale.set(17, 0.28, 1.48);
    shelf.position.set(0, 0.33, 0.04);
    shelfStage.add(shelf);

    const shelfLip = new THREE.Mesh(shared.box, shared.walnutDark);
    shelfLip.name = 'walnut-bar-lip';
    shelfLip.castShadow = true;
    shelfLip.receiveShadow = true;
    shelfLip.scale.set(17.05, 0.075, 1.54);
    shelfLip.position.set(0, 0.205, 0.08);
    shelfStage.add(shelfLip);

    const backRail = new THREE.Mesh(shared.box, shared.walnut);
    backRail.name = 'walnut-back-rail';
    backRail.castShadow = true;
    backRail.receiveShadow = true;
    backRail.scale.set(17, 0.17, 0.2);
    backRail.position.set(0, 0.66, -0.68);
    shelfStage.add(backRail);

    [-7.65, 7.65].forEach((x, idx) => {
      const upright = new THREE.Mesh(shared.box, shared.walnutDark);
      upright.name = `bar-upright-${idx}`;
      upright.castShadow = true;
      upright.receiveShadow = true;
      upright.scale.set(0.2, 3.8, 0.72);
      upright.position.set(x, 2.05, -0.35);
      shelfStage.add(upright);
    });

    const shadowStrip = new THREE.Mesh(
      shared.plane,
      new THREE.MeshBasicMaterial({
        color: 0x1d0f0a,
        alphaMap: shared.contactShadowTexture,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    shadowStrip.name = 'bar-contact-shadow';
    shadowStrip.scale.set(16, 1.15, 1);
    shadowStrip.rotation.x = -Math.PI * 0.5;
    shadowStrip.position.set(0, 0.476, 0.08);
    shelfStage.add(shadowStrip);

    roomMaterials.floor = floor.material as THREE.MeshStandardMaterial;
    roomMaterials.wall = back.material as THREE.MeshStandardMaterial;
    roomMaterials.shelf = shared.walnut;
    roomMaterials.shelfDark = shared.walnutDark;
    roomMaterials.shadow = shadowStrip.material as THREE.MeshBasicMaterial;

    // Studio Lighting Rig calibrated for glazed ceramics, glass & crema specular highlights
    roomLights.hemisphere = new THREE.HemisphereLight(0xf4e8d8, 0x3e2217, 0.6);
    scene.add(roomLights.hemisphere);

    const key = new THREE.DirectionalLight(0xf7d5b0, 1.48);
    key.name = 'shadow-key';
    key.position.set(-4.4, 7.8, 5.6);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -1.5;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    key.shadow.bias = -0.00018;
    key.shadow.normalBias = 0.018;
    key.shadow.radius = 3.5;
    scene.add(key);
    roomLights.key = key;

    const fill = new THREE.DirectionalLight(0xa68b7a, 0.34);
    fill.name = 'cool-fill';
    fill.position.set(5.5, 3.8, 4.2);
    scene.add(fill);
    roomLights.fill = fill;

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softKey = new THREE.RectAreaLight(0xf7d5b0, 5.2, 4.8, 5.2);
      softKey.position.set(-3.2, 5.5, 4.6);
      softKey.lookAt(0, 1.1, 0);
      scene.add(softKey);
      roomLights.softKey = softKey;

      const rim = new THREE.RectAreaLight(0xd4844a, 3.8, 1.8, 4.6);
      rim.position.set(3.8, 3.6, -2.2);
      rim.lookAt(-0.2, 1.15, 0);
      scene.add(rim);
      roomLights.rim = rim;

      const backFill = new THREE.RectAreaLight(0xa68b7a, 2.8, 3.8, 4.6);
      backFill.position.set(-1.8, 3.0, -4.5);
      backFill.lookAt(-0.1, 1.15, 0);
      scene.add(backFill);
      roomLights.backFill = backFill;

      const sideRake = new THREE.RectAreaLight(0xf7d5b0, 2.2, 1.0, 4.4);
      sideRake.position.set(-4.6, 3.4, 1.2);
      sideRake.lookAt(-0.4, 1.15, 0);
      scene.add(sideRake);
      roomLights.sideRake = sideRake;

      const topRake = new THREE.RectAreaLight(0xfff7e7, 2.6, 2.4, 2.4);
      topRake.position.set(0.4, 5.2, 1.2);
      topRake.lookAt(0, 1.0, 0);
      scene.add(topRake);
      roomLights.topRake = topRake;
    } else {
      const softKeyFallback = new THREE.DirectionalLight(0xf7d5b0, 0.75);
      softKeyFallback.position.set(-3.2, 5.5, 4.6);
      scene.add(softKeyFallback);
      roomLights.softKey = softKeyFallback;

      const rimFallback = new THREE.DirectionalLight(0xd4844a, 0.62);
      rimFallback.position.set(3.8, 3.6, -2.2);
      scene.add(rimFallback);
      roomLights.rim = rimFallback;

      const backFillFallback = new THREE.DirectionalLight(0xa68b7a, 0.45);
      backFillFallback.position.set(-1.8, 3.0, -4.5);
      scene.add(backFillFallback);
      roomLights.backFill = backFillFallback;
    }

    // Subtle Floating Roastery Dust Motes
    const dustCount = 90;
    const dustPositions = new Float32Array(dustCount * 3);
    const random = seededRandom(20261204);
    for (let i = 0; i < dustCount; i += 1) {
      dustPositions[i * 3] = (random() - 0.5) * 14;
      dustPositions[i * 3 + 1] = 0.7 + random() * 4.5;
      dustPositions[i * 3 + 2] = -1.7 + random() * 4;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xd4b589,
      size: 0.014,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    dust.name = 'roastery-dust';
    scene.add(dust);

    // Build All Seven Coffee Cups
    cupRigs = COFFEE_BOOKS.map((book, index) => {
      const rig = createCupRig(renderer, shared, book, index, hitTargets, isSoftwareGl);
      shelfStage.add(rig.root);
      return rig;
    });

    updateSelection(0, true);
    cupRigs.forEach((rig, idx) => snapRigToShelfSlot(rig, idx));
    resize();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Attach Interaction Listeners
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('pointerdown', onDetailPointerDown, { capture: true });
    canvas.addEventListener('pointermove', onDetailPointerMove, { capture: true });
    canvas.addEventListener('pointerup', onDetailPointerEnd, { capture: true });
    canvas.addEventListener('pointercancel', onDetailPointerEnd, { capture: true });
    wheelContainer.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', handleContextLost);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);

    renderer.render(scene, camera);
    callbacks.onReady();
    requestFrame();
  })().catch(() => {
    callbacks.onFallback(
      'The interactive coffee bar could not be prepared. The complete tasting catalog remains available.'
    );
  });

  return {
    navigate,
    selectCup,
    openDetail,
    closeDetail,
    setAnatomyOpen: (open: boolean) => setAnatomyOpen(open, true),
    stepView,
    resetView,
    dispose,
  };
}
