/**
 * Cargo Master 3D - Three.js Engine & Physics Simulation
 * Handles 3D rendering, procedural truck & terrain generation,
 * crane magnet loading phase, and vehicle cargo transport physics.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { sound } from './audio';
import { DriverPlugin, DrivingInputs, EngineCC, GameMode, KartItem, KartItemType, LevelConfig, RaceProgress, RaceStandingEntry, TruckConfig, WeatherState } from './types';
import { ENGINE_CLASSES } from './licenses';
import { WEATHER_PRESETS } from './weather';
import { KART_ITEMS, getRandomKartItem } from './items';
import { DEFAULT_PLUGINS } from './plugins';
import { buildRiiStudioCharacterMesh, getRiiModelById } from './RiiStudioLoader';

export interface Game3DCallbacks {
  onDistanceChange: (currentDist: number, totalDist: number) => void;
  onSpeedChange: (speedKmh: number) => void;
  onWeatherChange?: (weather: WeatherState) => void;
  onRaceProgressChange?: (progress: RaceProgress) => void;
  onLevelComplete: (stats: { timeSec: number; position: number; score: number; standings?: RaceStandingEntry[] }) => void;
  onGameOver: (reason: string) => void;
}

export class CargoGame3D {
  private container: HTMLDivElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean = false;
  private animFrameId: number = 0;
  private isDestroyed: boolean = false;

  // Game Phase & Config
  private phase: 'DRIVING' | 'PAUSED' | 'ENDED' = 'DRIVING';
  private level!: LevelConfig;
  private truckConfig!: TruckConfig;
  private driverPlugin!: DriverPlugin;
  private engineCC: EngineCC = '150cc';
  private gameMode: GameMode = 'grand_prix';
  private callbacks: Game3DCallbacks;

  // Scene Objects
  private truckGroup!: THREE.Group;
  private truckBodyMesh!: THREE.Mesh;
  private wheels: THREE.Mesh[] = [];
  private frontWheelGroups: THREE.Group[] = [];
  private steeringWheelSpin?: THREE.Group;
  private finishBanner!: THREE.Group;
  private peerTruckGroup?: THREE.Group; // For USB Multiplayer

  // Tire Smoke & Drift Particle System (Shared Geometry Pool for 60fps zero-GC)
  private smokeGroup!: THREE.Group;
  private boostFireGroup!: THREE.Group;
  private smokeGeo: THREE.SphereGeometry = new THREE.SphereGeometry(0.34, 6, 5);
  private smokeParticles: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; active: boolean; life: number; maxLife: number; vx: number; vy: number; vz: number }[] = [];

  // Timing & HUD Callback Throttling (keeps WebGL at 60fps while React HUD stays ~15fps)
  private lastFrameTimeMs: number = 0;
  private lastHudSyncTimeMs: number = 0;
  private lastProgressSyncTimeMs: number = 0;
  private lastEmittedDist: number = -1;
  private lastEmittedSpeed: number = -1;
  private lastEmittedItemType: string = '';
  private lastEmittedLap: number = -1;
  private lastEmittedPos: number = -1;
  private lastEmittedSparks: string = 'none';

  // Reusable Scratch Vectors (zero per-frame heap allocations)
  private readonly _yAxis = new THREE.Vector3(0, 1, 0);
  private readonly _moveVec = new THREE.Vector3();
  private readonly _camOffset = new THREE.Vector3();
  private readonly _camTarget = new THREE.Vector3();
  private readonly _camLookAt = new THREE.Vector3();
  private readonly _tmpSmokePos = new THREE.Vector3();

  // Vehicle Dynamics
  private speed: number = 0; // m/s
  private maxSpeed: number = 26; // m/s
  private steeringAngle: number = 0; // radians
  private distanceTraveled: number = 0; // meters
  private startTime: number = Date.now();
  private isAccelerating: boolean = false;

  // Multi-Touch Inputs
  private drivingInputs: DrivingInputs = {
    accelerate: 0,
    brake: 0,
    steering: 0,
    horn: false,
    winch: false,
    handbrake: false,
    drift: false,
    useItem: false,
  };

  // Environment, Track Floor Hitbox & Vertical Physics
  private terrainMesh!: THREE.Mesh;
  private roadMesh!: THREE.Mesh;
  private roadMat!: THREE.MeshPhysicalMaterial;
  private floorColliders: THREE.Object3D[] = [];
  private jumpRamps: { x: number; y: number; z: number; boosted?: boolean }[] = [];
  private pathNodes: THREE.Vector3[] = [];
  private trackStartZ: number = -70;
  private trackEndZ: number = 700;
  private readonly floorRaycaster = new THREE.Raycaster();
  private readonly _rayOrigin = new THREE.Vector3();
  private readonly _downDir = new THREE.Vector3(0, -1, 0);
  private verticalVel: number = 0;
  private isGrounded: boolean = true;

  // RTX Rendering Pipeline (Clearcoat PBR, HDR Env Map, Headlights & UnrealBloom)
  private rtxEnabled: boolean = true;
  private composer?: EffectComposer;
  private bloomPass?: UnrealBloomPass;
  private rtxEnvTexture?: THREE.Texture;
  private standardEnvTexture?: THREE.Texture;
  private keyLight!: THREE.DirectionalLight;
  private headlightSpot?: THREE.SpotLight;
  private underglowLight?: THREE.PointLight;
  private rtxMaterials: THREE.MeshPhysicalMaterial[] = [];
  private rtxRoadRoughnessTex?: THREE.CanvasTexture;

  // Weather System
  private weather: WeatherState = WEATHER_PRESETS.sunny;
  private weatherParticles?: THREE.Points;

  // Mario Kart Race & Item Engine
  private itemBoxes: THREE.Group[] = [];
  private activeItemsOnTrack: {
    mesh: THREE.Object3D;
    type: KartItemType;
    pos: THREE.Vector3;
    graceTimer?: number;
    owner?: 'player' | 'ai' | 'track';
  }[] = [];
  private fakeBoxTexture?: THREE.Texture;
  private rainbowBoxTexture?: THREE.Texture;
  private collidables: {
    x: number;
    y: number;
    z: number;
    radius: number;
    kind: 'crate' | 'cone' | 'boulder' | 'pole';
    mesh?: THREE.Object3D;
    knocked?: boolean;
    vx?: number;
    vy?: number;
    vz?: number;
  }[] = [];
  private aiRivals: {
    id: string;
    characterId: string;
    color: string;
    group: THREE.Group;
    speed: number;
    progressZ: number;
    lateralOffset: number;
    lateralVel: number;
    spinoutTimer: number;
    driverName: string;
    mesh: THREE.Mesh;
    balloonsLeft: number;
    balloonMeshes: THREE.Mesh[];
  }[] = [];
  private lastStandings: RaceStandingEntry[] = [];
  private bumpCooldown: number = 0;
  private lateralBumpVel: number = 0;
  private currentItem: KartItem | null = null;
  private currentLap: number = 1;
  private totalLaps: number = 3;
  private racePosition: number = 1;
  private driftTime: number = 0;
  private driftSparks: 'none' | 'blue' | 'orange' = 'none';
  private wasDrifting: boolean = false;
  private boostTimer: number = 0;
  private starTimer: number = 0;
  private spinoutTimer: number = 0;
  private isShrunk: boolean = false;

  // Checkpoints, Time Trial Mushrooms & Balloon Battle State
  private checkpointGates: { z: number; passed: boolean; bannerMat: THREE.MeshStandardMaterial }[] = [];
  private checkpointsPassed: number = 0;
  private mushroomsLeft: number = 0;
  private playerBalloons: THREE.Mesh[] = [];
  private playerBalloonsLeft: number = 3;
  private battleScore: number = 0;
  private battleTimerSec: number = 75;

  constructor(
    container: HTMLDivElement,
    level: LevelConfig,
    truckConfig: TruckConfig,
    driverPlugin: DriverPlugin,
    callbacks: Game3DCallbacks,
    isMultiplayer: boolean = false,
    initialWeather?: WeatherState,
    engineCC: EngineCC = '150cc',
    gameMode: GameMode = 'grand_prix',
    rtxEnabled: boolean = true
  ) {
    this.container = container;
    this.level = level;
    this.truckConfig = truckConfig;
    this.driverPlugin = driverPlugin;
    this.callbacks = callbacks;
    this.engineCC = engineCC;
    this.gameMode = gameMode;
    this.rtxEnabled = rtxEnabled;
    this.weather = initialWeather || (level.terrainType === 'mud' ? WEATHER_PRESETS.rain : level.terrainType === 'desert' ? WEATHER_PRESETS.sandstorm : WEATHER_PRESETS.sunny);

    this.initRenderer();
    this.initScene();
    this.buildTerrain();
    this.buildCheckpointGates();
    this.buildWeatherSystem();
    this.buildTruck();
    this.buildFinishLine();
    this.buildItemBoxes();
    this.buildAIRivals();
    this.initPostProcessing();
    this.applyRTXSettings();

    if (this.gameMode === 'time_trial') {
      this.mushroomsLeft = 3;
      this.currentItem = KART_ITEMS.mushroom;
    }

    if (this.callbacks.onWeatherChange) {
      this.callbacks.onWeatherChange(this.weather);
    }

    if (isMultiplayer) {
      this.buildPeerTruck();
    }

    this.onWindowResize = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.onWindowResize);

    this.startDrivingPhase();
    this.animate = this.animate.bind(this);
    this.startLoop();
  }

  /** Detect WebGL & Initialize Renderer following r160+ directives */
  private initRenderer() {
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.rtxEnabled ? 1.24 : 1.32;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.container.appendChild(this.renderer.domElement);
  }

  /** Build Procedural HDR RTX Reflection Environment (Sky Sun, Horizon Glow & Neon Strip Rig) */
  private buildRTXEnvScene(): THREE.Scene {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(this.level.terrainType === 'city' ? 0x0f172a : 0x38bdf8);

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(28, 16, 12),
      new THREE.MeshBasicMaterial({
        color: this.level.terrainType === 'city' ? 0x1e1b4b : 0x7dd3fc,
        side: THREE.BackSide,
      })
    );
    envScene.add(skyDome);

    // Bright HDR Sun Disc & Warm Horizon Glow
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(3.5, 12, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.8, 2.8) })
    );
    sunOrb.position.set(12, 16, -10);
    envScene.add(sunOrb);

    const horizonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.4, 0.95), side: THREE.DoubleSide });
    const horizonRing = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 3.5, 24, 1, true), horizonMat);
    horizonRing.position.y = 1.5;
    envScene.add(horizonRing);

    // Studio & Stadium Specular Light Strips for Crisp Car Clearcoat Reflections
    const stripGeo = new THREE.PlaneGeometry(18, 2.2);
    const stripTop = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 3.8), side: THREE.DoubleSide }));
    stripTop.position.set(0, 14, 0);
    stripTop.rotation.x = Math.PI / 2;
    const stripCyan = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.5, 3.5), side: THREE.DoubleSide }));
    stripCyan.position.set(-14, 6, 4);
    stripCyan.lookAt(0, 0, 0);
    const stripAmber = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.8, 0.4), side: THREE.DoubleSide }));
    stripAmber.position.set(14, 6, 4);
    stripAmber.lookAt(0, 0, 0);
    envScene.add(stripTop, stripCyan, stripAmber);

    return envScene;
  }

  /** Initialize Scene, Camera, RTX Environment & Lighting */
  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.level.colorTheme.sky);
    this.scene.fog = new THREE.FogExp2(this.level.colorTheme.sky, 0.011);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 450);
    this.camera.position.set(0, 6, -10);

    // Generate Standard RoomEnvironment & High-Contrast RTX Sky/Neon Environment Maps
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.standardEnvTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    const rtxEnvScene = this.buildRTXEnvScene();
    this.rtxEnvTexture = pmremGenerator.fromScene(rtxEnvScene, 0.02).texture;
    pmremGenerator.dispose();

    this.scene.environment = this.rtxEnabled ? this.rtxEnvTexture : this.standardEnvTexture;

    // Warm Sun Key Light (Shadow Map scales cleanly for RTX ON/OFF)
    this.keyLight = new THREE.DirectionalLight(0xfff5ea, 2.9);
    this.keyLight.position.set(35, 55, -25);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (this.keyLight.castShadow) {
      const mapSize = this.rtxEnabled ? 2048 : 1024;
      this.keyLight.shadow.mapSize.width = mapSize;
      this.keyLight.shadow.mapSize.height = mapSize;
      this.keyLight.shadow.camera.near = 0.5;
      this.keyLight.shadow.camera.far = 160;
      const d = 38;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.keyLight);

    // Sun Flare Disc Visual in Sky
    const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 12), sunDiscMat);
    sunDisc.position.set(120, 180, -180);
    this.scene.add(sunDisc);

    // Cool Sky Fill Light
    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x334155, 1.35);
    this.scene.add(hemiLight);

    // Pre-allocated Tire Smoke & Spark Particle Pool (48 meshes, zero runtime GC)
    this.smokeGroup = new THREE.Group();
    this.scene.add(this.smokeGroup);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.45,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.visible = false;
      this.smokeGroup.add(mesh);
      this.smokeParticles.push({
        mesh,
        mat,
        active: false,
        life: 0,
        maxLife: 0.5,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
  }

  /** Helper: Generate Procedural Mario Kart Asphalt Road Texture with Red/White Checkered Kerbs */
  private createAsphaltTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (this.level.terrainType === 'mall') {
        // 1. Sleek Mall Terrazzo Tile Concourse Floor
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 0, 512, 512);

        const tileSize = 64;
        for (let tx = 0; tx < 512; tx += tileSize) {
          for (let ty = 0; ty < 512; ty += tileSize) {
            const alt = ((tx / tileSize) + (ty / tileSize)) % 2 === 0;
            ctx.fillStyle = alt ? '#f8fafc' : '#e2e8f0';
            ctx.fillRect(tx, ty, tileSize - 2, tileSize - 2);
          }
        }

        // Coral & Cyan Mall Racing Kerbs
        const kerbWidth = 40;
        const stripeHeight = 64;
        for (let y = 0; y < 512; y += stripeHeight) {
          const isCoral = Math.floor(y / stripeHeight) % 2 === 0;
          ctx.fillStyle = isCoral ? '#f43f5e' : '#06b6d4';
          ctx.fillRect(0, y, kerbWidth, stripeHeight);
          ctx.fillRect(512 - kerbWidth, y, kerbWidth, stripeHeight);
        }

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(kerbWidth, 0, 6, 512);
        ctx.fillRect(512 - kerbWidth - 6, 0, 6, 512);

        // Center Golden Mall Guide Stripe
        ctx.fillStyle = '#f59e0b';
        for (let y = 0; y < 512; y += 64) {
          ctx.fillRect(250, y + 10, 5, 40);
          ctx.fillRect(257, y + 10, 5, 40);
        }
      } else {
        // 1. Asphalt Background
        ctx.fillStyle =
          this.level.terrainType === 'mud'
            ? '#3d2314'
            : this.level.terrainType === 'desert'
            ? '#6b4c27'
            : '#293241';
        ctx.fillRect(0, 0, 512, 512);

        // Noise grain
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        for (let i = 0; i < 3000; i++) {
          const x = Math.random() * 512;
          const y = Math.random() * 512;
          ctx.fillRect(x, y, 2, 2);
        }

        // 2. Red and White Mario Kart Checkered Kerbs (Left & Right Edges)
        const kerbWidth = 40;
        const stripeHeight = 64;
        for (let y = 0; y < 512; y += stripeHeight) {
          const isRed = Math.floor(y / stripeHeight) % 2 === 0;
          ctx.fillStyle = isRed ? '#ef4444' : '#ffffff';
          // Left kerb
          ctx.fillRect(0, y, kerbWidth, stripeHeight);
          // Right kerb
          ctx.fillRect(512 - kerbWidth, y, kerbWidth, stripeHeight);
        }

        // Inner White Boundary Lines
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(kerbWidth, 0, 8, 512);
        ctx.fillRect(512 - kerbWidth - 8, 0, 8, 512);

        // 3. Center Double Yellow Dash Lines
        ctx.fillStyle = '#f59e0b';
        for (let y = 0; y < 512; y += 64) {
          ctx.fillRect(250, y + 10, 5, 40);
          ctx.fillRect(257, y + 10, 5, 40);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 22);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  /** Helper: Generate Procedural Road Wetness / Clearcoat Roughness Map for RTX Reflections */
  private createRoadRoughnessTexture(): THREE.CanvasTexture {
    if (this.rtxRoadRoughnessTex) return this.rtxRoadRoughnessTex;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const isMall = this.level.terrainType === 'mall';
      const isWet = this.weather.type === 'rain' || this.level.terrainType === 'mud';
      ctx.fillStyle = isMall ? '#2a2a2a' : isWet ? '#424242' : '#787878';
      ctx.fillRect(0, 0, 256, 256);

      // Polished gloss puddles & tire-groove reflections
      for (let i = 0; i < 42; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 12 + Math.random() * 28;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, isWet || isMall ? '#0d0d0d' : '#303030');
        g.addColorStop(1, 'rgba(120,120,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 24);
    this.rtxRoadRoughnessTex = tex;
    return tex;
  }

  /** Helper: Generate Speed Boost Pad Texture */
  private createBoostPadTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 256, 256);

      // Neon Cyan / Yellow Arrows
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(128, 20);
      ctx.lineTo(220, 120);
      ctx.lineTo(170, 120);
      ctx.lineTo(170, 220);
      ctx.lineTo(86, 220);
      ctx.lineTo(86, 120);
      ctx.lineTo(36, 120);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(128, 60);
      ctx.lineTo(190, 130);
      ctx.lineTo(150, 130);
      ctx.lineTo(150, 200);
      ctx.lineTo(106, 200);
      ctx.lineTo(106, 130);
      ctx.lineTo(66, 130);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** Helper: Generate Checkered Finish Line Flag Texture */
  private createCheckeredTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const tileSize = 32;
      for (let x = 0; x < 256; x += tileSize) {
        for (let y = 0; y < 128; y += tileSize) {
          ctx.fillStyle = (x / tileSize + y / tileSize) % 2 === 0 ? '#000000' : '#ffffff';
          ctx.fillRect(x, y, tileSize, tileSize);
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** Build Procedural Offroad Path, Sculpted Terrain & Solid Track Floor Hitboxes */
  private buildTerrain() {
    this.trackStartZ = -70;
    this.trackEndZ = this.level.distanceMeters + 100;
    const pathSegments = 125;
    this.pathNodes = [];
    this.floorColliders = [];
    this.jumpRamps = [];

    // Compute starting X/Y anchor at z = 0 so the -70..0 starting grid aligns cleanly with z >= 0
    const computeCurveAtProgress = (progress: number): { x: number; y: number } => {
      const iFloat = progress * 100;
      let x = Math.sin(iFloat * 0.15) * 8 + Math.cos(iFloat * 0.08) * 5;
      let y = 0;

      if (this.level.terrainType === 'mall') {
        if (progress < 0.22) {
          x = Math.sin(progress * Math.PI * 2) * 3.5;
          y = 0;
        } else if (progress < 0.5) {
          const p = (progress - 0.22) / 0.28;
          x = Math.sin(p * Math.PI * 1.5) * 12;
          y = Math.sin(p * Math.PI) * 7.5;
        } else if (progress < 0.8) {
          const p = (progress - 0.5) / 0.3;
          x = -Math.sin(p * Math.PI * 2) * 14;
          y = Math.cos(p * Math.PI) * 2.5 + 2.5;
        } else {
          const p = (progress - 0.8) / 0.2;
          x = Math.sin(p * Math.PI) * 7 * (1 - p);
          y = 0;
        }
      } else {
        if (this.level.terrainType === 'mountain') {
          y = Math.sin(iFloat * 0.12) * 6 + Math.sin(iFloat * 0.3) * 2;
        } else if (this.level.terrainType === 'mud') {
          y = Math.sin(iFloat * 0.2) * 2.5;
        } else if (this.level.terrainType === 'desert') {
          y = Math.cos(iFloat * 0.1) * 4;
        }
      }
      if (ENGINE_CLASSES[this.engineCC].mirror) {
        x = -x;
      }
      return { x, y };
    };

    const startAnchor = computeCurveAtProgress(0);
    const totalSpan = this.trackEndZ - this.trackStartZ;

    for (let i = 0; i <= pathSegments; i++) {
      const z = this.trackStartZ + (i / pathSegments) * totalSpan;
      if (z <= 0) {
        this.pathNodes.push(new THREE.Vector3(startAnchor.x, startAnchor.y, z));
      } else {
        const progress = Math.min(1, z / this.trackEndZ);
        const pt = computeCurveAtProgress(progress);
        this.pathNodes.push(new THREE.Vector3(pt.x, pt.y, z));
      }
    }

    // Terrain Plane Geometry (extends from z = -70 to trackEndZ + 20, carved below every curved road node!)
    const terrainSpan = totalSpan + 20;
    const terrainGeo = new THREE.PlaneGeometry(140, terrainSpan, 84, 140);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(0, 0, this.trackStartZ + terrainSpan / 2);

    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const road = this.getPathNodeAtZ(z);
      const distToRoad = Math.abs(x - road.x);

      const hillWave = (Math.sin(x * 0.05) + Math.cos(z * 0.04)) * 3.8;
      if (distToRoad < 6.0) {
        // Carve terrain cleanly beneath the solid road deck so grass/ground NEVER pokes through curves
        posAttr.setY(i, road.y - 0.16);
      } else {
        const blend = THREE.MathUtils.smoothstep(distToRoad, 6.0, 18.0);
        posAttr.setY(i, THREE.MathUtils.lerp(road.y - 0.16, road.y + hillWave, blend));
      }
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.level.colorTheme.ground),
      roughness: 0.88,
      metalness: 0.06,
    });

    this.terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.terrainMesh.receiveShadow = !this.isSoftwareGl;
    this.scene.add(this.terrainMesh);

    // Build Solid 3D Track Floor Slab, Jump Ramps, Boost Pads & Roadside Scenery
    this.buildRoadDecorations(this.trackEndZ);
  }

  private buildRoadDecorations(totalLength: number) {
    this.collidables = [];

    // 1. Solid 3D Track Road Surface (Physical Material for RTX Wet/Marble Reflections + DoubleSide Floor Hitbox)
    const roadTex = this.createAsphaltTexture();
    const roadRoughTex = this.createRoadRoughnessTexture();
    this.roadMat = new THREE.MeshPhysicalMaterial({
      map: roadTex,
      roughnessMap: roadRoughTex,
      roughness: this.level.terrainType === 'mall' || this.weather.type === 'rain' ? 0.35 : 0.52,
      metalness: 0.08,
      clearcoat: this.rtxEnabled ? (this.level.terrainType === 'mall' || this.weather.type === 'rain' ? 0.95 : 0.55) : 0,
      clearcoatRoughness: 0.12,
      envMapIntensity: this.rtxEnabled ? 1.65 : 0.45,
      side: THREE.DoubleSide,
    });
    this.rtxMaterials.push(this.roadMat);

    const roadGeo = new THREE.BufferGeometry();
    const vertices: number[] = [];
    const uvs: number[] = [];
    const width = 5.4;
    const deckThickness = 0.55;

    for (let i = 0; i < this.pathNodes.length - 1; i++) {
      const curr = this.pathNodes[i];
      const next = this.pathNodes[i + 1];
      const uCurr = i / (this.pathNodes.length - 1);
      const uNext = (i + 1) / (this.pathNodes.length - 1);

      // Top Drivable Floor Hitbox Triangles
      vertices.push(
        curr.x - width, curr.y + 0.04, curr.z,
        curr.x + width, curr.y + 0.04, curr.z,
        next.x - width, next.y + 0.04, next.z,

        next.x - width, next.y + 0.04, next.z,
        curr.x + width, curr.y + 0.04, curr.z,
        next.x + width, next.y + 0.04, next.z
      );
      uvs.push(0, uCurr, 1, uCurr, 0, uNext, 0, uNext, 1, uCurr, 1, uNext);

      // Left Concrete Side Skirt (gives elevated bridges / hills solid thickness)
      vertices.push(
        curr.x - width, curr.y + 0.04, curr.z,
        next.x - width, next.y + 0.04, next.z,
        curr.x - width, curr.y - deckThickness, curr.z,

        curr.x - width, curr.y - deckThickness, curr.z,
        next.x - width, next.y + 0.04, next.z,
        next.x - width, next.y - deckThickness, next.z
      );
      uvs.push(0, uCurr, 0, uNext, 0.05, uCurr, 0.05, uCurr, 0, uNext, 0.05, uNext);

      // Right Concrete Side Skirt
      vertices.push(
        curr.x + width, curr.y + 0.04, curr.z,
        curr.x + width, curr.y - deckThickness, curr.z,
        next.x + width, next.y + 0.04, next.z,

        next.x + width, next.y + 0.04, next.z,
        curr.x + width, curr.y - deckThickness, curr.z,
        next.x + width, next.y - deckThickness, next.z
      );
      uvs.push(1, uCurr, 0.95, uCurr, 1, uNext, 1, uNext, 0.95, uCurr, 0.95, uNext);
    }
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.computeVertexNormals();
    this.roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
    this.roadMesh.receiveShadow = !this.isSoftwareGl;
    this.scene.add(this.roadMesh);
    this.floorColliders.push(this.roadMesh);

    // 1b. Starting Grid Checkered Strip at z = 0
    const startNode = this.getPathNodeAtZ(0);
    const startLineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 2.2),
      new THREE.MeshStandardMaterial({ map: this.createCheckeredTexture(), roughness: 0.35 })
    );
    startLineMesh.rotation.x = -Math.PI / 2;
    startLineMesh.position.set(startNode.x, startNode.y + 0.06, 1.5);
    this.scene.add(startLineMesh);

    // 1c. 3D Curved Track Jump Ramps (Real Raycastable Sloped Floor Hitboxes!)
    const rampDistances = [165, 345, 535, 735];
    const rampMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.45,
      clearcoat: 1.0,
    });
    this.rtxMaterials.push(rampMat);

    rampDistances.forEach((zDist) => {
      if (zDist > totalLength - 135) return;
      const road = this.getPathNodeAtZ(zDist);
      const rampGeo = new THREE.BoxGeometry(5.6, 0.35, 7.2);
      const rampMesh = new THREE.Mesh(rampGeo, rampMat);
      const turnYaw = Math.atan2(road.dx, Math.max(0.5, road.dz));
      rampMesh.position.set(road.x, road.y + 0.58, zDist);
      rampMesh.rotation.set(-0.22, turnYaw * 0.7, 0);
      rampMesh.castShadow = !this.isSoftwareGl;
      rampMesh.receiveShadow = !this.isSoftwareGl;
      this.scene.add(rampMesh);
      this.floorColliders.push(rampMesh);
      this.jumpRamps.push({ x: road.x, y: road.y + 0.6, z: zDist });
    });

    // 2. Mario Kart Speed Boost Pads on Track with Floating Gold Coins
    const boostPadTex = this.createBoostPadTexture();
    const boostPadMat = new THREE.MeshStandardMaterial({
      map: boostPadTex,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.15,
      roughness: 0.1,
    });

    const coinGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.12, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      metalness: 0.95,
      roughness: 0.08,
      clearcoat: 0.8,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0.55,
    });
    this.rtxMaterials.push(coinMat);

    const boostDistances = [80, 180, 280, 380, 500, 620, 740, 860, 980];
    boostDistances.forEach((zDist) => {
      if (zDist > totalLength - 130) return;
      const node = this.getPathNodeAtZ(zDist);

      const boostPadMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.2), boostPadMat);
      boostPadMesh.rotateX(-Math.PI / 2);
      boostPadMesh.position.set(node.x, node.y + 0.08, zDist);
      this.scene.add(boostPadMesh);
      this.activeItemsOnTrack.push({ mesh: boostPadMesh, type: 'mushroom', pos: boostPadMesh.position });

      // Floating Gold Coin above boost pad
      const coinMesh = new THREE.Mesh(coinGeo, coinMat);
      coinMesh.position.set(node.x, node.y + 1.6, zDist);
      this.scene.add(coinMesh);
    });

    // 3. Stadium Light Posts & Guard Rails along path
    const lightPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const railMat = new THREE.MeshStandardMaterial({
      color: this.level.terrainType === 'mall' ? 0x06b6d4 : 0xef4444,
      metalness: 0.6,
      roughness: 0.3,
    });

    for (let i = 0; i < this.pathNodes.length - 1; i += 4) {
      const node = this.pathNodes[i];
      if (!node) continue;

      // Stadium Light Post
      const poleGroup = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 6), lightPoleMat);
      pole.position.y = 3.0;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.8), lampMat);
      lamp.position.set(0, 6.0, 0);
      poleGroup.add(pole, lamp);

      const side = i % 8 === 0 ? 1 : -1;
      const poleX = node.x + side * 6.5;
      poleGroup.position.set(poleX, node.y, node.z);
      this.scene.add(poleGroup);
      this.collidables.push({
        x: poleX,
        y: node.y,
        z: node.z,
        radius: 0.45,
        kind: 'pole',
        mesh: poleGroup,
      });

      // Guard Rail Barrier
      const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 6.0), railMat);
      railLeft.position.set(node.x - 5.8, node.y + 0.4, node.z);
      const railRight = railLeft.clone();
      railRight.position.set(node.x + 5.8, node.y + 0.4, node.z);
      this.scene.add(railLeft, railRight);
    }

    // 3b. Mall Scenery: Colorful Shopfront Arches & Central Fountain Atrium
    if (this.level.terrainType === 'mall') {
      const storeColors = [0xf43f5e, 0x06b6d4, 0xf59e0b, 0x8b5cf6, 0x10b981];
      const mallArchDistances = [120, 260, 420, 580, 740];
      mallArchDistances.forEach((zDist, idx) => {
        if (zDist > totalLength - 50) return;
        const road = this.getPathNodeAtZ(zDist);
        const archColor = storeColors[idx % storeColors.length];
        const archMat = new THREE.MeshStandardMaterial({
          color: archColor,
          roughness: 0.25,
          metalness: 0.35,
        });
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: new THREE.Color(archColor),
          emissiveIntensity: 0.28,
          roughness: 0.1,
          metalness: 0.7,
        });

        const mallPortal = new THREE.Group();
        const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 7.5, 2.2), archMat);
        leftPillar.position.set(-7.0, 3.75, 0);
        const rightPillar = leftPillar.clone();
        rightPillar.position.set(7.0, 3.75, 0);
        const topAwning = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.5, 2.4), glassMat);
        topAwning.position.set(0, 7.2, 0);
        mallPortal.add(leftPillar, rightPillar, topAwning);

        mallPortal.position.set(road.x, road.y, zDist);
        this.scene.add(mallPortal);
      });

      // Central Mall Fountain Plaza beside early straightaway
      const fountainRoad = this.getPathNodeAtZ(110);
      const fountainGroup = new THREE.Group();
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.6, 0.9, 20),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
      );
      basin.position.y = 0.45;
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(3.7, 3.7, 0.95, 20),
        new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.35,
          roughness: 0.1,
        })
      );
      water.position.y = 0.46;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.9, 3.2, 12),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.2 })
      );
      spire.position.y = 2.0;
      fountainGroup.add(basin, water, spire);
      fountainGroup.position.set(fountainRoad.x - 11.5, fountainRoad.y, 110);
      this.scene.add(fountainGroup);
    }

    // 4. Interactive Track Obstacles (Traffic Cones, Crates & Boulders)
    const coneGeo = new THREE.ConeGeometry(0.55, 1.25, 10);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const coneStripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const crateGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
    const boulderGeo = new THREE.DodecahedronGeometry(1.05, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });

    const obstacleDistances = [95, 155, 215, 295, 365, 430, 540, 660, 790, 910];
    obstacleDistances.forEach((zDist, idx) => {
      if (zDist > totalLength - 35) return;
      const road = this.getPathNodeAtZ(zDist);
      const laneSide = idx % 2 === 0 ? -2.3 : 2.3;
      const ox = road.x + laneSide;

      if (idx % 3 === 0) {
        // Pair of Traffic Cones
        [-0.9, 0.9].forEach((offset) => {
          const coneGroup = new THREE.Group();
          const cone = new THREE.Mesh(coneGeo, coneMat);
          cone.position.y = 0.62;
          const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.25, 10), coneStripeMat);
          stripe.position.y = 0.65;
          coneGroup.add(cone, stripe);
          coneGroup.position.set(ox + offset, road.y, zDist);
          this.scene.add(coneGroup);
          this.collidables.push({
            x: ox + offset,
            y: road.y,
            z: zDist,
            radius: 0.55,
            kind: 'cone',
            mesh: coneGroup,
          });
        });
      } else if (idx % 3 === 1) {
        // Breakable Mario Kart Crate
        const crate = new THREE.Mesh(crateGeo, crateMat);
        crate.position.set(ox, road.y + 0.65, zDist);
        crate.castShadow = !this.isSoftwareGl;
        this.scene.add(crate);
        this.collidables.push({
          x: ox,
          y: road.y,
          z: zDist,
          radius: 0.78,
          kind: 'crate',
          mesh: crate,
        });
      } else {
        // Solid Track Boulder
        const rock = new THREE.Mesh(boulderGeo, boulderMat);
        rock.position.set(ox, road.y + 0.7, zDist);
        rock.castShadow = !this.isSoftwareGl;
        this.scene.add(rock);
        this.collidables.push({
          x: ox,
          y: road.y,
          z: zDist,
          radius: 1.0,
          kind: 'boulder',
          mesh: rock,
        });
      }
    });

    // 5. Low-Poly Pine/Palm Trees & Boulders along roadside
    const isMall = this.level.terrainType === 'mall';
    const treeGeo = isMall ? new THREE.CylinderGeometry(2.6, 0.35, 1.3, 6) : new THREE.ConeGeometry(2.0, 5.0, 7);
    const trunkGeo = isMall ? new THREE.CylinderGeometry(0.28, 0.42, 4.6, 6) : new THREE.CylinderGeometry(0.35, 0.45, 1.8, 6);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: this.weather.type === 'snow' ? 0xf8fafc : this.level.terrainType === 'desert' ? 0xd97706 : isMall ? 0x10b981 : 0x16a34a,
      roughness: 0.7,
      metalness: 0.1,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const planterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    for (let i = 0; i < 55; i++) {
      const z = Math.random() * totalLength;
      const side = Math.random() > 0.5 ? 1 : -1;
      const road = this.getPathNodeAtZ(z);
      const x = road.x + (Math.random() * 11 + 8.2) * side;

      const treeGroup = new THREE.Group();
      const foliage = new THREE.Mesh(treeGeo, foliageMat);
      foliage.position.y = isMall ? 4.8 : 3.2;
      foliage.castShadow = !this.isSoftwareGl;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = isMall ? 2.3 : 0.9;
      treeGroup.add(trunk, foliage);

      if (isMall) {
        const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.7, 8), planterMat);
        planter.position.y = 0.35;
        treeGroup.add(planter);
      }

      const terrainY = this.getTerrainHeightAt(x, z);
      treeGroup.position.set(x, terrainY, z);
      const scale = 0.8 + Math.random() * 0.8;
      treeGroup.scale.set(scale, scale, scale);
      this.scene.add(treeGroup);
    }
  }

  /** Helper: Create RTX Clearcoat + Hubert Toon Shader Material */
  private createHubertMaterial(
    color: THREE.ColorRepresentation,
    roughness: number = 0.18,
    metalness: number = 0.5,
    map?: THREE.Texture | null
  ): THREE.MeshPhysicalMaterial {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      clearcoat: this.rtxEnabled ? 1.0 : 0.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: this.rtxEnabled ? 1.75 : 0.75,
      map: map || null,
    });
    this.rtxMaterials.push(mat);

    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        // === Hubert Toon/Cel Shader Filter ===
        vec3 worldNormal = normalize(vNormal);
        vec3 cameraDir = normalize(vViewPosition);

        // 1. Hubert Specular Arcade Rim Lighting (Electric Blue / Cyan)
        float rim = 1.0 - max(0.0, dot(cameraDir, worldNormal));
        float hubertRim = pow(rim, 3.2);
        gl_FragColor.rgb += vec3(0.08, 0.48, 0.95) * hubertRim * 0.72;

        // 2. 3-Band Stepped Cel Quantization for Toon Silhouette
        float brightness = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float celStep = brightness > 0.65 ? 1.08 : brightness > 0.32 ? 0.92 : 0.74;
        gl_FragColor.rgb *= celStep;

        // 3. Saturation & Contrast Enhancement (Hubert Arcade Color)
        float lum = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor.rgb = mix(vec3(lum), gl_FragColor.rgb, 1.28);

        #include <dithering_fragment>
        `
      );
    };

    return mat;
  }

  /** Helper: Generate Go-Kart Nose & Side Pod Decal Canvas Texture */
  private createKartDecalTexture(numberStr: string, primaryColorHex: string, sponsorText: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // White Base Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 256);

      // Primary Color Racing Stripes & Curved Wings
      ctx.fillStyle = primaryColorHex;
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.lineTo(512, 0);
      ctx.lineTo(512, 100);
      ctx.lineTo(0, 160);
      ctx.closePath();
      ctx.fill();

      // Gold Accent Sweep
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(0, 160);
      ctx.lineTo(512, 100);
      ctx.lineTo(512, 125);
      ctx.lineTo(0, 185);
      ctx.closePath();
      ctx.fill();

      // Bold Racing Number Badge Circle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(256, 128, 90, 70, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Number #921 (or custom number)
      ctx.fillStyle = '#0f172a';
      ctx.font = 'black 80px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(numberStr, 256, 128);

      // Sponsor Text Decal ("TOP-KART" / "MARIO KART")
      ctx.fillStyle = '#dc2626';
      ctx.font = 'black 26px sans-serif';
      ctx.fillText(sponsorText, 256, 215);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /** Build High-Detail 3D Open-Wheel Racing Go-Kart Model (facing +Z) with RiiStudio 3D Driver */
  private buildGoKart() {
    this.truckGroup = new THREE.Group();
    const charId = this.driverPlugin.characterId || 'mb_mii_m';
    const riiInfo = getRiiModelById(charId);
    const kartColorHex = this.truckConfig.color || this.driverPlugin.primaryColor || riiInfo.primaryColor || '#0284c7';
    const primaryColor = new THREE.Color(kartColorHex);
    const primaryMat = this.createHubertMaterial(kartColorHex, 0.2, 0.5);
    const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.8 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.1, metalness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.15, metalness: 0.95, emissive: 0xb45309, emissiveIntensity: 0.2 });

    const decalTex = this.createKartDecalTexture(riiInfo.number || '01', kartColorHex, 'KART 3D GP');
    const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.25, metalness: 0.2 });

    // 1. Low Ground-Clearance Tubular Chassis Subframe
    const frameGeo = new THREE.BoxGeometry(1.6, 0.15, 2.8);
    this.truckBodyMesh = new THREE.Mesh(frameGeo, darkFrameMat);
    this.truckBodyMesh.position.set(0, 0.25, -0.15);
    this.truckBodyMesh.castShadow = !this.isSoftwareGl;
    this.truckGroup.add(this.truckBodyMesh);

    // Lateral tube bars
    const leftTube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8), darkFrameMat);
    leftTube.rotation.x = Math.PI / 2;
    leftTube.position.set(-0.85, 0.28, -0.15);
    const rightTube = leftTube.clone();
    rightTube.position.set(0.85, 0.28, -0.15);
    this.truckGroup.add(leftTube, rightTube);

    // 2. Aerodynamic Front Nose Fairing / Front Bumper Wing (+Z)
    const noseGroup = new THREE.Group();
    const noseWingGeo = new THREE.BoxGeometry(2.1, 0.25, 0.7);
    const noseWing = new THREE.Mesh(noseWingGeo, primaryMat);
    noseWing.position.set(0, 0.35, 1.2);

    const noseCenterGeo = new THREE.BoxGeometry(0.9, 0.35, 0.9);
    const noseCenter = new THREE.Mesh(noseCenterGeo, decalMat);
    noseCenter.position.set(0, 0.45, 1.1);
    noseCenter.rotation.x = -0.25;

    const leftPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.75), primaryMat);
    leftPlate.position.set(-1.05, 0.42, 1.2);
    const rightPlate = leftPlate.clone();
    rightPlate.position.set(1.05, 0.42, 1.2);

    noseGroup.add(noseWing, noseCenter, leftPlate, rightPlate);
    this.truckGroup.add(noseGroup);

    // 3. Front Nassau Steering Shield (+Z)
    const nassauGeo = new THREE.BoxGeometry(0.65, 0.85, 0.08);
    const nassau = new THREE.Mesh(nassauGeo, decalMat);
    nassau.position.set(0, 0.92, 0.48);
    nassau.rotation.x = 0.35;
    this.truckGroup.add(nassau);

    // 4. Side Pods
    const podGeo = new THREE.BoxGeometry(0.45, 0.38, 1.8);
    const leftPod = new THREE.Mesh(podGeo, decalMat);
    leftPod.position.set(-0.95, 0.38, -0.15);
    const rightPod = new THREE.Mesh(podGeo, decalMat);
    rightPod.position.set(0.95, 0.38, -0.15);
    this.truckGroup.add(leftPod, rightPod);

    // 5. Molded Fiberglass Bucket Race Seat (-Z)
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.15), darkFrameMat);
    seatBack.position.set(0, 0.82, -0.65);
    seatBack.rotation.x = -0.2;
    const seatBottom = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.15, 0.7), darkFrameMat);
    seatBottom.position.set(0, 0.38, -0.38);
    this.truckGroup.add(seatBack, seatBottom);

    // 6. Real RiiStudio 3D Driver Character seated in the Kart
    const driverSeatMount = new THREE.Group();
    driverSeatMount.position.set(0, 0.35, -0.32);
    this.truckGroup.add(driverSeatMount);

    const placeholderHelmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.25, metalness: 0.5 })
    );
    placeholderHelmet.position.set(0, 0.95, 0);
    driverSeatMount.add(placeholderHelmet);

    buildRiiStudioCharacterMesh(charId, {
      pose: 'drive',
      useHubertShader: true,
      targetHeight: 1.42,
      isLado: this.driverPlugin.id === 'lado_dog' || this.driverPlugin.name.toLowerCase().includes('lado'),
    })
      .then((charMesh) => {
        if (this.isDestroyed) return;
        driverSeatMount.remove(placeholderHelmet);
        driverSeatMount.add(charMesh);
      })
      .catch((err) => {
        console.warn('Could not load player RiiStudio character mesh:', err);
      });

    // 7. Steering Column & Racing Steering Wheel (+Z)
    const colGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.75);
    const col = new THREE.Mesh(colGeo, chromeMat);
    col.rotation.x = Math.PI / 4;
    col.position.set(0, 0.82, 0.25);

    const steeringPivot = new THREE.Group();
    steeringPivot.position.set(0, 1.05, 0.38);
    steeringPivot.rotation.x = Math.PI / 4;

    this.steeringWheelSpin = new THREE.Group();
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 20), darkFrameMat);
    const wheelSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.04), primaryMat);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), chromeMat);
    wheelHub.rotation.x = Math.PI / 2;
    this.steeringWheelSpin.add(wheelRing, wheelSpoke, wheelHub);
    steeringPivot.add(this.steeringWheelSpin);

    this.truckGroup.add(col, steeringPivot);

    // 8. Open-Wheel Setup: Shiny Gold Rims inside Black Slick Tires
    this.wheels = [];
    this.frontWheelGroups = [];
    const frontWheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.36, 18);
    frontWheelGeo.rotateZ(Math.PI / 2);

    const rearWheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.52, 18);
    rearWheelGeo.rotateZ(Math.PI / 2);

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.38, 12);
    hubGeo.rotateZ(Math.PI / 2);

    const wheelPositions: { pos: [number, number, number]; isRear: boolean }[] = [
      { pos: [-1.02, 0.4, 0.75], isRear: false },
      { pos: [1.02, 0.4, 0.75], isRear: false },
      { pos: [-1.08, 0.48, -1.25], isRear: true },
      { pos: [1.08, 0.48, -1.25], isRear: true },
    ];

    wheelPositions.forEach(({ pos, isRear }) => {
      const wheelGroup = new THREE.Group();
      const tire = new THREE.Mesh(isRear ? rearWheelGeo : frontWheelGeo, tireMat);
      tire.castShadow = !this.isSoftwareGl;

      const goldHub = new THREE.Mesh(hubGeo, goldMat);
      wheelGroup.add(tire, goldHub);
      wheelGroup.position.set(pos[0], pos[1], pos[2]);

      this.wheels.push(tire);
      if (!isRear) {
        this.frontWheelGroups.push(wheelGroup);
      }
      this.truckGroup.add(wheelGroup);
    });

    // 9. Rear 2-Stroke Engine & Dual Chrome Muffler Exhaust (-Z)
    const engineGroup = new THREE.Group();
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), darkFrameMat);
    engBlock.position.set(0, 0.55, -1.1);

    const finMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.2 });
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.55), finMat);
      fin.position.set(0, 0.4 + f * 0.08, -1.1);
      engineGroup.add(fin);
    }

    const mufflerL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.8, 12), chromeMat);
    mufflerL.rotation.x = Math.PI / 2;
    mufflerL.position.set(-0.48, 0.72, -1.5);
    const mufflerR = mufflerL.clone();
    mufflerR.position.set(0.48, 0.72, -1.5);
    engineGroup.add(engBlock, mufflerL, mufflerR);

    this.truckGroup.add(engineGroup);

    // 10. Dual Nitro Thruster Boost Fire Flames Attachment (-Z rear exhaust)
    this.boostFireGroup = new THREE.Group();
    const fireGeo = new THREE.ConeGeometry(0.35, 1.4, 12);
    fireGeo.rotateX(-Math.PI / 2);
    const fireMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.9 });

    const leftFire = new THREE.Mesh(fireGeo, fireMat);
    leftFire.position.set(-0.48, 0, -0.5);
    const rightFire = new THREE.Mesh(fireGeo, fireMat);
    rightFire.position.set(0.48, 0, -0.5);

    const innerFireGeo = new THREE.ConeGeometry(0.18, 1.0, 10);
    innerFireGeo.rotateX(-Math.PI / 2);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });

    const leftInner = new THREE.Mesh(innerFireGeo, innerMat);
    leftInner.position.set(-0.48, 0, -0.35);
    const rightInner = new THREE.Mesh(innerFireGeo, innerMat);
    rightInner.position.set(0.48, 0, -0.35);

    this.boostFireGroup.add(leftFire, rightFire, leftInner, rightInner);
    this.boostFireGroup.position.set(0, 0.72, -1.85);
    this.boostFireGroup.visible = false;
    this.truckGroup.add(this.boostFireGroup);

    if (this.gameMode === 'balloon_battle') {
      this.playerBalloons = this.attachKartBalloons(this.truckGroup, 3);
      this.playerBalloonsLeft = 3;
    }

    // 11. RTX Dual LED Headlights & Neon Underglow Floor Bounce (+Z)
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
    const leftLed = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), ledMat);
    leftLed.position.set(-0.62, 0.46, 1.48);
    const rightLed = leftLed.clone();
    rightLed.position.set(0.62, 0.46, 1.48);
    this.truckGroup.add(leftLed, rightLed);

    this.headlightSpot = new THREE.SpotLight(0xfffbeb, this.rtxEnabled ? 7.5 : 0, 44, Math.PI / 4.2, 0.55, 1.35);
    this.headlightSpot.position.set(0, 0.85, 1.4);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.0, 16);
    this.truckGroup.add(this.headlightSpot, spotTarget);
    this.headlightSpot.target = spotTarget;

    this.underglowLight = new THREE.PointLight(primaryColor, this.rtxEnabled ? 2.4 : 0, 7.5, 1.8);
    this.underglowLight.position.set(0, 0.32, 0);
    this.truckGroup.add(this.underglowLight);

    // Spawn player squarely on the starting road centerline hitbox at z = 0
    const spawnRoad = this.getPathNodeAtZ(0);
    this.truckGroup.position.set(spawnRoad.x, spawnRoad.y, 0);
    this.truckGroup.rotation.y = Math.atan2(spawnRoad.dx, Math.max(0.5, spawnRoad.dz));

    this.scene.add(this.truckGroup);
  }

  /** Helper: Attach 3 floating 3D Battle Balloons to a Kart */
  private attachKartBalloons(parentGroup: THREE.Group, count: number): THREE.Mesh[] {
    const colors = [0xef4444, 0x3b82f6, 0xfacc15];
    const balloonGeo = new THREE.SphereGeometry(0.32, 10, 10);
    const stringGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6);
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const list: THREE.Mesh[] = [];

    for (let i = 0; i < count; i++) {
      const offsetX = (i - 1) * 0.48;
      const offsetY = 2.05 + (i === 1 ? 0.22 : 0);
      const offsetZ = -1.15;

      const stringMesh = new THREE.Mesh(stringGeo, stringMat);
      stringMesh.position.set(offsetX, offsetY - 0.45, offsetZ);
      parentGroup.add(stringMesh);

      const balloonMat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        roughness: 0.15,
        metalness: 0.1,
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.18,
      });
      const balloon = new THREE.Mesh(balloonGeo, balloonMat);
      balloon.scale.set(1, 1.18, 1);
      balloon.position.set(offsetX, offsetY, offsetZ);
      parentGroup.add(balloon);
      list.push(balloon);
    }
    return list;
  }

  /** Build Glowing 3D Track Checkpoint Gates at 25%, 50%, 75% */
  private buildCheckpointGates() {
    this.checkpointGates = [];
    this.checkpointsPassed = 0;
    const fractions = [0.25, 0.5, 0.75];
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 });

    fractions.forEach((frac) => {
      const z = this.level.distanceMeters * frac;
      const road = this.getPathNodeAtZ(z);
      const gateGroup = new THREE.Group();

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), pillarMat);
      leftPillar.position.set(-5.6, 2.6, 0);
      const rightPillar = leftPillar.clone();
      rightPillar.position.set(5.6, 2.6, 0);

      const bannerMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.55, 0.45), bannerMat);
      crossbar.position.set(0, 5.2, 0);

      gateGroup.add(leftPillar, rightPillar, crossbar);
      gateGroup.position.set(road.x, road.y, z);
      this.scene.add(gateGroup);

      this.checkpointGates.push({ z, passed: false, bannerMat });
    });
  }

  /** Build Racing Kart Model */
  private buildTruck() {
    this.buildGoKart();
  }

  /** Finish Line Banner */
  private buildFinishLine() {
    this.finishBanner = new THREE.Group();
    const lastNode = this.pathNodes[this.pathNodes.length - 1] || new THREE.Vector3(0, 0, this.level.distanceMeters);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.9, roughness: 0.1 });
    const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 8.5), pillarMat);
    leftPillar.position.set(lastNode.x - 6.2, lastNode.y + 4.25, lastNode.z);
    const rightPillar = leftPillar.clone();
    rightPillar.position.set(lastNode.x + 6.2, lastNode.y + 4.25, lastNode.z);

    // Checkered Arch Banner
    const checkeredTex = this.createCheckeredTexture();
    const archMat = new THREE.MeshStandardMaterial({
      map: checkeredTex,
      roughness: 0.3,
    });
    const arch = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.8, 0.6), archMat);
    arch.position.set(lastNode.x, lastNode.y + 7.8, lastNode.z);

    // FINISH / META Label Badge
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const lCtx = labelCanvas.getContext('2d');
    if (lCtx) {
      lCtx.fillStyle = '#ef4444';
      lCtx.fillRect(0, 0, 256, 64);
      lCtx.fillStyle = '#ffffff';
      lCtx.font = 'black 36px sans-serif';
      lCtx.textAlign = 'center';
      lCtx.fillText('★ FINISH ★', 128, 44);
    }
    const labelTex = new THREE.CanvasTexture(labelCanvas);
    const labelSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 1.2),
      new THREE.MeshBasicMaterial({ map: labelTex, transparent: true })
    );
    labelSign.position.set(lastNode.x, lastNode.y + 7.8, lastNode.z + 0.32);

    this.finishBanner.add(leftPillar, rightPillar, arch, labelSign);
    this.scene.add(this.finishBanner);
  }

  /** Build Peer Truck for USB Cable Link mode */
  private buildPeerTruck() {
    this.peerTruckGroup = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6, metalness: 0.7 });
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 2.0), pMat);
    pBody.position.set(0, 1.4, 0);
    this.peerTruckGroup.add(pBody);
    this.peerTruckGroup.position.set(3, 0, 0);
    this.scene.add(this.peerTruckGroup);
  }

  /** Build Procedural Weather System */
  public setWeather(newWeather: WeatherState) {
    this.weather = newWeather;
    if (this.callbacks.onWeatherChange) {
      this.callbacks.onWeatherChange(this.weather);
    }
    this.buildWeatherSystem();
  }

  private buildWeatherSystem() {
    if (this.weatherParticles) {
      this.scene.remove(this.weatherParticles);
      this.weatherParticles.geometry.dispose();
      (this.weatherParticles.material as THREE.Material).dispose();
      this.weatherParticles = undefined;
    }

    if (this.weather.type === 'sunny') {
      this.scene.fog = new THREE.FogExp2(this.level.colorTheme.sky, 0.015);
      return;
    }

    const count = this.isSoftwareGl ? 350 : 1500;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = Math.random() * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    let particleColor = 0xbae6fd;
    let particleSize = 0.3;

    if (this.weather.type === 'rain') {
      particleColor = 0x38bdf8;
      particleSize = 0.25;
      this.scene.fog = new THREE.FogExp2(0x334155, 0.025);
    } else if (this.weather.type === 'sandstorm') {
      particleColor = 0xf59e0b;
      particleSize = 0.65;
      this.scene.fog = new THREE.FogExp2(0x78350f, 0.045);
    } else if (this.weather.type === 'snow') {
      particleColor = 0xf8fafc;
      particleSize = 0.5;
      this.scene.fog = new THREE.FogExp2(0x94a3b8, 0.035);
    }

    const mat = new THREE.PointsMaterial({
      color: particleColor,
      size: particleSize,
      transparent: true,
      opacity: 0.8,
    });

    this.weatherParticles = new THREE.Points(geo, mat);
    this.scene.add(this.weatherParticles);
  }

  private updateWeatherParticles(dt: number) {
    if (!this.weatherParticles) return;

    // Follow truck camera
    this.weatherParticles.position.x = this.truckGroup.position.x;
    this.weatherParticles.position.z = this.truckGroup.position.z;

    const positions = this.weatherParticles.geometry.attributes.position.array as Float32Array;
    const count = positions.length / 3;

    for (let i = 0; i < count; i++) {
      if (this.weather.type === 'rain') {
        positions[i * 3 + 1] -= 35 * dt; // Fast rain drops
        if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 30;
      } else if (this.weather.type === 'sandstorm') {
        positions[i * 3] += (this.weather.windForce * 25 + (Math.random() - 0.5) * 5) * dt; // Gusty dust
        positions[i * 3 + 1] -= 5 * dt;
        if (positions[i * 3] > 30) positions[i * 3] = -30;
        if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 25;
      } else if (this.weather.type === 'snow') {
        positions[i * 3 + 1] -= 8 * dt; // Fluffy slow snow
        positions[i * 3] += Math.sin(Date.now() * 0.003 + i) * 2 * dt;
        if (positions[i * 3 + 1] < 0) positions[i * 3 + 1] = 28;
      }
    }
    this.weatherParticles.geometry.attributes.position.needsUpdate = true;
  }

  /** Emit tire smoke & drift sparks behind vehicle wheels using pooled meshes (60fps zero-GC) */
  private emitTireSmoke(pos: THREE.Vector3, sparkType: 'none' | 'blue' | 'orange') {
    const slot = this.smokeParticles.find((p) => !p.active);
    if (!slot) return;

    let color = 0xe2e8f0;
    if (sparkType === 'blue') color = 0x38bdf8;
    else if (sparkType === 'orange') color = 0xf97316;

    slot.mat.color.setHex(color);
    slot.mat.opacity = sparkType === 'none' ? 0.45 : 0.85;
    slot.mesh.position.set(
      pos.x + (Math.random() - 0.5) * 0.3,
      pos.y + (Math.random() - 0.5) * 0.2,
      pos.z + (Math.random() - 0.5) * 0.3
    );
    const baseScale = sparkType === 'none' ? 0.75 + Math.random() * 0.45 : 1.05;
    slot.mesh.scale.setScalar(baseScale);
    slot.mesh.visible = true;

    slot.active = true;
    slot.life = 0;
    slot.maxLife = sparkType === 'none' ? 0.52 : 0.32;
    slot.vx = (Math.random() - 0.5) * 0.8;
    slot.vy = 0.4 + Math.random() * 1.0;
    slot.vz = (Math.random() - 0.5) * 0.8;
  }

  /** Update pooled tire smoke & drift particles */
  private updateSmokeParticles(dt: number) {
    for (let i = 0; i < this.smokeParticles.length; i++) {
      const p = this.smokeParticles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        const progress = p.life / p.maxLife;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const scale = 1 + progress * 2.0;
        p.mesh.scale.setScalar(scale);
        p.mat.opacity = (1 - progress) * 0.45;
      }
    }
  }

  /** Direct Input Updaters */
  public setDrivingInputs(inputs: Partial<DrivingInputs>) {
    this.drivingInputs = { ...this.drivingInputs, ...inputs };
  }

  public startDrivingPhase() {
    this.phase = 'DRIVING';
    this.startTime = Date.now();
    this.lastFrameTimeMs = performance.now();
    sound.startEngine();
  }

  /** Main 60fps+ Animation & Delta-Time Physics Loop */
  private animate(now: number = performance.now()) {
    if (this.isDestroyed) return;

    const rawDt = this.lastFrameTimeMs > 0 ? (now - this.lastFrameTimeMs) / 1000 : 1 / 60;
    this.lastFrameTimeMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.phase === 'DRIVING') {
      this.updateDrivingPhase(dt, now);
    }

    // Render Scene at native display refresh rate (RTX EffectComposer Bloom vs direct renderer)
    if (this.rtxEnabled && this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  /** Setup Post-Processing Composer (UnrealBloomPass + ACES OutputPass) for RTX Mode */
  private initPostProcessing() {
    if (this.isSoftwareGl) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
      0.34,
      0.35,
      0.84
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  /** Toggle RTX Real-Time Reflections, Clearcoat, Headlights & Bloom live without scene reset */
  public setRTXEnabled(enabled: boolean) {
    this.rtxEnabled = enabled;
    this.applyRTXSettings();
  }

  private applyRTXSettings() {
    if (!this.scene || !this.renderer) return;
    this.scene.environment = this.rtxEnabled
      ? (this.rtxEnvTexture || this.standardEnvTexture || null)
      : (this.standardEnvTexture || null);
    this.renderer.toneMappingExposure = this.rtxEnabled ? 1.24 : 1.32;

    if (this.headlightSpot) {
      this.headlightSpot.intensity = this.rtxEnabled ? 7.5 : 0;
    }
    if (this.underglowLight) {
      this.underglowLight.intensity = this.rtxEnabled ? 2.4 : 0;
    }
    this.rtxMaterials.forEach((mat) => {
      mat.clearcoat = this.rtxEnabled ? 0.95 : 0;
      mat.envMapIntensity = this.rtxEnabled ? 1.75 : 0.6;
      mat.needsUpdate = true;
    });
  }

  private startLoop() {
    this.lastFrameTimeMs = performance.now();
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  /** Driving & Cargo Physics Simulation */
  private updateDrivingPhase(dt: number, nowMs: number) {

    // Update Weather & Tire Smoke Particles
    this.updateWeatherParticles(dt);
    this.updateSmokeParticles(dt);

    // Weather, Engine CC & Driver Plugin Stat Multipliers
    const ccSpeedMult = ENGINE_CLASSES[this.engineCC].speedMultiplier;
    const driverSpeedMult = (0.5 + (this.driverPlugin.stats.speed / 100) * 0.8) * ccSpeedMult;
    const effectiveGrip = (0.6 + (this.driverPlugin.stats.grip / 100) * 0.7) * this.weather.gripMultiplier;

    // Acceleration & Braking (Slippery surface under rain/ice)
    const accelRate = 12 * driverSpeedMult;
    const brakeRate = 22 * (0.4 + effectiveGrip * 0.6); // Reduced brake power on wet/ice!
    const drag = 2.5;

    if (this.drivingInputs.accelerate > 0) {
      this.speed += accelRate * this.drivingInputs.accelerate * dt;
      this.isAccelerating = true;
    } else if (this.drivingInputs.brake > 0) {
      this.speed -= brakeRate * this.drivingInputs.brake * dt;
      this.isAccelerating = false;
    } else {
      this.speed -= Math.sign(this.speed) * drag * dt;
      this.isAccelerating = false;
    }

    // Clamp speed
    this.speed = Math.max(-5, Math.min(this.maxSpeed * driverSpeedMult, this.speed));
    sound.updateEngineRPM(Math.abs(this.speed) / (this.maxSpeed * driverSpeedMult), this.isAccelerating);

    // Check if player is holding drift / handbrake while turning at speed
    const isDriftInput = (this.drivingInputs.drift || this.drivingInputs.handbrake) && Math.abs(this.drivingInputs.steering) > 0.05 && Math.abs(this.speed) > 3;

    // Steering Angle (Bigger turn radius + Drift boost!)
    const driftSteerBoost = isDriftInput ? 2.25 : 1.0;
    const targetSteer = -this.drivingInputs.steering * 0.88 * effectiveGrip * driftSteerBoost;
    const steerResponsiveness = (isDriftInput ? 16 : 11) * effectiveGrip;
    this.steeringAngle += (targetSteer - this.steeringAngle) * steerResponsiveness * dt;

    // Truck Forward Motion & Steering Rotation
    const yawRate = isDriftInput ? 2.15 : 1.28;
    this.truckGroup.rotation.y += this.steeringAngle * (this.speed / 10) * yawRate * dt;

    // Animate 3D Kart Steering Wheel & Front Tires
    if (this.steeringWheelSpin) {
      this.steeringWheelSpin.rotation.z = this.steeringAngle * 1.9;
    }
    this.frontWheelGroups.forEach((wg) => {
      wg.rotation.y = this.steeringAngle * 0.48;
    });

    this._moveVec.set(0, 0, this.speed * dt);
    this._moveVec.applyAxisAngle(this._yAxis, this.truckGroup.rotation.y);

    // Apply Lateral Wind Force (Sandstorm / Gusts)
    if (Math.abs(this.weather.windForce) > 0.05) {
      this._moveVec.x += this.weather.windForce * 3.5 * dt;
    }

    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;

    this.truckGroup.position.add(this._moveVec);
    if (Math.abs(this.lateralBumpVel) > 0.01) {
      this.truckGroup.position.x += this.lateralBumpVel * dt;
      this.lateralBumpVel *= Math.exp(-8 * dt);
    }

    // Prevent driving backwards off the start of the track
    if (this.truckGroup.position.z < -55) {
      this.truckGroup.position.z = -55;
      this.speed = Math.max(0, this.speed);
    }

    // Track Guardrail Wall Collisions (rails sit at road.x +/- 5.8)
    const roadAtKart = this.getPathNodeAtZ(this.truckGroup.position.z);
    const maxCorridorOffset = 4.75;
    const dxFromRoad = this.truckGroup.position.x - roadAtKart.x;
    if (Math.abs(dxFromRoad) > maxCorridorOffset) {
      const wallSign = Math.sign(dxFromRoad);
      this.truckGroup.position.x = roadAtKart.x + wallSign * maxCorridorOffset;
      this.lateralBumpVel = -wallSign * Math.max(4.5, Math.abs(this.speed) * 0.35);

      // Gently align yaw toward the track tangent so karts slide instead of sticking
      const tangentYaw = Math.atan2(roadAtKart.dx, Math.max(0.5, roadAtKart.dz));
      this.truckGroup.rotation.y = THREE.MathUtils.lerp(this.truckGroup.rotation.y, tangentYaw, 0.35);
      this.speed *= 0.86;

      this._tmpSmokePos.set(
        this.truckGroup.position.x + wallSign * 0.9,
        this.truckGroup.position.y + 0.45,
        this.truckGroup.position.z
      );
      this.emitTireSmoke(this._tmpSmokePos, 'orange');
      if (this.bumpCooldown <= 0) {
        sound.playCargoImpact(0.4);
        this.bumpCooldown = 0.22;
      }
    }

    // Update distance traveled & current Lap
    this.distanceTraveled = Math.max(0, this.truckGroup.position.z);
    this.currentLap = Math.min(
      this.totalLaps,
      1 + Math.floor((this.distanceTraveled / this.level.distanceMeters) * this.totalLaps)
    );

    // Throttled HUD telemetry (keeps React off the 60fps hot path)
    const roundedDist = Math.floor(this.distanceTraveled);
    const roundedSpeed = Math.floor(Math.abs(this.speed) * 3.6);
    if (nowMs - this.lastHudSyncTimeMs >= 66) {
      this.lastHudSyncTimeMs = nowMs;
      if (roundedDist !== this.lastEmittedDist) {
        this.lastEmittedDist = roundedDist;
        this.callbacks.onDistanceChange(roundedDist, this.level.distanceMeters);
      }
      if (roundedSpeed !== this.lastEmittedSpeed) {
        this.lastEmittedSpeed = roundedSpeed;
        this.callbacks.onSpeedChange(roundedSpeed);
      }
    }

    // Rotate Wheels
    for (let w = 0; w < this.wheels.length; w++) {
      this.wheels[w].rotation.x += (this.speed / 0.55) * dt;
    }

    // Solid 3D Ground Hitbox Raycaster + Gravity / Jump Physics
    const groundHitY = this.getFloorHeightAt(
      this.truckGroup.position.x,
      this.truckGroup.position.y,
      this.truckGroup.position.z
    );

    // Trigger upward jump impulse on cresting 3D Jump Ramps
    for (let r = 0; r < this.jumpRamps.length; r++) {
      const ramp = this.jumpRamps[r];
      const dzRamp = this.truckGroup.position.z - ramp.z;
      const dxRamp = Math.abs(this.truckGroup.position.x - ramp.x);
      if (dxRamp < 3.2 && dzRamp > 2.2 && dzRamp < 3.8 && this.isGrounded && Math.abs(this.speed) > 10) {
        this.verticalVel = Math.max(this.verticalVel, 8.8);
        this.isGrounded = false;
        this.boostTimer = Math.max(this.boostTimer, 0.9);
        sound.playTurboBoost();
      }
    }

    this.verticalVel -= 26.0 * dt;
    const predictedY = this.truckGroup.position.y + this.verticalVel * dt;

    if (predictedY <= groundHitY + 0.02) {
      if (!this.isGrounded && this.verticalVel < -5.5) {
        this._tmpSmokePos.set(
          this.truckGroup.position.x,
          groundHitY + 0.25,
          this.truckGroup.position.z
        );
        this.emitTireSmoke(this._tmpSmokePos, 'none');
        sound.playCargoImpact(0.3);
      }
      this.truckGroup.position.y = groundHitY;
      this.verticalVel = 0;
      this.isGrounded = true;
    } else {
      this.truckGroup.position.y = predictedY;
      this.isGrounded = false;
    }

    // Dynamic RTX Underglow Color Sync (Turbo / Star / Default Driver Color)
    if (this.underglowLight && this.rtxEnabled) {
      if (this.starTimer > 0) {
        this.underglowLight.color.setHSL((nowMs * 0.0025) % 1, 1, 0.55);
        this.underglowLight.intensity = 4.2;
      } else if (this.boostTimer > 0) {
        this.underglowLight.color.setHex(0x06b6d4);
        this.underglowLight.intensity = 3.8;
      } else {
        this.underglowLight.color.set(this.truckConfig.color || this.driverPlugin.primaryColor || '#0284c7');
        this.underglowLight.intensity = 2.4;
      }
    }

    // Emit tire smoke & drift sparks at rear wheels during sharp turns or drift
    if (this.isGrounded && (isDriftInput || (Math.abs(this.steeringAngle) > 0.25 && Math.abs(this.speed) > 9))) {
      const cosY = Math.cos(this.truckGroup.rotation.y);
      const sinY = Math.sin(this.truckGroup.rotation.y);
      this._tmpSmokePos.set(
        this.truckGroup.position.x - 1.1 * cosY - 1.25 * sinY,
        this.truckGroup.position.y + 0.4,
        this.truckGroup.position.z + 1.1 * sinY - 1.25 * cosY
      );
      this.emitTireSmoke(this._tmpSmokePos, this.driftSparks);
      this._tmpSmokePos.set(
        this.truckGroup.position.x + 1.1 * cosY - 1.25 * sinY,
        this.truckGroup.position.y + 0.4,
        this.truckGroup.position.z - 1.1 * sinY - 1.25 * cosY
      );
      this.emitTireSmoke(this._tmpSmokePos, this.driftSparks);
    }

    // Suspension sway tilt (Airborne pitch + Wind + Drift body roll)
    const driftTiltZ = isDriftInput ? -this.steeringAngle * 0.8 : 0;
    const tiltZ = -this.steeringAngle * (this.speed / 15) + this.weather.windForce * 0.08 + driftTiltZ;
    const airPitchX = !this.isGrounded ? THREE.MathUtils.clamp(-this.verticalVel * 0.035, -0.35, 0.35) : 0;
    const tiltX = (this.isAccelerating ? 0.04 : 0) - (this.drivingInputs.brake > 0 ? 0.06 : 0) + airPitchX;
    this.truckGroup.rotation.z = THREE.MathUtils.damp(this.truckGroup.rotation.z, tiltZ, 8, dt);
    this.truckGroup.rotation.x = THREE.MathUtils.damp(this.truckGroup.rotation.x, tiltX, 8, dt);

    // Update Mario Kart Items, Drift & AI Rivals
    this.updateMarioKartEngine(dt, nowMs);

    // Horn trigger
    if (this.drivingInputs.horn) {
      sound.playHorn();
      this.drivingInputs.horn = false;
    }

    // Smooth Frame-Rate Independent 60fps Camera Chase & Dynamic FOV
    this._camOffset.set(0, 4.5, -8.5);
    this._camOffset.applyAxisAngle(this._yAxis, this.truckGroup.rotation.y);
    this._camTarget.copy(this.truckGroup.position).add(this._camOffset);

    const camAlpha = 1 - Math.exp(-7.5 * dt);
    this.camera.position.lerp(this._camTarget, camAlpha);
    this._camLookAt.set(
      this.truckGroup.position.x,
      this.truckGroup.position.y + 1.5,
      this.truckGroup.position.z + 3.0
    );
    this.camera.lookAt(this._camLookAt);

    const targetFov = this.boostTimer > 0 || this.starTimer > 0 ? 68 : 55 + Math.min(10, (Math.abs(this.speed) / 20) * 8);
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.04) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // Update Checkpoints Passed
    for (let c = 0; c < this.checkpointGates.length; c++) {
      const cp = this.checkpointGates[c];
      if (!cp.passed && this.distanceTraveled >= cp.z) {
        cp.passed = true;
        this.checkpointsPassed += 1;
        cp.bannerMat.color.setHex(0x22c55e);
        cp.bannerMat.emissive.setHex(0x16a34a);
        sound.playItemBoxHit();
      }
    }

    // Check Win / Loop Condition per GameMode
    if (this.gameMode === 'balloon_battle') {
      this.battleTimerSec = Math.max(0, this.battleTimerSec - dt);
      if (this.truckGroup.position.z >= this.level.distanceMeters - 10) {
        this.truckGroup.position.z = 12;
      }
      const aliveBots = this.aiRivals.filter((a) => a.balloonsLeft > 0).length;
      if (this.battleTimerSec <= 0 || aliveBots === 0) {
        this.triggerLevelComplete();
      }
    } else if (this.distanceTraveled >= this.level.distanceMeters) {
      this.triggerLevelComplete();
    }
  }

  /** Helper: Create Vibrant Rainbow Mosaic ? Texture for Standard Item Boxes */
  private getRainbowItemBoxTexture(): THREE.Texture {
    if (this.rainbowBoxTexture) return this.rainbowBoxTexture;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 128, 128);
      grad.addColorStop(0, '#ec4899');
      grad.addColorStop(0.22, '#f59e0b');
      grad.addColorStop(0.45, '#22c55e');
      grad.addColorStop(0.7, '#06b6d4');
      grad.addColorStop(1, '#a855f7');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);

      // Faceted rainbow diamond highlights
      const facets = [
        { x: 18, y: 20, c: 'rgba(255,255,255,0.28)' },
        { x: 96, y: 24, c: 'rgba(250,204,21,0.35)' },
        { x: 24, y: 98, c: 'rgba(56,189,248,0.35)' },
        { x: 98, y: 96, c: 'rgba(244,114,182,0.35)' },
      ];
      facets.forEach((f) => {
        ctx.fillStyle = f.c;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 18, 0, Math.PI * 2);
        ctx.fill();
      });

      // Crisp border & glowing ? symbol
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 120, 120);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 82px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 67, 69);

      ctx.fillStyle = '#ffffff';
      ctx.fillText('?', 64, 65);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.rainbowBoxTexture = tex;
    return tex;
  }

  /** Helper: Load User's Colorful ¿ Trap Box Texture (/assets/aistudio/image_8efb3770.png) */
  private getFakeBoxTexture(): THREE.Texture {
    if (this.fakeBoxTexture) return this.fakeBoxTexture;
    const loader = new THREE.TextureLoader();
    const tex = loader.load('/assets/aistudio/image_8efb3770.png');
    tex.colorSpace = THREE.SRGBColorSpace;
    this.fakeBoxTexture = tex;
    return tex;
  }

  /** Helper: Build a 3D Colorful ¿ Trap Box Mesh using the attached texture */
  private buildColorfulTrapBoxMesh(): THREE.Group {
    const trapGroup = new THREE.Group();
    const tex = this.getFakeBoxTexture();

    const outerMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.94,
    });

    const outerCube = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.22, 1.22), outerMat);
    outerCube.castShadow = !this.isSoftwareGl;
    trapGroup.add(outerCube);

    // Inner glowing rainbow prism core visible through glossy faces
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), coreMat);
    coreMesh.rotation.set(0.4, 0.4, 0);
    trapGroup.add(coreMesh);

    return trapGroup;
  }

  /** Build Mario Kart 3D Rotating Colorful ? Item Boxes & ¿ Trap Boxes across track */
  private buildItemBoxes() {
    this.itemBoxes = [];
    if (this.gameMode === 'time_trial') return;

    const totalLength = this.level.distanceMeters;
    const boxDistances = [60, 140, 230, 320, 410, 520, 640, 760, 880, 1000];
    const rainbowTex = this.getRainbowItemBoxTexture();

    boxDistances.forEach((zDist, rowIdx) => {
      if (zDist > totalLength - 110) return;
      const node = this.getPathNodeAtZ(zDist);

      [-2.8, 0, 2.8].forEach((xOffset) => {
        const boxGroup = new THREE.Group();
        const boxGeo = new THREE.BoxGeometry(1.25, 1.25, 1.25);
        const boxMat = new THREE.MeshStandardMaterial({
          map: rainbowTex,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: 0.18,
          metalness: 0.35,
          roughness: 0.12,
          transparent: true,
          opacity: 0.92,
        });

        const boxMesh = new THREE.Mesh(boxGeo, boxMat);
        const innerWire = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45 })
        );
        boxGroup.add(boxMesh, innerWire);

        boxGroup.position.set(node.x + xOffset, node.y + 1.2, zDist);
        this.scene.add(boxGroup);
        this.itemBoxes.push(boxGroup);
      });

      // Spawn a colorful ¿ Trap Box on alternating rows so players see it right on track
      if (rowIdx === 1 || rowIdx === 3) {
        const trapOffset = rowIdx === 1 ? 1.45 : -1.45;
        const trapPos = new THREE.Vector3(node.x + trapOffset, node.y + 1.2, zDist + 3.5);
        const trapMesh = this.buildColorfulTrapBoxMesh();
        trapMesh.position.copy(trapPos);
        this.scene.add(trapMesh);
        this.activeItemsOnTrack.push({
          mesh: trapMesh,
          type: 'fake_box',
          pos: trapPos,
          graceTimer: 0,
          owner: 'track',
        });
      }
    });
  }

  /** Build AI Mario Kart Competitor Karts (facing +Z) with real RiiStudio 3D Drivers */
  private buildAIRivals() {
    this.aiRivals = [];
    if (this.gameMode === 'time_trial') return;

    // Select 12 AI bot drivers excluding the player's current plugin
    const available = DEFAULT_PLUGINS.filter((p) => p.id !== this.driverPlugin.id);
    const mkwiiDrivers: DriverPlugin[] = [];
    for (let i = 0; i < 12; i++) {
      mkwiiDrivers.push(available[i % available.length]);
    }

    const wTireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const wGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.15 });
    const wGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 12);
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10);
    rimGeo.rotateZ(Math.PI / 2);

    mkwiiDrivers.forEach((driver, index) => {
      const group = new THREE.Group();
      const charId = driver.characterId || 'mb_mii_m';
      const riiInfo = getRiiModelById(charId);
      const colorStr = driver.primaryColor || riiInfo.primaryColor || '#3b82f6';
      const kartMat = this.createHubertMaterial(colorStr, 0.2, 0.5);

      // 3D Go-Kart Nose Fairing Bumper (+Z)
      const noseMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.75), kartMat);
      noseMesh.position.set(0, 0.34, 0.95);
      group.add(noseMesh);

      // 3D Kart Body Chassis
      const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 1.85), kartMat);
      bodyMesh.position.y = 0.34;
      bodyMesh.castShadow = !this.isSoftwareGl;
      group.add(bodyMesh);

      // Side Pods
      const leftPod = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 1.4), kartMat);
      leftPod.position.set(-0.85, 0.32, -0.05);
      const rightPod = leftPod.clone();
      rightPod.position.set(0.85, 0.32, -0.05);
      group.add(leftPod, rightPod);

      // Kart Wheels with Gold Rims
      [[-0.95, 0.38, 0.65], [0.95, 0.38, 0.65], [-0.98, 0.42, -0.85], [0.98, 0.42, -0.85]].forEach((pos) => {
        const wGroup = new THREE.Group();
        const tire = new THREE.Mesh(wGeo, wTireMat);
        const rim = new THREE.Mesh(rimGeo, wGoldMat);
        wGroup.add(tire, rim);
        wGroup.position.set(pos[0], pos[1], pos[2]);
        group.add(wGroup);
      });

      // Real RiiStudio 3D Character seated in AI Kart
      const seatMount = new THREE.Group();
      seatMount.position.set(0, 0.34, -0.2);
      group.add(seatMount);

      buildRiiStudioCharacterMesh(charId, {
        pose: 'drive',
        useHubertShader: true,
        targetHeight: 1.32,
        isLado: driver.id === 'lado_dog' || driver.name.toLowerCase().includes('lado'),
      })
        .then((charMesh) => {
          if (!this.isDestroyed) {
            seatMount.add(charMesh);
          }
        })
        .catch(() => {
          // keep kart chassis if asset load fails
        });

      // Stagger 12 AI bots across starting grid rows squarely on the track hitbox
      const gridRow = Math.floor(index / 2);
      const gridSide = index % 2 === 0 ? 1 : -1;
      const startZ = -10 - gridRow * 7;
      const startNode = this.getPathNodeAtZ(startZ);
      const startX = gridSide * 2.2;
      group.position.set(startNode.x + startX, startNode.y + 0.04, startZ);

      const balloonMeshes =
        this.gameMode === 'balloon_battle' ? this.attachKartBalloons(group, 3) : [];

      this.scene.add(group);
      this.aiRivals.push({
        id: `${driver.id}_bot_${index}`,
        characterId: charId,
        color: colorStr,
        group,
        mesh: bodyMesh,
        speed:
          (13 + Math.random() * 7) *
          ENGINE_CLASSES[this.engineCC].aiSpeedMultiplier *
          (this.gameMode === 'vs_race' ? 1.04 : 1.0),
        progressZ: startZ,
        lateralOffset: startX,
        lateralVel: 0,
        spinoutTimer: 0,
        driverName: driver.name,
        balloonsLeft: this.gameMode === 'balloon_battle' ? 3 : 0,
        balloonMeshes,
      });
    });
  }

  /** Helper: Pop 1 Balloon on an AI Rival during Balloon Battle */
  private popAIBalloon(ai: typeof this.aiRivals[number]) {
    if (this.gameMode !== 'balloon_battle' || ai.balloonsLeft <= 0) return;
    ai.balloonsLeft -= 1;
    const mesh = ai.balloonMeshes[ai.balloonsLeft];
    if (mesh) mesh.visible = false;
    this.battleScore += 1;
    if (ai.balloonsLeft === 0) {
      ai.group.visible = false;
    }
  }

  /** Helper: Pop 1 Player Balloon during Balloon Battle */
  private popPlayerBalloon() {
    if (this.gameMode !== 'balloon_battle' || this.playerBalloonsLeft <= 0) return;
    this.playerBalloonsLeft -= 1;
    const mesh = this.playerBalloons[this.playerBalloonsLeft];
    if (mesh) mesh.visible = false;
    if (this.playerBalloonsLeft <= 0) {
      this.phase = 'ENDED';
      sound.stopEngine();
      this.callbacks.onGameOver('¡Te quedaste sin globos en la Batalla!');
    }
  }

  /** Update Mario Kart Race Engine (Item Pickup, Drift, Mini-Turbo, AI Rivals & Laps) */
  private updateMarioKartEngine(dt: number, nowMs: number) {
    // 1. Rotate ? Item Boxes & Handle Collision
    const respawnMs = this.gameMode === 'vs_race' || this.gameMode === 'balloon_battle' ? 3800 : 8000;
    this.itemBoxes.forEach((box) => {
      box.rotation.y += 2.0 * dt;
      if (box.visible) {
        const dist = this.truckGroup.position.distanceTo(box.position);
        if (dist < 2.2) {
          box.visible = false;
          sound.playItemBoxHit();
          this.currentItem = getRandomKartItem();
          setTimeout(() => {
            if (!this.isDestroyed) box.visible = true;
          }, respawnMs);
        }
      }
    });

    // 2. Item Usage Handler
    if (this.drivingInputs.useItem && this.currentItem) {
      const itemType = this.currentItem.type;
      this.currentItem = null;
      this.drivingInputs.useItem = false;

      if (this.gameMode === 'time_trial' && itemType === 'mushroom') {
        this.mushroomsLeft = Math.max(0, this.mushroomsLeft - 1);
        if (this.mushroomsLeft > 0) {
          this.currentItem = KART_ITEMS.mushroom;
        }
      }

      if (itemType === 'mushroom') {
        this.boostTimer = 2.5;
        sound.playTurboBoost();
      } else if (itemType === 'star') {
        this.starTimer = 6.0;
        sound.playTurboBoost();
      } else if (itemType === 'banana') {
        const bananaGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 8);
        const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.2 });
        const bananaMesh = new THREE.Mesh(bananaGeo, bananaMat);
        const dropPos = this.truckGroup.position.clone().add(new THREE.Vector3(0, 0, -2.5));
        bananaMesh.position.copy(dropPos);
        this.scene.add(bananaMesh);
        this.activeItemsOnTrack.push({ mesh: bananaMesh, type: 'banana', pos: dropPos });
        sound.playCargoImpact(0.4);
      } else if (itemType === 'lightning') {
        sound.playItemBoxHit();
        this.aiRivals.forEach((ai) => {
          ai.group.scale.set(0.5, 0.5, 0.5);
          ai.progressZ = Math.max(0, ai.progressZ - 4);
          setTimeout(() => {
            if (!this.isDestroyed) ai.group.scale.set(1, 1, 1);
          }, 5000);
        });
      } else if (itemType === 'red_shell') {
        sound.playTurboBoost();
        // Hit closest rival ahead of player
        const playerZ = this.truckGroup.position.z;
        const target = this.aiRivals
          .filter((ai) => ai.progressZ > playerZ)
          .sort((a, b) => a.progressZ - b.progressZ)[0];
        if (target) {
          target.progressZ -= 12;
          target.spinoutTimer = 1.0;
          this.popAIBalloon(target);
          sound.playCargoImpact(0.8);
        }
      } else if (itemType === 'tnt_bomb') {
        sound.playCargoImpact(1.0);
        const playerZ = this.truckGroup.position.z;
        this.aiRivals.forEach((ai) => {
          if (Math.abs(ai.progressZ - playerZ) < 24) {
            ai.progressZ -= 10;
            ai.spinoutTimer = 1.1;
            this.popAIBalloon(ai);
          }
        });
      } else if (itemType === 'fake_box') {
        const backward = new THREE.Vector3(0, 0, -3.4).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          this.truckGroup.rotation.y
        );
        const dropPos = this.truckGroup.position.clone().add(backward);
        dropPos.y += 1.05;
        const trapMesh = this.buildColorfulTrapBoxMesh();
        trapMesh.position.copy(dropPos);
        this.scene.add(trapMesh);
        this.activeItemsOnTrack.push({
          mesh: trapMesh,
          type: 'fake_box',
          pos: dropPos,
          graceTimer: 1.2,
          owner: 'player',
        });
        sound.playCargoImpact(0.5);
      }
    }

    // 3. Drift & Mini-Turbo Handler
    if (this.drivingInputs.drift && Math.abs(this.steeringAngle) > 0.05) {
      this.driftTime += dt;
      this.wasDrifting = true;
      if (this.driftTime > 2.2) {
        this.driftSparks = 'orange';
      } else if (this.driftTime > 1.0) {
        this.driftSparks = 'blue';
      }
    } else {
      if (this.wasDrifting) {
        if (this.driftSparks === 'orange') {
          this.boostTimer = 2.0;
          sound.playTurboBoost();
        } else if (this.driftSparks === 'blue') {
          this.boostTimer = 1.0;
          sound.playTurboBoost();
        }
        this.wasDrifting = false;
        this.driftTime = 0;
        this.driftSparks = 'none';
      }
    }

    // Boost Timers & Visual Thrusters
    if (this.boostFireGroup) {
      if (this.boostTimer > 0 || this.starTimer > 0) {
        this.boostFireGroup.visible = true;
        const pulse = 1 + Math.sin(Date.now() * 0.03) * 0.25;
        this.boostFireGroup.scale.set(pulse, pulse, pulse * 1.35);
      } else {
        this.boostFireGroup.visible = false;
      }
    }

    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
      this.speed = Math.min(34 * ENGINE_CLASSES[this.engineCC].speedMultiplier, this.speed + 16 * dt);
    }
    if (this.starTimer > 0) {
      this.starTimer -= dt;
      this.speed = Math.min(32 * ENGINE_CLASSES[this.engineCC].speedMultiplier, this.speed + 12 * dt);
    }

    // Spinout recovery
    if (this.spinoutTimer > 0) {
      this.spinoutTimer -= dt;
      this.truckGroup.rotation.y += 12 * dt;
      this.speed = 2;
    }

    // Check Track Boost Pads & Hazard Collisions (Bananas & Colorful ¿ Boxes)
    for (let idx = this.activeItemsOnTrack.length - 1; idx >= 0; idx--) {
      const item = this.activeItemsOnTrack[idx];
      if (item.graceTimer && item.graceTimer > 0) {
        item.graceTimer -= dt;
      }

      if (item.type === 'fake_box') {
        item.mesh.rotation.y += 2.2 * dt;
        item.mesh.rotation.x += 0.65 * dt;
      }

      if (item.type === 'mushroom') {
        if (this.truckGroup.position.distanceTo(item.pos) < 2.6 && this.boostTimer <= 0.4) {
          this.boostTimer = 1.6;
          sound.playTurboBoost();
        }
        continue;
      }

      // Player collision with track hazard
      if (
        (!item.graceTimer || item.graceTimer <= 0) &&
        this.truckGroup.position.distanceTo(item.pos) < 1.85 &&
        this.spinoutTimer <= 0 &&
        this.starTimer <= 0
      ) {
        this.spinoutTimer = item.type === 'fake_box' ? 0.95 : 0.8;
        this.emitTireSmoke(item.pos.clone(), 'orange');
        sound.playCargoImpact(0.9);
        this.scene.remove(item.mesh);
        this.activeItemsOnTrack.splice(idx, 1);
        this.popPlayerBalloon();
        continue;
      }

      // AI rival collision with dropped hazards (bananas & colorful ¿ boxes)
      let hitAI = false;
      for (let aIdx = 0; aIdx < this.aiRivals.length; aIdx++) {
        const ai = this.aiRivals[aIdx];
        if (this.gameMode === 'balloon_battle' && ai.balloonsLeft <= 0) continue;
        if (item.owner === 'ai' && item.graceTimer && item.graceTimer > 0) continue;
        if (ai.spinoutTimer <= 0 && ai.group.position.distanceTo(item.pos) < 1.9) {
          ai.spinoutTimer = 1.15;
          ai.progressZ -= item.type === 'fake_box' ? 4.0 : 2.5;
          this.popAIBalloon(ai);
          this.emitTireSmoke(item.pos.clone(), 'orange');
          sound.playCargoImpact(0.65);
          this.scene.remove(item.mesh);
          this.activeItemsOnTrack.splice(idx, 1);
          hitAI = true;
          break;
        }
      }
      if (hitAI) continue;
    }

    // 3b. Track Obstacle & Prop Collisions (Cones, Crates, Boulders, Light Poles)
    for (let i = 0; i < this.collidables.length; i++) {
      const col = this.collidables[i];
      if (col.knocked) {
        if (col.mesh) {
          col.mesh.position.x += (col.vx || 0) * dt;
          col.mesh.position.y += (col.vy || 0) * dt;
          col.mesh.position.z += (col.vz || 0) * dt;
          col.vy = (col.vy || 0) - 24 * dt;
          col.mesh.rotation.x += 9 * dt;
          col.mesh.rotation.z += 7 * dt;
          if (col.mesh.position.y < col.y - 3) {
            col.mesh.visible = false;
          }
        }
        continue;
      }

      const dx = this.truckGroup.position.x - col.x;
      const dz = this.truckGroup.position.z - col.z;
      const minDist = 1.15 + col.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.max(0.05, Math.sqrt(distSq));
        const nx = dx / dist;
        const nz = dz / dist;

        if ((col.kind === 'cone' || col.kind === 'crate') && (this.starTimer > 0 || this.boostTimer > 0 || Math.abs(this.speed) > 19)) {
          col.knocked = true;
          col.vx = -nx * 8 + (Math.random() - 0.5) * 4;
          col.vy = 10;
          col.vz = Math.max(8, Math.abs(this.speed) * 0.9);
          this.speed *= 0.94;
          sound.playCargoImpact(0.55);
        } else {
          const push = minDist - dist + 0.05;
          this.truckGroup.position.x += nx * push;
          this.truckGroup.position.z += nz * push;
          this.lateralBumpVel += nx * 8.0;
          this.speed = this.speed >= 0 ? -Math.max(3.5, this.speed * 0.35) : 3.5;

          this.emitTireSmoke(this.truckGroup.position.clone().add(new THREE.Vector3(0, 0.5, 0)), 'orange');
          if (this.bumpCooldown <= 0) {
            sound.playCargoImpact(0.8);
            this.bumpCooldown = 0.28;
          }
        }
      }
    }

    // 4. Update AI Rivals Movement & Kart-to-Kart Collisions (Player <-> Bots & Bot <-> Bot)
    let aheadCount = 0;
    const playerZ = this.truckGroup.position.z;

    this.aiRivals.forEach((ai, idx) => {
      // Spinout recovery for hit bots
      if (ai.spinoutTimer > 0) {
        ai.spinoutTimer -= dt;
      }

      // Rubberbanding / Catch-up AI balance
      let effectiveSpeed = ai.spinoutTimer > 0 ? 4.0 : ai.speed;
      const distToPlayer = ai.progressZ - playerZ;

      if (ai.spinoutTimer <= 0) {
        if (distToPlayer < -25) {
          effectiveSpeed *= 1.2;
        } else if (distToPlayer > 35) {
          effectiveSpeed *= 0.88;
        }
      }

      ai.progressZ += effectiveSpeed * dt;
      if (this.gameMode === 'balloon_battle' && ai.progressZ >= this.level.distanceMeters - 10) {
        ai.progressZ = 10;
      }

      // Track pathfinding along interpolated winding nodes
      const road = this.getPathNodeAtZ(ai.progressZ);
      const turnAngle = Math.atan2(road.dx, Math.max(0.5, road.dz));

      if (ai.spinoutTimer > 0) {
        ai.group.rotation.y += 12 * dt;
      } else {
        ai.group.rotation.y = turnAngle * 0.85;
      }
      ai.group.rotation.z = -turnAngle * 0.25;

      // Smooth lateral lane weaving + collision bump offset
      const desiredLane = Math.sin(Date.now() * 0.0014 + idx * 1.5) * 2.1 + (idx % 2 === 0 ? 1.1 : -1.1);
      ai.lateralOffset = THREE.MathUtils.lerp(ai.lateralOffset, desiredLane, 2.2 * dt) + ai.lateralVel * dt;
      ai.lateralVel *= Math.exp(-7 * dt);
      ai.lateralOffset = THREE.MathUtils.clamp(ai.lateralOffset, -4.4, 4.4);

      ai.group.position.set(road.x + ai.lateralOffset, road.y, ai.progressZ);

      // AI Item Dropping (Bananas & Colorful ¿ Boxes)
      if (Math.random() < 0.0022 && ai.progressZ > playerZ && ai.progressZ < playerZ + 40) {
        if (Math.random() < 0.45) {
          const dropPos = ai.group.position.clone().add(new THREE.Vector3(0, 1.05, -2.5));
          const trapMesh = this.buildColorfulTrapBoxMesh();
          trapMesh.position.copy(dropPos);
          this.scene.add(trapMesh);
          this.activeItemsOnTrack.push({
            mesh: trapMesh,
            type: 'fake_box',
            pos: dropPos,
            graceTimer: 1.0,
            owner: 'ai',
          });
        } else {
          const bananaGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 8);
          const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.2 });
          const bananaMesh = new THREE.Mesh(bananaGeo, bananaMat);
          const dropPos = ai.group.position.clone().add(new THREE.Vector3(0, 0.2, -1.8));
          bananaMesh.position.copy(dropPos);
          this.scene.add(bananaMesh);
          this.activeItemsOnTrack.push({
            mesh: bananaMesh,
            type: 'banana',
            pos: dropPos,
            graceTimer: 0.8,
            owner: 'ai',
          });
        }
      }
    });

    // Pairwise Bot-to-Bot Kart Separation
    const botMinDist = 2.15;
    for (let i = 0; i < this.aiRivals.length; i++) {
      for (let j = i + 1; j < this.aiRivals.length; j++) {
        const a = this.aiRivals[i];
        const b = this.aiRivals[j];
        const dx = a.group.position.x - b.group.position.x;
        const dz = a.group.position.z - b.group.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < botMinDist * botMinDist) {
          const d = Math.max(0.05, Math.sqrt(dSq));
          const nx = dx / d;
          const nz = dz / d;
          const push = (botMinDist - d) * 0.5;
          a.lateralOffset = THREE.MathUtils.clamp(a.lateralOffset + nx * push, -4.4, 4.4);
          b.lateralOffset = THREE.MathUtils.clamp(b.lateralOffset - nx * push, -4.4, 4.4);
          a.progressZ += nz * push;
          b.progressZ -= nz * push;
          a.group.position.x += nx * push;
          a.group.position.z += nz * push;
          b.group.position.x -= nx * push;
          b.group.position.z -= nz * push;
        }
      }
    }

    // Player <-> AI Bot Kart Collisions
    const kartCollisionDist = 2.25;
    this.aiRivals.forEach((ai) => {
      const dx = this.truckGroup.position.x - ai.group.position.x;
      const dz = this.truckGroup.position.z - ai.group.position.z;
      const distSq = dx * dx + dz * dz;

      if (distSq < kartCollisionDist * kartCollisionDist) {
        const dist = Math.max(0.05, Math.sqrt(distSq));
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = kartCollisionDist - dist;

        if (this.starTimer > 0) {
          // Star power blasts rival karts out of the way
          ai.spinoutTimer = 1.15;
          ai.lateralVel -= nx * 12;
          ai.progressZ -= Math.max(2.5, Math.abs(nz) * 4.5);
          this.popAIBalloon(ai);
          sound.playCargoImpact(0.95);
        } else {
          // Separate both karts cleanly
          this.truckGroup.position.x += nx * overlap * 0.55;
          this.truckGroup.position.z += nz * overlap * 0.55;
          ai.lateralOffset = THREE.MathUtils.clamp(ai.lateralOffset - nx * overlap * 0.55, -4.4, 4.4);
          ai.progressZ -= nz * overlap * 0.55;
          ai.group.position.x -= nx * overlap * 0.55;
          ai.group.position.z -= nz * overlap * 0.55;

          // Arcade bounce & momentum transfer
          this.lateralBumpVel += nx * 8.5;
          ai.lateralVel -= nx * 8.5;
          if (nz < -0.35 && this.speed > ai.speed) {
            this.speed = Math.max(6, this.speed * 0.85);
            ai.progressZ += 0.45;
          }

          this.emitTireSmoke(
            this.truckGroup.position.clone().lerp(ai.group.position, 0.5).add(new THREE.Vector3(0, 0.45, 0)),
            'blue'
          );
          if (this.bumpCooldown <= 0) {
            sound.playCargoImpact(0.45);
            this.bumpCooldown = 0.22;
          }
        }
      }

      if (ai.progressZ > this.truckGroup.position.z) {
        aheadCount++;
      }
    });

    this.racePosition = 1 + aheadCount;

    // 5. Emit Race Progress Callback (throttled to ~12Hz unless critical state changed)
    const itemKey = this.currentItem?.type || '';
    const stateChanged =
      itemKey !== this.lastEmittedItemType ||
      this.currentLap !== this.lastEmittedLap ||
      this.racePosition !== this.lastEmittedPos ||
      this.driftSparks !== this.lastEmittedSparks;

    if (stateChanged || nowMs - this.lastProgressSyncTimeMs >= 80) {
      this.lastProgressSyncTimeMs = nowMs;
      this.lastEmittedItemType = itemKey;
      this.lastEmittedLap = this.currentLap;
      this.lastEmittedPos = this.racePosition;
      this.lastEmittedSparks = this.driftSparks;

      const totalMeters = Math.max(1, this.level.distanceMeters);
      const unsortedRacers = [
        {
          id: 'player',
          characterId: this.driverPlugin.characterId || 'mb_mii_m',
          name: this.driverPlugin.name,
          progressZ: playerZ,
          isPlayer: true,
          color: this.truckConfig.color || this.driverPlugin.primaryColor || '#0284c7',
        },
        ...this.aiRivals.map((ai) => ({
          id: ai.id,
          characterId: ai.characterId,
          name: ai.driverName,
          progressZ: ai.progressZ,
          isPlayer: false,
          color: ai.color,
        })),
      ];

      unsortedRacers.sort((a, b) => b.progressZ - a.progressZ);
      const standings: RaceStandingEntry[] = unsortedRacers.map((r, idx) => ({
        id: r.id,
        characterId: r.characterId,
        name: r.name,
        position: idx + 1,
        progressPct: Math.min(100, Math.max(0, (r.progressZ / totalMeters) * 100)),
        isPlayer: r.isPlayer,
        color: r.color,
      }));
      this.lastStandings = standings;

      if (this.callbacks.onRaceProgressChange) {
        this.callbacks.onRaceProgressChange({
          lap: this.currentLap,
          totalLaps: this.totalLaps,
          position: this.gameMode === 'time_trial' ? 1 : this.racePosition,
          heldItem: this.currentItem,
          isInvincible: this.starTimer > 0,
          isShrunk: this.isShrunk,
          isDrifting: this.wasDrifting,
          driftSparks: this.driftSparks,
          standings,
          gameMode: this.gameMode,
          balloonsLeft: this.playerBalloonsLeft,
          battleScore: this.battleScore,
          timeRemainingSec: Math.ceil(this.battleTimerSec),
          checkpointsPassed: this.checkpointsPassed,
          totalCheckpoints: this.checkpointGates.length,
          mushroomsLeft: this.mushroomsLeft,
        });
      }
    }
  }

  /** Interpolated track centerline & tangent at any Z coordinate (includes starting grid z < 0) */
  private getPathNodeAtZ(z: number): { x: number; y: number; dx: number; dz: number } {
    if (this.pathNodes.length === 0) return { x: 0, y: 0, dx: 0, dz: 1 };
    const span = Math.max(1, this.trackEndZ - this.trackStartZ);
    const t = Math.min(1, Math.max(0, (z - this.trackStartZ) / span));
    const exactIdx = t * (this.pathNodes.length - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(this.pathNodes.length - 1, i0 + 1);
    const alpha = exactIdx - i0;
    const n0 = this.pathNodes[i0];
    const n1 = this.pathNodes[i1];
    return {
      x: THREE.MathUtils.lerp(n0.x, n1.x, alpha),
      y: THREE.MathUtils.lerp(n0.y, n1.y, alpha),
      dx: n1.x - n0.x,
      dz: Math.max(0.01, n1.z - n0.z),
    };
  }

  /** Raycasted Solid Track Floor & Ramp Hitbox Height Helper */
  private getFloorHeightAt(x: number, currentY: number, z: number): number {
    const road = this.getPathNodeAtZ(z);
    const distFromCenter = Math.abs(x - road.x);
    const analyticalDeckY =
      distFromCenter < 5.6
        ? road.y + 0.04
        : road.y - 0.16 + (distFromCenter - 5.6) * 0.2;

    if (this.floorColliders.length > 0) {
      this._rayOrigin.set(x, Math.max(currentY, road.y) + 4.5, z);
      this.floorRaycaster.set(this._rayOrigin, this._downDir);
      const hits = this.floorRaycaster.intersectObjects(this.floorColliders, false);
      if (hits.length > 0) {
        const hitY = hits[0].point.y;
        return distFromCenter < 5.6 ? Math.max(hitY, road.y + 0.04) : hitY;
      }
    }
    return analyticalDeckY;
  }

  /** Calculate Terrain height helper */
  private getTerrainHeightAt(x: number, z: number): number {
    const road = this.getPathNodeAtZ(z);
    const distFromCenter = Math.abs(x - road.x);
    if (distFromCenter < 5.6) {
      return road.y + 0.04;
    }
    return road.y - 0.16 + (distFromCenter - 5.6) * 0.2;
  }

  /** Finish Race & Trigger Victory */
  private triggerLevelComplete() {
    this.phase = 'ENDED';
    sound.stopEngine();
    sound.playVictory();

    const elapsedSec = Math.floor((Date.now() - this.startTime) / 1000);
    const finalPosition =
      this.gameMode === 'balloon_battle'
        ? this.battleScore >= 3
          ? 1
          : this.battleScore >= 1
          ? 2
          : 3
        : this.gameMode === 'time_trial'
        ? 1
        : this.racePosition;
    const positionBonus = Math.max(0, (14 - finalPosition) * 200);
    const battleBonus = this.gameMode === 'balloon_battle' ? this.battleScore * 500 + this.playerBalloonsLeft * 250 : 0;
    const timeBonus = Math.max(0, (this.level.timeLimitSec - elapsedSec) * 10);
    const score = positionBonus + timeBonus + battleBonus;

    this.callbacks.onLevelComplete({
      timeSec: elapsedSec,
      position: finalPosition,
      score: Math.max(100, score),
      standings: this.lastStandings,
    });
  }

  private onWindowResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
    }
  }

  public destroy() {
    this.isDestroyed = true;
    sound.stopEngine();

    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.onWindowResize);

    this.smokeGeo.dispose();
    this.smokeParticles.forEach((p) => p.mat.dispose());
    this.rtxEnvTexture?.dispose();
    this.standardEnvTexture?.dispose();
    this.rtxRoadRoughnessTex?.dispose();
    this.composer?.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}
