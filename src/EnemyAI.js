import * as THREE from "three";

export class EnemyAI {
    constructor(scene, player, options = {}) {
        this.scene = scene;
        this.player = player;
        this.speed = options.speed ?? 1.5;
        this.detectionRange = options.detectionRange ?? 10;
        this.attackRange = options.attackRange ?? 1.3;
        this.active = false;
        this.caught = () => {};
        this.colliders = options.colliders ?? [];

        this.group = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.38, 0.48, 1.4, 12),
            new THREE.MeshStandardMaterial({ color: 0x651d1d })
        );
        body.position.y = 1;
        body.castShadow = true;
        this.group.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xb4a49a })
        );
        head.position.y = 1.95;
        this.group.add(head);

        const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });

        for (const x of [-0.14, 0.14]) {
            const eye = new THREE.Mesh(
                new THREE.SphereGeometry(0.055, 8, 8),
                eyeMaterial
            );
            eye.position.set(x, 2, 0.32);
            this.group.add(eye);
        }

        this.scene.add(this.group);
        this.reset();
    }

    onCaught(callback) {
        this.caught = callback;
    }

    setActive(value) {
        this.active = value;
    }

    reset() {
        this.group.position.set(-8, 0, -8);
        this.active = false;
    }

    canMoveTo(x, z) {
        const box = new THREE.Box3(
            new THREE.Vector3(x - 0.3, 0, z - 0.3),
            new THREE.Vector3(x + 0.3, 2.2, z + 0.3)
        );

        for (const wall of this.colliders) {
            if (!wall.visible) continue;
            if (box.intersectsBox(new THREE.Box3().setFromObject(wall))) {
                return false;
            }
        }

        return true;
    }

    update(delta) {
        if (!this.active) return;

        const target = this.player.position;
        const dx = target.x - this.group.position.x;
        const dz = target.z - this.group.position.z;
        const distance = Math.hypot(dx, dz);

        if (distance > this.detectionRange) return;

        if (distance <= this.attackRange) {
            this.active = false;
            this.caught();
            return;
        }

        const step = this.speed * delta;
        const nextX = this.group.position.x + dx / distance * step;
        const nextZ = this.group.position.z + dz / distance * step;

        if (this.canMoveTo(nextX, this.group.position.z)) {
            this.group.position.x = nextX;
        } else if (this.canMoveTo(this.group.position.x, nextZ)) {
            this.group.position.z = nextZ;
        }

        if (this.canMoveTo(this.group.position.x, nextZ)) {
            this.group.position.z = nextZ;
        }

        this.group.lookAt(target.x, 0, target.z);
    }

    destroy() {
        this.scene.remove(this.group);
    }
}
