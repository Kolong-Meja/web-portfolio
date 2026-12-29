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
	segments: 80
} satisfies Required<GlitchOrbOptions>;

const VERTICAL_FOV_DEG = 35;
const CAMERA_DISTANCE = 10.5;

export class GlitchOrb {
	private readonly renderer: THREE.WebGLRenderer;
	private readonly scene: THREE.Scene;
	private readonly camera: THREE.PerspectiveCamera;
	private readonly mesh: THREE.Mesh;
	private readonly material: THREE.ShaderMaterial;
	private readonly deep = new THREE.Color();
	private readonly crest = new THREE.Color();
	private side = 0;
	private resolution = 1;
	private sampleTime = 0;
	private frames = 0;
	private readonly radius: number;
	private elapsed = 0;
	private pointerActive = false;

	private hoverX = 0;
	private hoverY = 0;
	private targetHoverX = 0;
	private targetHoverY = 0;

	private readonly pointerNdc = new THREE.Vector2(0, 0);
	private touchInfluence = 0;
	private readonly ripples = Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -2));
	private lastRipple = 0;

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
			defines: { RIPPLE_COUNT: this.ripples.length },
			vertexShader: orbVertexShader,
			fragmentShader: orbFragmentShader,
			uniforms: {
				uTime: { value: 0 },
				uResolution: { value: 1 },
				uRipples: { value: this.ripples },
				uBaseColor: { value: new THREE.Color(opts.baseColor) },
				uRimColor: { value: new THREE.Color(opts.rimColor) },
				uHighlightColor: { value: new THREE.Color(opts.highlightColor) },
				uAccentColor: { value: new THREE.Color(opts.accentColor) },
				uPointer: { value: this.pointerNdc },
				uTouchInfluence: { value: 0 }
			}
		});

		this.mesh = new THREE.Mesh(geometry, this.material);
		this.mesh.position.y = opts.verticalOffset;
		this.scene.add(this.mesh);

		this.radius = opts.radius;
		this.deep.set(opts.baseColor);
		this.crest.set(opts.highlightColor);
	}

	setPalette(deep: string, crest: string): void {
		this.deep.set(deep);
		this.crest.set(crest);
		if (!this.elapsed) {
			this.material.uniforms.uBaseColor.value.copy(this.deep);
			this.material.uniforms.uHighlightColor.value.copy(this.crest);
		}
	}

	resize(width: number, height: number): void {
		if (this.disposed || width === 0 || height === 0) return;
		this.side = Math.min(width, height);
		const style = this.renderer.domElement.style;
		style.width = style.height = `${this.side}px`;
		this.updateResolution();
	}

	private updateResolution(): void {
		const pixels = Math.round(Math.min(this.side * window.devicePixelRatio, 1024) * this.resolution);
		this.renderer.setSize(pixels, pixels, false);
		this.material.uniforms.uResolution.value = pixels;
	}

	setPointer(x: number, y: number): void {
		// Include the moving rim; the fragment shader clips the light to the actual silhouette.
		const scale = this.camera.projectionMatrix.elements[5] / CAMERA_DISTANCE;
		if (Math.hypot(x, y - this.mesh.position.y * scale) > (this.radius + 0.42) * scale) {
			this.clearPointer();
			return;
		}
		const last = this.ripples[this.lastRipple];
		if (!this.pointerActive || (this.elapsed - last.z >= 0.24 && Math.hypot(x - last.x, y - last.y) > 0.035)) {
			this.lastRipple = (this.lastRipple + 1) % this.ripples.length;
			this.ripples[this.lastRipple].set(x, y, this.elapsed);
		}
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
		// Reduce fill cost under sustained load, not after a single slow frame.
		this.sampleTime += delta;
		this.frames++;
		if (this.sampleTime >= 1.5) {
			const fps = this.frames / this.sampleTime;
			const next = fps < 48 ? Math.max(0.55, this.resolution - 0.15)
				: fps > 58 ? Math.min(1, this.resolution + 0.05) : this.resolution;
			if (next !== this.resolution) {
				this.resolution = next;
				this.updateResolution();
			}
			this.frames = this.sampleTime = 0;
		}

		this.hoverX += (this.targetHoverX - this.hoverX) * Math.min(delta * 3, 1);
		this.hoverY += (this.targetHoverY - this.hoverY) * Math.min(delta * 3, 1);

		this.mesh.rotation.y = this.elapsed * 0.05 + this.hoverX * 0.3;
		this.mesh.rotation.x = this.hoverY * 0.2;
		const target = this.pointerActive ? 1 : 0;
		this.touchInfluence += (target - this.touchInfluence) * (1 - Math.exp(-delta * 10));

		this.material.uniforms.uTime.value = this.elapsed;
		const blend = 1 - Math.exp(-delta * 12);
		this.material.uniforms.uBaseColor.value.lerp(this.deep, blend);
		this.material.uniforms.uHighlightColor.value.lerp(this.crest, blend);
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
