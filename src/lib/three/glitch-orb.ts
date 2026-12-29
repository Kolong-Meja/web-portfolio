import * as THREE from 'three';
import { orbVertexShader, orbFragmentShader } from './shaders';

export interface GlitchOrbOptions {
	baseColor?: THREE.ColorRepresentation;
	rimColor?: THREE.ColorRepresentation;
	highlightColor?: THREE.ColorRepresentation;
	accentColor?: THREE.ColorRepresentation;
	radius?: number;
	verticalOffset?: number;
	segments?: number;
}

const DEFAULTS = {
	baseColor: '#0a0a0a',
	rimColor: '#242424',
	highlightColor: '#4a4a4a',
	accentColor: '#34d399',
	radius: 2.6,
	verticalOffset: 0.35,
	segments: 96
} satisfies Required<GlitchOrbOptions>;

const VERTICAL_FOV_DEG = 35;
const CAMERA_DISTANCE = 10.5;

export class GlitchOrb {
	private readonly renderer: THREE.WebGLRenderer;
	private readonly scene: THREE.Scene;
	private readonly camera: THREE.PerspectiveCamera;
	private readonly mesh: THREE.Mesh;
	private readonly material: THREE.ShaderMaterial;
	private readonly sphere: THREE.Sphere;
	private elapsed = 0;
	private pointerActive = false;
	private readonly raycaster = new THREE.Raycaster();

	private hoverX = 0;
	private hoverY = 0;
	private targetHoverX = 0;
	private targetHoverY = 0;

	private readonly pointerNdc = new THREE.Vector2(0, 0);
	private readonly localTouchPoint = new THREE.Vector3();
	private touchInfluence = 0;

	private disposed = false;

	constructor(canvas: HTMLCanvasElement, options: GlitchOrbOptions = {}) {
		const opts = { ...DEFAULTS, ...options };

		this.renderer = new THREE.WebGLRenderer({
			canvas,
			alpha: true,
			antialias: false,
			powerPreference: 'low-power'
		});

		this.scene = new THREE.Scene();
		this.camera = new THREE.PerspectiveCamera(VERTICAL_FOV_DEG, 1, 0.1, 100);
		this.camera.position.set(0, 0, CAMERA_DISTANCE);
		this.camera.updateMatrixWorld();

		const geometry = new THREE.SphereGeometry(opts.radius, opts.segments, opts.segments);
		this.material = new THREE.ShaderMaterial({
			vertexShader: orbVertexShader,
			fragmentShader: orbFragmentShader,
			uniforms: {
				uTime: { value: 0 },
				uHoverX: { value: 0 },
				uHoverY: { value: 0 },
				uBaseColor: { value: new THREE.Color(opts.baseColor) },
				uRimColor: { value: new THREE.Color(opts.rimColor) },
				uHighlightColor: { value: new THREE.Color(opts.highlightColor) },
				uAccentColor: { value: new THREE.Color(opts.accentColor) }, // ← baru
				uTouchPoint: { value: new THREE.Vector3(0, 0, 0) },
				uTouchInfluence: { value: 0 }
			}
		});

		this.mesh = new THREE.Mesh(geometry, this.material);
		this.mesh.position.y = opts.verticalOffset;
		this.scene.add(this.mesh);

		this.sphere = new THREE.Sphere(this.mesh.position, opts.radius);
	}

	resize(width: number, height: number): void {
		if (this.disposed || width === 0 || height === 0) return;
		this.camera.aspect = width / height;
		this.camera.zoom = Math.min(1, this.camera.aspect);
		this.camera.updateProjectionMatrix();
		const scale = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1200000 / (width * height)));
		this.renderer.setSize(width * scale, height * scale, false);
	}

	setPointer(x: number, y: number): void {
		this.pointerActive = true;
		this.targetHoverX = x;
		this.targetHoverY = y;
		this.pointerNdc.set(x, y);
	}

	clearPointer(): void {
		this.pointerActive = false;
		this.targetHoverX = this.targetHoverY = 0;
	}

	render(delta: number): void {
		if (this.disposed) return;
		this.elapsed += delta;

		this.hoverX += (this.targetHoverX - this.hoverX) * Math.min(delta * 3, 1);
		this.hoverY += (this.targetHoverY - this.hoverY) * Math.min(delta * 3, 1);

		this.mesh.rotation.y = this.elapsed * 0.05 + this.hoverX * 0.3;
		this.mesh.rotation.x = this.hoverY * 0.2;
		let target = 0;
		if (this.pointerActive) {
			this.raycaster.setFromCamera(this.pointerNdc, this.camera);
			const hit = this.raycaster.ray.intersectSphere(this.sphere, this.localTouchPoint);
			if (hit) {
				this.mesh.worldToLocal(hit);
				target = 1;
			}
		}
		this.touchInfluence += (target - this.touchInfluence) * Math.min(delta * 6, 1);

		this.material.uniforms.uTime.value = this.elapsed;
		this.material.uniforms.uHoverX.value = this.hoverX;
		this.material.uniforms.uHoverY.value = this.hoverY;
		this.material.uniforms.uTouchPoint.value.copy(this.localTouchPoint);
		this.material.uniforms.uTouchInfluence.value = this.touchInfluence;

		this.renderer.render(this.scene, this.camera);
	}

	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.mesh.geometry.dispose();
		this.material.dispose();
		this.renderer.dispose();
	}
}
