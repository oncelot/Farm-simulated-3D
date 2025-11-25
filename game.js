// ========================================
// FARM SIMULATOR 3D - Three.js Implementation
// ========================================

// Game State
const gameState = {
    currentVehicle: 'tractor',
    currentCrop: 'wheat',
    stats: {
        worked: 0,
        seeded: 0,
        money: 1000
    },
    fieldSize: 20,
    cellSize: 2,
    fields: new Map(),
    keys: {},
    mouseX: 0,
    mouseY: 0
};

// Crop Types with their properties
const cropTypes = {
    wheat: {
        name: 'Grano',
        icon: '🌾',
        color: 0xdaa520,
        growthTime: 5000,
        value: 50,
        height: 0.8
    },
    strawberry: {
        name: 'Fragole',
        icon: '🍓',
        color: 0xff0000,
        growthTime: 4000,
        value: 80,
        height: 0.3
    },
    broccoli: {
        name: 'Broccoli',
        icon: '🥦',
        color: 0x228b22,
        growthTime: 6000,
        value: 60,
        height: 0.5
    },
    watermelon: {
        name: 'Anguria',
        icon: '🍉',
        color: 0x00ff00,
        growthTime: 7000,
        value: 100,
        height: 0.4
    }
};

// Three.js Variables
let scene, camera, renderer, vehicle, ground;
let vehicleRotationSpeed = 0.05;
let cameraDistance = 15;
let cameraHeight = 10;
let cameraAngle = 0;
let cameraVerticalAngle = 0.5;
let isMouseDown = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Vehicle Types
const vehicles = {
    tractor: { color: 0xff0000, speed: 0.1, action: 'plow' },
    harvester: { color: 0xffff00, speed: 0.08, action: 'harvest' },
    seeder: { color: 0x00ff00, speed: 0.09, action: 'seed' }
};

// ========================================
// INITIALIZATION
// ========================================

function init() {
    // Setup Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 20, 100);

    // Setup Camera
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(0, cameraHeight, cameraDistance);
    camera.lookAt(0, 0, 0);

    // Setup Renderer
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Add Lights
    addLights();

    // Create Ground
    createGround();

    // Create Field Grid
    createFieldGrid();

    // Create Vehicle
    createVehicle();

    // Add Sky Elements
    addSkyElements();

    // Setup Event Listeners
    setupEventListeners();

    // Hide Loading Screen
    setTimeout(function() {
        document.getElementById('loading-screen').classList.add('hidden');
    }, 1000);

    // Start Animation Loop
    animate();
}

// ========================================
// SCENE SETUP
// ========================================

function addLights() {
    // Ambient Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // Directional Light (Sun)
    const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sunLight.position.set(50, 50, 50);
    sunLight.castShadow = true;
    sunLight.shadow.camera.left = -50;
    sunLight.shadow.camera.right = 50;
    sunLight.shadow.camera.top = 50;
    sunLight.shadow.camera.bottom = -50;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    scene.add(sunLight);

    // Hemisphere Light
    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x6b8e23, 0.4);
    scene.add(hemiLight);
}

function createGround() {
    // Main Ground
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x3d6b1f,
        roughness: 0.8
    });
    ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
}

function createFieldGrid() {
    const gridSize = gameState.fieldSize;
    const cellSize = gameState.cellSize;
    const startX = -(gridSize * cellSize) / 2;
    const startZ = -(gridSize * cellSize) / 2;

    // Create grid lines
    for (let i = 0; i <= gridSize; i++) {
        // Vertical lines
        const vGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(startX + i * cellSize, 0.05, startZ),
            new THREE.Vector3(startX + i * cellSize, 0.05, startZ + gridSize * cellSize)
        ]);
        const vLine = new THREE.Line(
            vGeometry,
            new THREE.LineBasicMaterial({ color: 0x8b7355, opacity: 0.3, transparent: true })
        );
        scene.add(vLine);

        // Horizontal lines
        const hGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(startX, 0.05, startZ + i * cellSize),
            new THREE.Vector3(startX + gridSize * cellSize, 0.05, startZ + i * cellSize)
        ]);
        const hLine = new THREE.Line(
            hGeometry,
            new THREE.LineBasicMaterial({ color: 0x8b7355, opacity: 0.3, transparent: true })
        );
        scene.add(hLine);
    }
}

function createVehicle() {
    vehicle = new THREE.Group();
    const vehicleData = vehicles[gameState.currentVehicle];

    // Materials
    const bodyMaterial = new THREE.MeshStandardMaterial({
        color: vehicleData.color,
        metalness: 0.7,
        roughness: 0.3
    });

    const blackMetalMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        metalness: 0.8,
        roughness: 0.4
    });

    // ===== CHASSIS & BODY =====

    // Lower Chassis with details
    const chassisGeometry = new THREE.BoxGeometry(1.5, 0.4, 2.4);
    const chassis = new THREE.Mesh(chassisGeometry, bodyMaterial);
    chassis.position.y = 0.65;
    chassis.castShadow = true;
    vehicle.add(chassis);

    // Chassis side panels with depth
    const sidePanelGeometry = new THREE.BoxGeometry(0.05, 0.35, 2.2);
    const leftPanel = new THREE.Mesh(sidePanelGeometry, bodyMaterial);
    leftPanel.position.set(-0.75, 0.7, 0);
    leftPanel.castShadow = true;
    vehicle.add(leftPanel);

    const rightPanel = new THREE.Mesh(sidePanelGeometry, bodyMaterial);
    rightPanel.position.set(0.75, 0.7, 0);
    rightPanel.castShadow = true;
    vehicle.add(rightPanel);

    // Engine Hood with contoured shape
    const hoodGeometry = new THREE.BoxGeometry(1.3, 0.7, 1.1);
    const hood = new THREE.Mesh(hoodGeometry, bodyMaterial);
    hood.position.set(0, 1.05, 1.05);
    hood.castShadow = true;
    vehicle.add(hood);

    // Hood ventilation grills
    for (let i = 0; i < 4; i++) {
        const ventGeometry = new THREE.BoxGeometry(0.8, 0.03, 0.08);
        const vent = new THREE.Mesh(ventGeometry, blackMetalMaterial);
        vent.position.set(0, 1.2 + i * 0.1, 0.7 + i * 0.15);
        vent.rotation.x = -0.3;
        vehicle.add(vent);
    }

    // Front Grille with depth
    const grilleGeometry = new THREE.BoxGeometry(1.0, 0.5, 0.12);
    const grille = new THREE.Mesh(grilleGeometry, blackMetalMaterial);
    grille.position.set(0, 0.95, 1.62);
    grille.castShadow = true;
    vehicle.add(grille);

    // Grille bars
    for (let i = 0; i < 5; i++) {
        const barGeometry = new THREE.BoxGeometry(0.03, 0.4, 0.08);
        const bar = new THREE.Mesh(barGeometry, new THREE.MeshStandardMaterial({
            color: 0x444444,
            metalness: 0.9
        }));
        bar.position.set(-0.3 + i * 0.15, 0.95, 1.65);
        vehicle.add(bar);
    }

    // Front Bumper
    const bumperGeometry = new THREE.BoxGeometry(1.4, 0.15, 0.2);
    const bumper = new THREE.Mesh(bumperGeometry, blackMetalMaterial);
    bumper.position.set(0, 0.5, 1.7);
    bumper.castShadow = true;
    vehicle.add(bumper);

    // ===== CABIN =====

    // Cabin frame
    const cabinFrameGeometry = new THREE.BoxGeometry(1.2, 1.0, 1.1);
    const cabinFrame = new THREE.Mesh(cabinFrameGeometry, new THREE.MeshStandardMaterial({
        color: 0x2a2a2a,
        metalness: 0.8,
        roughness: 0.2
    }));
    cabinFrame.position.set(0, 1.55, -0.05);
    cabinFrame.castShadow = true;
    vehicle.add(cabinFrame);

    // Cabin Windows (more realistic glass)
    const windowMaterial = new THREE.MeshStandardMaterial({
        color: 0x88ccff,
        transparent: true,
        opacity: 0.4,
        metalness: 0.95,
        roughness: 0.05
    });

    // Front windshield
    const windshieldGeometry = new THREE.BoxGeometry(1.15, 0.8, 0.05);
    const windshield = new THREE.Mesh(windshieldGeometry, windowMaterial);
    windshield.position.set(0, 1.6, 0.5);
    windshield.rotation.x = -0.1;
    vehicle.add(windshield);

    // Side windows
    const sideWindowGeometry = new THREE.BoxGeometry(0.05, 0.7, 0.9);
    const leftWindow = new THREE.Mesh(sideWindowGeometry, windowMaterial);
    leftWindow.position.set(-0.58, 1.6, -0.05);
    vehicle.add(leftWindow);

    const rightWindow = new THREE.Mesh(sideWindowGeometry, windowMaterial);
    rightWindow.position.set(0.58, 1.6, -0.05);
    vehicle.add(rightWindow);

    // Back window
    const backWindowGeometry = new THREE.BoxGeometry(1.15, 0.7, 0.05);
    const backWindow = new THREE.Mesh(backWindowGeometry, windowMaterial);
    backWindow.position.set(0, 1.6, -0.6);
    vehicle.add(backWindow);

    // Cabin Roof with lights
    const roofGeometry = new THREE.BoxGeometry(1.25, 0.12, 1.15);
    const roof = new THREE.Mesh(roofGeometry, bodyMaterial);
    roof.position.set(0, 2.1, -0.05);
    roof.castShadow = true;
    vehicle.add(roof);

    // Roof lights
    const roofLightGeometry = new THREE.BoxGeometry(0.15, 0.08, 0.1);
    const roofLightMaterial = new THREE.MeshStandardMaterial({
        color: 0xffaa00,
        emissive: 0xffaa00,
        emissiveIntensity: 0.3
    });
    const leftRoofLight = new THREE.Mesh(roofLightGeometry, roofLightMaterial);
    leftRoofLight.position.set(-0.3, 2.2, 0.5);
    vehicle.add(leftRoofLight);

    const rightRoofLight = new THREE.Mesh(roofLightGeometry, roofLightMaterial);
    rightRoofLight.position.set(0.3, 2.2, 0.5);
    vehicle.add(rightRoofLight);

    // ===== EXHAUST SYSTEM =====

    const exhaustMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        metalness: 0.9,
        roughness: 0.3
    });

    // Main exhaust pipe
    const exhaustGeometry = new THREE.CylinderGeometry(0.09, 0.09, 1.3, 12);
    const exhaust = new THREE.Mesh(exhaustGeometry, exhaustMaterial);
    exhaust.position.set(0.55, 1.55, 0.75);
    exhaust.castShadow = true;
    vehicle.add(exhaust);

    // Exhaust top with detail
    const exhaustTopGeometry = new THREE.CylinderGeometry(0.13, 0.09, 0.18, 12);
    const exhaustTop = new THREE.Mesh(exhaustTopGeometry, exhaustMaterial);
    exhaustTop.position.set(0.55, 2.3, 0.75);
    vehicle.add(exhaustTop);

    // ===== LIGHTS =====

    const lightMaterial = new THREE.MeshStandardMaterial({
        color: 0xffff00,
        emissive: 0xffffaa,
        emissiveIntensity: 0.8,
        metalness: 0.4,
        roughness: 0.2
    });

    // Front headlights with chrome rim
    const headlightHousingGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16);
    const headlightLensGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16);

    const leftHousing = new THREE.Mesh(headlightHousingGeo, blackMetalMaterial);
    leftHousing.rotation.z = Math.PI / 2;
    leftHousing.position.set(-0.45, 1.25, 1.58);
    vehicle.add(leftHousing);

    const leftLight = new THREE.Mesh(headlightLensGeo, lightMaterial);
    leftLight.rotation.z = Math.PI / 2;
    leftLight.position.set(-0.45, 1.25, 1.63);
    vehicle.add(leftLight);

    const rightHousing = new THREE.Mesh(headlightHousingGeo, blackMetalMaterial);
    rightHousing.rotation.z = Math.PI / 2;
    rightHousing.position.set(0.45, 1.25, 1.58);
    vehicle.add(rightHousing);

    const rightLight = new THREE.Mesh(headlightLensGeo, lightMaterial);
    rightLight.rotation.z = Math.PI / 2;
    rightLight.position.set(0.45, 1.25, 1.63);
    vehicle.add(rightLight);

    // Rear lights (red)
    const rearLightMaterial = new THREE.MeshStandardMaterial({
        color: 0xff0000,
        emissive: 0xff0000,
        emissiveIntensity: 0.5
    });

    const rearLightGeo = new THREE.BoxGeometry(0.15, 0.15, 0.08);
    const leftRearLight = new THREE.Mesh(rearLightGeo, rearLightMaterial);
    leftRearLight.position.set(-0.6, 0.8, -1.3);
    vehicle.add(leftRearLight);

    const rightRearLight = new THREE.Mesh(rearLightGeo, rearLightMaterial);
    rightRearLight.position.set(0.6, 0.8, -1.3);
    vehicle.add(rightRearLight);

    // ===== MIRRORS =====

    const mirrorMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        metalness: 0.95,
        roughness: 0.05
    });

    const mirrorArmGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8);
    const mirrorHousingGeo = new THREE.BoxGeometry(0.18, 0.25, 0.08);
    const mirrorGlassGeo = new THREE.BoxGeometry(0.15, 0.22, 0.02);

    // Left mirror
    const leftMirrorArm = new THREE.Mesh(mirrorArmGeo, blackMetalMaterial);
    leftMirrorArm.rotation.z = Math.PI / 4;
    leftMirrorArm.position.set(-0.7, 1.65, 0.25);
    vehicle.add(leftMirrorArm);

    const leftMirrorHousing = new THREE.Mesh(mirrorHousingGeo, blackMetalMaterial);
    leftMirrorHousing.position.set(-0.95, 1.8, 0.25);
    vehicle.add(leftMirrorHousing);

    const leftMirrorGlass = new THREE.Mesh(mirrorGlassGeo, mirrorMaterial);
    leftMirrorGlass.position.set(-0.96, 1.8, 0.25);
    vehicle.add(leftMirrorGlass);

    // Right mirror
    const rightMirrorArm = new THREE.Mesh(mirrorArmGeo, blackMetalMaterial);
    rightMirrorArm.rotation.z = -Math.PI / 4;
    rightMirrorArm.position.set(0.7, 1.65, 0.25);
    vehicle.add(rightMirrorArm);

    const rightMirrorHousing = new THREE.Mesh(mirrorHousingGeo, blackMetalMaterial);
    rightMirrorHousing.position.set(0.95, 1.8, 0.25);
    vehicle.add(rightMirrorHousing);

    const rightMirrorGlass = new THREE.Mesh(mirrorGlassGeo, mirrorMaterial);
    rightMirrorGlass.position.set(0.96, 1.8, 0.25);
    vehicle.add(rightMirrorGlass);

    // ===== WHEELS WITH TREAD =====

    const wheelMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        metalness: 0.2,
        roughness: 0.9
    });

    const rimMaterial = new THREE.MeshStandardMaterial({
        color: 0xcccccc,
        metalness: 0.9,
        roughness: 0.1
    });

    // Front Wheels (smaller)
    const frontWheelGroup1 = new THREE.Group();
    const frontTire1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.38, 24),
        wheelMaterial
    );
    frontTire1.castShadow = true;
    frontWheelGroup1.add(frontTire1);

    const frontRim1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8),
        rimMaterial
    );
    frontWheelGroup1.add(frontRim1);

    frontWheelGroup1.rotation.z = Math.PI / 2;
    frontWheelGroup1.position.set(-0.85, 0.42, 0.95);
    vehicle.add(frontWheelGroup1);
    vehicle.userData.frontLeftWheel = frontWheelGroup1;

    const frontWheelGroup2 = new THREE.Group();
    const frontTire2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.38, 24),
        wheelMaterial
    );
    frontTire2.castShadow = true;
    frontWheelGroup2.add(frontTire2);

    const frontRim2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.08, 8),
        rimMaterial
    );
    frontWheelGroup2.add(frontRim2);

    frontWheelGroup2.rotation.z = Math.PI / 2;
    frontWheelGroup2.position.set(0.85, 0.42, 0.95);
    vehicle.add(frontWheelGroup2);
    vehicle.userData.frontRightWheel = frontWheelGroup2;

    // Back Wheels (bigger)
    const backWheelGroup1 = new THREE.Group();
    const backTire1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.45, 24),
        wheelMaterial
    );
    backTire1.castShadow = true;
    backWheelGroup1.add(backTire1);

    const backRim1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.1, 8),
        rimMaterial
    );
    backWheelGroup1.add(backRim1);

    const hubCap1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: vehicleData.color, metalness: 0.8 })
    );
    backWheelGroup1.add(hubCap1);

    backWheelGroup1.rotation.z = Math.PI / 2;
    backWheelGroup1.position.set(-0.9, 0.65, -0.75);
    vehicle.add(backWheelGroup1);
    vehicle.userData.backLeftWheel = backWheelGroup1;

    const backWheelGroup2 = new THREE.Group();
    const backTire2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.45, 24),
        wheelMaterial
    );
    backTire2.castShadow = true;
    backWheelGroup2.add(backTire2);

    const backRim2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.1, 8),
        rimMaterial
    );
    backWheelGroup2.add(backRim2);

    const hubCap2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: vehicleData.color, metalness: 0.8 })
    );
    backWheelGroup2.add(hubCap2);

    backWheelGroup2.rotation.z = Math.PI / 2;
    backWheelGroup2.position.set(0.9, 0.65, -0.75);
    vehicle.add(backWheelGroup2);
    vehicle.userData.backRightWheel = backWheelGroup2;

    // ===== INTERIOR DETAILS =====

    // Steering wheel
    const steeringWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.035, 12, 24),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.6 })
    );
    steeringWheel.rotation.y = Math.PI / 2;
    steeringWheel.position.set(-0.18, 1.35, 0.42);
    vehicle.add(steeringWheel);

    // Seat with backrest
    const seatBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.15, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 })
    );
    seatBase.position.set(0.05, 1.15, -0.15);
    vehicle.add(seatBase);

    const seatBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.5, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 })
    );
    seatBack.position.set(0.05, 1.4, -0.35);
    vehicle.add(seatBack);

    // ===== HITCH =====

    const hitchBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.12, 0.12),
        blackMetalMaterial
    );
    hitchBar.position.set(0, 0.45, -1.35);
    hitchBar.castShadow = true;
    vehicle.add(hitchBar);

    vehicle.position.y = 0;
    vehicle.castShadow = true;
    scene.add(vehicle);
}

function addSkyElements() {
    // Clouds
    const cloudGeometry = new THREE.SphereGeometry(2, 8, 8);
    const cloudMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.7
    });

    for (let i = 0; i < 15; i++) {
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
        cloud.position.set(
            Math.random() * 100 - 50,
            20 + Math.random() * 20,
            Math.random() * 100 - 50
        );
        cloud.scale.set(
            1 + Math.random() * 2,
            0.5 + Math.random() * 0.5,
            1 + Math.random() * 2
        );
        scene.add(cloud);
    }

    // Trees around the field
    for (let i = 0; i < 20; i++) {
        createTree(
            Math.random() * 80 - 40,
            Math.random() * 80 - 40
        );
    }
}

function createTree(x, z) {
    // Avoid placing trees on the field
    if (Math.abs(x) < 25 && Math.abs(z) < 25) return;

    const tree = new THREE.Group();

    // Trunk
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 2, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a2511 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 1;
    trunk.castShadow = true;
    tree.add(trunk);

    // Foliage
    const foliageGeometry = new THREE.SphereGeometry(1.5, 8, 8);
    const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5016 });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = 3;
    foliage.castShadow = true;
    tree.add(foliage);

    tree.position.set(x, 0, z);
    scene.add(tree);
}

// ========================================
// GAME LOGIC
// ========================================

function getFieldKey(x, z) {
    return Math.floor(x) + ',' + Math.floor(z);
}

function getCurrentFieldCell() {
    const cellSize = gameState.cellSize;
    const gridX = Math.floor(vehicle.position.x / cellSize);
    const gridZ = Math.floor(vehicle.position.z / cellSize);
    return { x: gridX, z: gridZ, key: getFieldKey(gridX, gridZ) };
}

function workField() {
    const cell = getCurrentFieldCell();
    const vehicleData = vehicles[gameState.currentVehicle];
    const action = vehicleData.action;

    // Check if cell is within the field bounds
    const halfGrid = gameState.fieldSize / 2;
    if (Math.abs(cell.x) >= halfGrid || Math.abs(cell.z) >= halfGrid) {
        showFeedback('Fuori dal campo!');
        return;
    }

    const existingField = gameState.fields.get(cell.key);

    // Plow action
    if (action === 'plow') {
        if (!existingField) {
            const fieldMesh = createFieldMesh(cell.x, cell.z, 'plowed');
            gameState.fields.set(cell.key, { state: 'plowed', mesh: fieldMesh });
            gameState.stats.worked++;
            showFeedback('Terra arata! 🚜');
            updateStats();
        }
    }
    // Seed action
    else if (action === 'seed') {
        if (existingField && existingField.state === 'plowed') {
            scene.remove(existingField.mesh);
            if (existingField.plantGroup) {
                scene.remove(existingField.plantGroup);
            }
            const cropType = gameState.currentCrop;
            const fieldMesh = createFieldMesh(cell.x, cell.z, 'seeded', cropType);
            const plantGroup = createPlantGroup(cell.x, cell.z, cropType);
            gameState.fields.set(cell.key, {
                state: 'seeded',
                mesh: fieldMesh,
                plantGroup: plantGroup,
                cropType: cropType,
                plantedTime: Date.now()
            });
            gameState.stats.seeded++;
            const cropInfo = cropTypes[cropType];
            showFeedback(cropInfo.name + ' piantato! ' + cropInfo.icon);
            updateStats();
        } else {
            showFeedback('Devi prima arare la terra!');
        }
    }
    // Harvest action
    else if (action === 'harvest') {
        if (existingField && existingField.state === 'seeded') {
            const cropInfo = cropTypes[existingField.cropType];
            const moneyEarned = cropInfo.value;

            scene.remove(existingField.mesh);
            if (existingField.plantGroup) {
                scene.remove(existingField.plantGroup);
            }
            gameState.fields.delete(cell.key);
            gameState.stats.money += moneyEarned;
            gameState.stats.seeded--;
            showFeedback(cropInfo.name + ' raccolto! +' + moneyEarned + '💰');
            updateStats();
        } else {
            showFeedback('Niente da raccogliere qui!');
        }
    }
}

function createFieldMesh(gridX, gridZ, state, cropType) {
    const cellSize = gameState.cellSize;
    const geometry = new THREE.PlaneGeometry(cellSize * 0.95, cellSize * 0.95);

    let material;
    if (state === 'plowed') {
        material = new THREE.MeshStandardMaterial({
            color: 0x4a3319,
            roughness: 0.9
        });
    } else if (state === 'seeded') {
        material = new THREE.MeshStandardMaterial({
            color: 0x3a2410,
            roughness: 0.8
        });
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(
        gridX * cellSize + cellSize / 2,
        0.02,
        gridZ * cellSize + cellSize / 2
    );
    mesh.receiveShadow = true;

    scene.add(mesh);
    return mesh;
}

function createPlantGroup(gridX, gridZ, cropType) {
    const cellSize = gameState.cellSize;
    const plantGroup = new THREE.Group();

    const centerX = gridX * cellSize + cellSize / 2;
    const centerZ = gridZ * cellSize + cellSize / 2;

    // Create different plants based on crop type
    if (cropType === 'wheat') {
        // Wheat stalks - tall and thin
        for (let i = 0; i < 15; i++) {
            const stalkGroup = new THREE.Group();

            const stalk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.02, 0.03, 0.6, 4),
                new THREE.MeshStandardMaterial({ color: 0xdaa520, roughness: 0.8 })
            );
            stalk.position.y = 0.3;
            stalkGroup.add(stalk);

            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.06, 6, 6),
                new THREE.MeshStandardMaterial({ color: 0xf4a460 })
            );
            head.scale.set(1, 1.5, 1);
            head.position.y = 0.65;
            stalkGroup.add(head);

            stalkGroup.position.set(
                centerX + (Math.random() - 0.5) * cellSize * 0.8,
                0,
                centerZ + (Math.random() - 0.5) * cellSize * 0.8
            );
            stalkGroup.rotation.z = (Math.random() - 0.5) * 0.2;
            plantGroup.add(stalkGroup);
        }
    } else if (cropType === 'strawberry') {
        // Strawberry plants
        for (let i = 0; i < 8; i++) {
            const strawberryPlant = new THREE.Group();

            const leaves = new THREE.Mesh(
                new THREE.SphereGeometry(0.15, 8, 6),
                new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 0.9 })
            );
            leaves.scale.set(1, 0.5, 1);
            leaves.position.y = 0.1;
            strawberryPlant.add(leaves);

            const berryCount = 2 + Math.floor(Math.random() * 2);
            for (let j = 0; j < berryCount; j++) {
                const berry = new THREE.Mesh(
                    new THREE.SphereGeometry(0.05, 8, 8),
                    new THREE.MeshStandardMaterial({ color: 0xff0000, roughness: 0.6 })
                );
                berry.scale.set(1, 1.2, 1);
                berry.position.set(
                    (Math.random() - 0.5) * 0.15,
                    0.12 + Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.15
                );
                strawberryPlant.add(berry);
            }

            strawberryPlant.position.set(
                centerX + (Math.random() - 0.5) * cellSize * 0.7,
                0,
                centerZ + (Math.random() - 0.5) * cellSize * 0.7
            );
            plantGroup.add(strawberryPlant);
        }
    } else if (cropType === 'broccoli') {
        // Broccoli
        for (let i = 0; i < 6; i++) {
            const broccoliPlant = new THREE.Group();

            const stem = new THREE.Mesh(
                new THREE.CylinderGeometry(0.05, 0.08, 0.3, 8),
                new THREE.MeshStandardMaterial({ color: 0x8fbc8f, roughness: 0.7 })
            );
            stem.position.y = 0.15;
            broccoliPlant.add(stem);

            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.12, 12, 12),
                new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 1.0 })
            );
            head.position.y = 0.35;
            broccoliPlant.add(head);

            broccoliPlant.position.set(
                centerX + (Math.random() - 0.5) * cellSize * 0.7,
                0,
                centerZ + (Math.random() - 0.5) * cellSize * 0.7
            );
            plantGroup.add(broccoliPlant);
        }
    } else if (cropType === 'watermelon') {
        // Watermelon
        for (let i = 0; i < 4; i++) {
            const melonPlant = new THREE.Group();

            for (let j = 0; j < 5; j++) {
                const leaf = new THREE.Mesh(
                    new THREE.CircleGeometry(0.1, 8),
                    new THREE.MeshStandardMaterial({ color: 0x228b22, side: THREE.DoubleSide, roughness: 0.8 })
                );
                leaf.rotation.x = -Math.PI / 2;
                leaf.position.set(
                    (Math.random() - 0.5) * 0.3,
                    0.02,
                    (Math.random() - 0.5) * 0.3
                );
                melonPlant.add(leaf);
            }

            const melon = new THREE.Mesh(
                new THREE.SphereGeometry(0.2, 12, 12),
                new THREE.MeshStandardMaterial({ color: 0x006400, roughness: 0.6 })
            );
            melon.scale.set(1.2, 1, 1);
            melon.position.y = 0.12;
            melonPlant.add(melon);

            melonPlant.position.set(
                centerX + (Math.random() - 0.5) * cellSize * 0.6,
                0,
                centerZ + (Math.random() - 0.5) * cellSize * 0.6
            );
            plantGroup.add(melonPlant);
        }
    }

    plantGroup.position.set(0, 0, 0);
    scene.add(plantGroup);
    return plantGroup;
}

function showFeedback(message) {
    const feedback = document.getElementById('action-feedback');
    feedback.textContent = message;
    feedback.classList.add('show');
    setTimeout(function() {
        feedback.classList.remove('show');
    }, 1500);
}

function updateStats() {
    document.getElementById('worked-count').textContent = gameState.stats.worked;
    document.getElementById('seeded-count').textContent = gameState.stats.seeded;
    document.getElementById('money-count').textContent = gameState.stats.money;
}

function changeVehicle(vehicleType) {
    if (vehicles[vehicleType]) {
        gameState.currentVehicle = vehicleType;
        const vehicleData = vehicles[vehicleType];

        // Update all body-colored parts
        for (let i = 0; i < vehicle.children.length; i++) {
            const child = vehicle.children[i];
            if (child.material &&
                child.material.metalness > 0.5 &&
                child.material.roughness < 0.5 &&
                child.material.color.getHex() !== 0x1a1a1a &&
                child.material.color.getHex() !== 0x2a2a2a &&
                child.material.color.getHex() !== 0x333333) {
                child.material.color.setHex(vehicleData.color);
            }
        }

        showFeedback('Mezzo cambiato: ' + vehicleType + '!');
    }
}

function changeCrop(cropType) {
    if (cropTypes[cropType]) {
        gameState.currentCrop = cropType;
        const cropInfo = cropTypes[cropType];

        // Update UI
        const cropButtons = document.querySelectorAll('.crop-btn');
        for (let i = 0; i < cropButtons.length; i++) {
            const btn = cropButtons[i];
            btn.classList.remove('active');
            if (btn.dataset.crop === cropType) {
                btn.classList.add('active');
            }
        }

        showFeedback('Coltura: ' + cropInfo.name + ' ' + cropInfo.icon);
    }
}

// ========================================
// INPUT HANDLING
// ========================================

function setupEventListeners() {
    // Keyboard
    window.addEventListener('keydown', function(e) {
        gameState.keys[e.key.toLowerCase()] = true;

        // Space to work field
        if (e.key === ' ') {
            e.preventDefault();
            workField();
        }

        // Number keys to change vehicle
        if (e.key === '1') changeVehicle('tractor');
        if (e.key === '2') changeVehicle('harvester');
        if (e.key === '3') changeVehicle('seeder');

        // Number keys to change crops
        if (e.key === '4') changeCrop('wheat');
        if (e.key === '5') changeCrop('strawberry');
        if (e.key === '6') changeCrop('broccoli');
        if (e.key === '7') changeCrop('watermelon');
    });

    window.addEventListener('keyup', function(e) {
        gameState.keys[e.key.toLowerCase()] = false;
    });

    // Mouse for camera rotation (drag to rotate)
    window.addEventListener('mousedown', function(e) {
        // Only rotate with right mouse button or left mouse button
        if (e.button === 0 || e.button === 2) {
            isMouseDown = true;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        }
    });

    window.addEventListener('mouseup', function(e) {
        isMouseDown = false;
    });

    window.addEventListener('mousemove', function(e) {
        if (isMouseDown) {
            const deltaX = e.clientX - lastMouseX;
            const deltaY = e.clientY - lastMouseY;

            // Rotate camera around vehicle
            cameraAngle -= deltaX * 0.005;
            cameraVerticalAngle -= deltaY * 0.003;

            // Clamp vertical angle to prevent flipping
            cameraVerticalAngle = Math.max(0.1, Math.min(1.5, cameraVerticalAngle));

            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        }
    });

    // Mouse wheel for zoom
    window.addEventListener('wheel', function(e) {
        e.preventDefault();
        cameraDistance += e.deltaY * 0.01;
        cameraDistance = Math.max(5, Math.min(30, cameraDistance));
    }, { passive: false });

    // Prevent context menu on right click
    window.addEventListener('contextmenu', function(e) {
        e.preventDefault();
    });

    // Vehicle selection buttons
    const vehicleButtons = document.querySelectorAll('.vehicle-btn');
    for (let i = 0; i < vehicleButtons.length; i++) {
        const btn = vehicleButtons[i];
        btn.addEventListener('click', function() {
            for (let j = 0; j < vehicleButtons.length; j++) {
                vehicleButtons[j].classList.remove('active');
            }
            btn.classList.add('active');
            changeVehicle(btn.dataset.vehicle);
        });
    }

    // Crop selection buttons
    const cropButtons = document.querySelectorAll('.crop-btn');
    for (let i = 0; i < cropButtons.length; i++) {
        const btn = cropButtons[i];
        btn.addEventListener('click', function() {
            for (let j = 0; j < cropButtons.length; j++) {
                cropButtons[j].classList.remove('active');
            }
            btn.classList.add('active');
            gameState.currentCrop = btn.dataset.crop;
            const cropInfo = cropTypes[gameState.currentCrop];
            showFeedback('Coltura selezionata: ' + cropInfo.name + ' ' + cropInfo.icon);
        });
    }

    // Window resize
    window.addEventListener('resize', function() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Setup mobile controls
    setupMobileControls();
}

// ========================================
// MOBILE TOUCH CONTROLS
// ========================================

function setupMobileControls() {
    const joystickContainer = document.getElementById('joystick-container');
    const joystickStick = document.getElementById('joystick-stick');
    const actionBtn = document.getElementById('action-btn');
    const vehicleCycleBtn = document.getElementById('vehicle-cycle-btn');
    const cropCycleBtn = document.getElementById('crop-cycle-btn');

    if (!joystickContainer) return; // Exit if mobile controls not present

    // Virtual Joystick
    let joystickActive = false;
    let joystickCenter = { x: 0, y: 0 };
    let joystickOffset = { x: 0, y: 0 };

    joystickContainer.addEventListener('touchstart', function(e) {
        e.preventDefault();
        joystickActive = true;
        const rect = joystickContainer.getBoundingClientRect();
        joystickCenter = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2
        };
    });

    document.addEventListener('touchmove', function(e) {
        if (!joystickActive) return;
        e.preventDefault();

        const touch = e.touches[0];
        const deltaX = touch.clientX - joystickCenter.x;
        const deltaY = touch.clientY - joystickCenter.y;

        // Limit joystick movement
        const maxDistance = 40;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

        if (distance > maxDistance) {
            joystickOffset.x = (deltaX / distance) * maxDistance;
            joystickOffset.y = (deltaY / distance) * maxDistance;
        } else {
            joystickOffset.x = deltaX;
            joystickOffset.y = deltaY;
        }

        // Update stick position
        joystickStick.style.transform = 'translate(' + joystickOffset.x + 'px, ' + joystickOffset.y + 'px)';

        // Simulate keyboard input
        const threshold = 10;
        gameState.keys['w'] = joystickOffset.y < -threshold;
        gameState.keys['s'] = joystickOffset.y > threshold;
        gameState.keys['a'] = joystickOffset.x < -threshold;
        gameState.keys['d'] = joystickOffset.x > threshold;
    });

    document.addEventListener('touchend', function(e) {
        if (joystickActive) {
            joystickActive = false;
            joystickOffset = { x: 0, y: 0 };
            joystickStick.style.transform = 'translate(0px, 0px)';

            // Release all keys
            gameState.keys['w'] = false;
            gameState.keys['s'] = false;
            gameState.keys['a'] = false;
            gameState.keys['d'] = false;
        }
    });

    // Action button (work field)
    if (actionBtn) {
        actionBtn.addEventListener('touchstart', function(e) {
            e.preventDefault();
            workField();
        });
    }

    // Vehicle cycle button
    if (vehicleCycleBtn) {
        vehicleCycleBtn.addEventListener('touchstart', function(e) {
            e.preventDefault();
            const vehicles = ['tractor', 'harvester', 'seeder'];
            const currentIndex = vehicles.indexOf(gameState.currentVehicle);
            const nextIndex = (currentIndex + 1) % vehicles.length;
            changeVehicle(vehicles[nextIndex]);

            // Update button icon
            const icons = { tractor: '🚜', harvester: '🌾', seeder: '🌱' };
            vehicleCycleBtn.querySelector('span').textContent = icons[vehicles[nextIndex]];
        });
    }

    // Crop cycle button
    if (cropCycleBtn) {
        cropCycleBtn.addEventListener('touchstart', function(e) {
            e.preventDefault();
            const crops = ['wheat', 'strawberry', 'broccoli', 'watermelon'];
            const currentIndex = crops.indexOf(gameState.currentCrop);
            const nextIndex = (currentIndex + 1) % crops.length;
            changeCrop(crops[nextIndex]);

            // Update button icon
            const icons = { wheat: '🌾', strawberry: '🍓', broccoli: '🥦', watermelon: '🍉' };
            cropCycleBtn.querySelector('span').textContent = icons[crops[nextIndex]];
        });
    }

    // Touch camera rotation
    let touchStartX = 0;
    let touchStartY = 0;
    let isTouchRotating = false;

    const canvas = document.getElementById('game-canvas');

    canvas.addEventListener('touchstart', function(e) {
        if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            isTouchRotating = true;
        }
    });

    canvas.addEventListener('touchmove', function(e) {
        if (isTouchRotating && e.touches.length === 1) {
            const deltaX = e.touches[0].clientX - touchStartX;
            const deltaY = e.touches[0].clientY - touchStartY;

            cameraAngle -= deltaX * 0.005;
            cameraVerticalAngle -= deltaY * 0.003;
            cameraVerticalAngle = Math.max(0.1, Math.min(1.5, cameraVerticalAngle));

            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }

        // Pinch to zoom
        if (e.touches.length === 2) {
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            const distance = Math.sqrt(
                Math.pow(touch2.clientX - touch1.clientX, 2) +
                Math.pow(touch2.clientY - touch1.clientY, 2)
            );

            if (!canvas.dataset.lastPinchDistance) {
                canvas.dataset.lastPinchDistance = distance;
            } else {
                const delta = canvas.dataset.lastPinchDistance - distance;
                cameraDistance += delta * 0.05;
                cameraDistance = Math.max(5, Math.min(30, cameraDistance));
                canvas.dataset.lastPinchDistance = distance;
            }
        }
    });

    canvas.addEventListener('touchend', function(e) {
        isTouchRotating = false;
        if (e.touches.length < 2) {
            delete canvas.dataset.lastPinchDistance;
        }
    });
}

// ========================================
// ANIMATION LOOP
// ========================================

function animate() {
    requestAnimationFrame(animate);

    // Vehicle Movement
    const vehicleData = vehicles[gameState.currentVehicle];
    const speed = vehicleData.speed;
    let isMoving = false;

    if (gameState.keys['w']) {
        vehicle.position.x += Math.sin(vehicle.rotation.y) * speed;
        vehicle.position.z += Math.cos(vehicle.rotation.y) * speed;
        isMoving = true;
    }
    if (gameState.keys['s']) {
        vehicle.position.x -= Math.sin(vehicle.rotation.y) * speed;
        vehicle.position.z -= Math.cos(vehicle.rotation.y) * speed;
        isMoving = true;
    }
    if (gameState.keys['a']) {
        vehicle.rotation.y += vehicleRotationSpeed;
    }
    if (gameState.keys['d']) {
        vehicle.rotation.y -= vehicleRotationSpeed;
    }

    // Animate wheels when moving
    if (isMoving && vehicle.userData.frontLeftWheel) {
        const wheelRotationSpeed = speed * 2;
        vehicle.userData.frontLeftWheel.rotation.x += wheelRotationSpeed;
        vehicle.userData.frontRightWheel.rotation.x += wheelRotationSpeed;
        vehicle.userData.backLeftWheel.rotation.x += wheelRotationSpeed;
        vehicle.userData.backRightWheel.rotation.x += wheelRotationSpeed;
    }

    // Camera follows vehicle with mouse-controlled angle
    const cameraOffset = new THREE.Vector3(
        Math.sin(cameraAngle) * cameraDistance * Math.cos(cameraVerticalAngle),
        cameraDistance * Math.sin(cameraVerticalAngle) + 5,
        Math.cos(cameraAngle) * cameraDistance * Math.cos(cameraVerticalAngle)
    );

    camera.position.x += (vehicle.position.x + cameraOffset.x - camera.position.x) * 0.1;
    camera.position.y += (vehicle.position.y + cameraOffset.y - camera.position.y) * 0.1;
    camera.position.z += (vehicle.position.z + cameraOffset.z - camera.position.z) * 0.1;
    camera.lookAt(vehicle.position);

    // Render
    renderer.render(scene, camera);
}

// ========================================
// START GAME
// ========================================

window.addEventListener('DOMContentLoaded', init);

