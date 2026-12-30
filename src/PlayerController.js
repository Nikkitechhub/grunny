import * as THREE from "three";

export class PlayerController {
    constructor(camera, container, colliders = []) {
        this.camera = camera;
        this.container = container;
        this.position = camera.position;
        this.colliders = colliders;

        this.keys = {};
        this.yaw = 0;
        this.pitch = 0;
        this.speed = 3.5;
        this.sprintSpeed = 5.5;
        this.mouseSensitivity = 0.002;
        this.isLocked = false;
        this.mobileControlEnabled = false;
        this.sprinting = false;

        this.onMouseMove = event => {
            if (!this.isLocked) return;
            this.rotate(event.movementX, event.movementY);
        };

        this.onLockChange = () => {
            this.isLocked =
                document.pointerLockElement === this.container;
        };

        document.addEventListener("mousemove", this.onMouseMove);
        document.addEventListener("pointerlockchange", this.onLockChange);
    }

    rotate(dx, dy) {
        this.yaw -= dx * this.mouseSensitivity;
        this.pitch -= dy * this.mouseSensitivity;
        this.pitch = THREE.MathUtils.clamp(this.pitch, -1.35, 1.35);
        this.updateCameraRotation();
    }

    updateCameraRotation() {
        this.camera.rotation.order = "YXZ";
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
    }

    lockPointer() {
        if (matchMedia("(pointer:fine)").matches) {
            this.container.requestPointerLock?.();
        }
    }

    unlockPointer() {
        if (document.pointerLockElement) {
            document.exitPointerLock?.();
        }
    }

    setColliders(objects) {
        this.colliders = objects;
    }

    canMoveTo(x, z) {
        const radius = 0.32;
        if (x < -11.5 || x > 11.5 || z < -11.5 || z > 11.5) {
            return false;
        }

        const box = new THREE.Box3(
            new THREE.Vector3(x - radius, 0, z - radius),
            new THREE.Vector3(x + radius, 1.9, z + radius)
        );

        for (const object of this.colliders) {
            if (!object.visible) continue;

            const obstacle = new THREE.Box3().setFromObject(object);
            if (box.intersectsBox(obstacle)) return false;
        }

        return true;
    }

    update(delta) {
        if (!this.isLocked && !this.mobileControlEnabled) return;

        const forward = new THREE.Vector3(
            -Math.sin(this.yaw), 0, -Math.cos(this.yaw)
        );

        const right = new THREE.Vector3(
            Math.cos(this.yaw), 0, -Math.sin(this.yaw)
        );

        const movement = new THREE.Vector3();

        if (this.keys.KeyW) movement.add(forward);
        if (this.keys.KeyS) movement.sub(forward);
        if (this.keys.KeyD) movement.add(right);
        if (this.keys.KeyA) movement.sub(right);

        if (movement.lengthSq() === 0) return;

        movement.normalize();

        const speed = this.sprinting || this.keys.ShiftLeft
            ? this.sprintSpeed
            : this.speed;

        movement.multiplyScalar(speed * delta);

        const x = this.position.x + movement.x;
        const z = this.position.z + movement.z;

        if (this.canMoveTo(x, this.position.z)) {
            this.position.x = x;
        }

        if (this.canMoveTo(this.position.x, z)) {
            this.position.z = z;
        }
    }

    destroy() {
        document.removeEventListener("mousemove", this.onMouseMove);
        document.removeEventListener("pointerlockchange", this.onLockChange);
    }
}
