import shape from './header-shape.json';
import {
	ACCENT_COLORS,
	PALETTE,
	cameraAxes,
	createLensRenderer,
	normalize,
	type Vec3
} from './lensRenderer';

export interface SceneState {
	time: number;
	orbit: [number, number];
	focus: number;
	aperture: number;
	outline: boolean;
}

const CAMERA_DIRECTION = normalize([1.996, -1.097, 2.446]);
const CAMERA_DISTANCE = 2.75;
const LENS = 27 / 36;
const PARTICLE_COUNT = 160;

function fromInitialView(x: number, y: number, depth: number): Vec3 {
	const eye = CAMERA_DIRECTION.map((c) => c * CAMERA_DISTANCE) as Vec3;
	const { right, up, forward } = cameraAxes(eye);
	return [0, 1, 2].map((i) => eye[i] + right[i] * x + up[i] * y + forward[i] * depth) as Vec3;
}

function icosphereSegments() {
	const t = (1 + Math.sqrt(5)) / 2;
	const corners = (
		[
			[-1, t, 0],
			[1, t, 0],
			[-1, -t, 0],
			[1, -t, 0],
			[0, -1, t],
			[0, 1, t],
			[0, -1, -t],
			[0, 1, -t],
			[t, 0, -1],
			[t, 0, 1],
			[-t, 0, -1],
			[-t, 0, 1]
		] as Vec3[]
	).map(normalize);
	const isNeighbour = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.1;
	const middle = (a: Vec3, b: Vec3) => normalize([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);

	const segments: number[] = [];
	corners.forEach((a, i) =>
		corners.forEach((b, j) => {
			if (j <= i || !isNeighbour(a, b)) return;
			segments.push(...a, ...middle(a, b), ...middle(a, b), ...b);
			corners.forEach((c, k) => {
				if (k <= j || !isNeighbour(a, c) || !isNeighbour(b, c)) return;
				const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
				segments.push(...ab, ...bc, ...bc, ...ca, ...ca, ...ab);
			});
		})
	);
	return segments;
}

export function createScene(canvas: HTMLCanvasElement) {
	const renderer = createLensRenderer(canvas);
	if (!renderer) return null;

	const shapeLines = renderer.createLines(
		shape.edges.flatMap((i) => shape.vertices.slice(i * 3, i * 3 + 3))
	);
	const sphereLines = renderer.createLines(icosphereSegments());
	const dust = renderer.createDots(
		Array.from({ length: PARTICLE_COUNT }, () => {
			const depth = 0.8 + Math.random() * 4.7;
			return {
				center: fromInitialView(
					(Math.random() - 0.5) * depth * 1.9,
					(Math.random() - 0.5) * depth * 1.5,
					depth
				),
				color: ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)],
				seed: Math.random()
			};
		})
	);
	const leftSphere = fromInitialView(-1.28, 0.64, 2.5);
	const rightSphere = fromInitialView(1.82, -0.33, 2.95);

	return {
		resize: renderer.resize,
		destroy: renderer.destroy,

		render({ time, orbit, focus, aperture, outline }: SceneState) {
			const focal = LENS * Math.max(canvas.width, canvas.height * 0.75);
			const yaw = Math.atan2(CAMERA_DIRECTION[1], CAMERA_DIRECTION[0]) + orbit[0];
			const pitch = Math.min(Math.max(Math.asin(CAMERA_DIRECTION[2]) + orbit[1], -1.4), 1.4);
			const eye: Vec3 = [
				Math.cos(pitch) * Math.cos(yaw) * CAMERA_DISTANCE,
				Math.cos(pitch) * Math.sin(yaw) * CAMERA_DISTANCE,
				Math.sin(pitch) * CAMERA_DISTANCE
			];
			const style = { thickness: 0.0026, colorAxis: [-0.6, 0, 1] as Vec3 };
			const { blue, purple, pink } = PALETTE;

			renderer.begin({ eye, focal, focus, aperture, fade: 0.28, outline });
			renderer.drawLines(shapeLines, {
				...style,
				colors: [purple, pink],
				angles: [time * 0.035, Math.sin(time * 0.11) * 0.05]
			});
			renderer.drawLines(sphereLines, {
				...style,
				colors: [blue, purple],
				angles: [time * -0.06, 0.4 + time * 0.03],
				position: leftSphere,
				scale: 0.46
			});
			renderer.drawLines(sphereLines, {
				...style,
				colors: [purple, pink],
				angles: [time * 0.05, 1.1 - time * 0.025],
				position: rightSphere,
				scale: 0.53
			});
			if (!outline) renderer.drawDots(dust, { size: [0.0016, 0.0022], time, drift: 0.12 });
			renderer.end();
		}
	};
}
