import * as THREE from "three";

export class WorldEngine {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x090807);
        this.scene.fog = new THREE.Fog(0x090807, 8, 32);

        this.camera = new THREE.PerspectiveCamera(
            75,
            1,
            0.1,
            100
        );

        this.camera.position.set(0, 1.7, 8);

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: "high-performance"
        });

        this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        this.container.appendChild(this.renderer.domElement);

        this.clock = new THREE.Clock();
        this.callbacks = new Set();
        this.running = false;
        this.walls = [];

        this.scene.add(new THREE.HemisphereLight(0xb6b8c4, 0x241912, 1.1));

        const light = new THREE.DirectionalLight(0xffd7ad, 0.65);
        light.position.set(5, 10, 5);
        light.castShadow = true;
        this.scene.add(light);

        this.resize();
        this.resizeHandler = () => this.resize();
        window.addEventListener("resize", this.resizeHandler);
    }

    resize() {
        const width = this.container.clientWidth || innerWidth;
        const height = this.container.clientHeight || innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    add(object) {
        this.scene.add(object);
        return object;
    }

    addWall(x, y, z, width, height, depth) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, depth),
            new THREE.MeshStandardMaterial({
                color: 0x50443a,
                roughness: 0.95
            })
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        this.scene.add(mesh);
        this.walls.push(mesh);

        return mesh;
    }

    onUpdate(callback) {
        this.callbacks.add(callback);
        return () => this.callbacks.delete(callback);
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.clock.start();
        this.animate();
    }

    animate() {
        if (!this.running) return;

        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.05);

        for (const callback of this.callbacks) {
            try {
                callback(delta);
            } catch (error) {
                console.error("Update error:", error);
            }
        }

        this.renderer.render(this.scene, this.camera);
    }

    stop() {
        this.running = false;
    }

    destroy() {
        this.stop();
        window.removeEventListener("resize", this.resizeHandler);
        this.renderer.dispose();
        this.renderer.domElement.remove();
    }
}
