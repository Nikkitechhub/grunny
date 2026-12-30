import * as THREE from "three";

export class LightingSystem {
    constructor(camera) {
        this.camera = camera;
        this.enabled = false;

        this.light = new THREE.SpotLight(
            0xffffff,
            4,
            20,
            Math.PI / 7,
            0.4,
            1
        );

        this.light.position.set(0, 0, 0);
        this.light.target.position.set(0, 0, -1);

        camera.add(this.light);
        camera.add(this.light.target);

        this.light.visible = false;
    }

    toggleFlashlight() {
        this.enabled = !this.enabled;
        this.light.visible = this.enabled;
        return this.enabled;
    }

    setFlashlight(value) {
        this.enabled = Boolean(value);
        this.light.visible = this.enabled;
    }

    destroy() {
        this.camera.remove(this.light);
        this.camera.remove(this.light.target);
    }
}
