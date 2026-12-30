import * as THREE from "three";

export class HouseGenerator {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group();
        this.colliders = [];
        this.scene.add(this.group);

        this.build();
    }

    box(x, y, z, w, h, d, color = 0x504238) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshStandardMaterial({
                color,
                roughness: 0.95
            })
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        this.group.add(mesh);
        this.colliders.push(mesh);
        return mesh;
    }

    build() {
        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(24, 24),
            new THREE.MeshStandardMaterial({ color: 0x39312a })
        );

        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.group.add(floor);

        const ceiling = this.box(0, 4.1, 0, 24, 0.2, 24, 0x29231f);

        // Outer walls, with an exit gap in the front wall.
        this.box(-12, 2, 0, 0.5, 4, 24);
        this.box(12, 2, 0, 0.5, 4, 24);
        this.box(0, 2, 12, 24, 4, 0.5);

        this.box(-6.75, 2, -12, 10.5, 4, 0.5);
        this.box(6.75, 2, -12, 10.5, 4, 0.5);
        this.box(0, 3.7, -12, 3, 0.6, 0.5);

        // Internal walls.
        this.box(-5, 2, 0, 0.3, 4, 10);
        this.box(5, 2, -2, 0.3, 4, 10);
        this.box(0, 2, -4, 10, 4, 0.3);

        // Furniture.
        this.box(-8, 0.65, 7, 3, 1.3, 2, 0x493020);
        this.box(-8, 1.8, -7, 2, 3.6, 1, 0x302019);
        this.box(8, 0.6, -5, 2.5, 1.2, 1.5, 0x4c3022);
        this.box(3, 0.5, 7, 2, 1, 2, 0x493020);
    }

    getColliders() {
        return this.colliders;
    }

    destroy() {
        this.scene.remove(this.group);
    }
}
