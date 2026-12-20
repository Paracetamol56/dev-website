import * as d3 from 'd3';
import {
	clamp,
	lerp,
	toCielab,
	toCieluv,
	toHex,
	toHsl,
	toHsv,
	toLinear,
	toOklab,
	toXyz,
	type ColorMap,
	type Triple
} from './color';

const GRID = 18;
const PATH_POINTS = 320;
const PITCH = 0.32;
const MORPH_MS = 800;

const cube = ([r, g, b]: Triple): Triple => [
	(2 * r - g - b) / Math.sqrt(18),
	(g - b) / Math.sqrt(6),
	(r + g + b) / 3
];
const cylinder = ([hue, saturation, height]: Triple): Triple => {
	const angle = (hue * Math.PI) / 180;
	return [(saturation / 2) * Math.cos(angle), (saturation / 2) * Math.sin(angle), height];
};
const lab = ([L, a, b]: Triple): Triple => [a / 100, b / 100, L / 100];

interface Space {
	/** Right, depth and up, where up goes from dark (0) to light (1) */
	place: (c: Triple) => Triple;
	reach: number;
}

export const SPACES: Record<string, Space> = {
	sRGB: { place: cube, reach: 0.5 },
	'Linear RGB': { place: (c) => cube(toLinear(c)), reach: 0.5 },
	HSL: { place: (c) => cylinder(toHsl(c)), reach: 0.5 },
	HSV: { place: (c) => cylinder(toHsv(c)), reach: 0.5 },
	'CIE XYZ': {
		place: (c) => {
			const [X, Y, Z] = toXyz(c);
			return [X - Y, Y - Z, Y];
		},
		reach: 0.88
	},
	CIELAB: { place: (c) => lab(toCielab(c)), reach: 1.36 },
	CIELUV: { place: (c) => lab(toCieluv(c)), reach: 1.8 },
	OKLab: {
		place: (c) => {
			const [L, a, b] = toOklab(c);
			return [a, b, L];
		},
		reach: 0.34
	}
};

const steps = d3.range(GRID).map((i) => i / (GRID - 1));
const SURFACE = [
	...new Map(
		d3
			.cross(steps, steps)
			.flatMap(([u, v]) =>
				[0, 1].flatMap((k): Triple[] => [
					[k, u, v],
					[u, k, v],
					[u, v, k]
				])
			)
			.map((c) => [c.join(), c])
	).values()
];

export function createSolid(canvas: HTMLCanvasElement, map: ColorMap, spaceName: string) {
	const context = canvas.getContext('2d');
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let space = SPACES[spaceName];
	let path: Triple[] = [];
	let from: Triple[] = [];
	let to: Triple[] = [];
	let reach = [space.reach, space.reach];
	let morphStart = -Infinity;
	let yaw = 0.6;
	let touched = false;
	let visible = false;
	let last = 0;
	let frame = 0;

	const draw = (now: number) => {
		frame = 0;
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (!context || !width) return;
		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		context.scale(ratio, ratio);

		const progress = clamp((now - morphStart) / MORPH_MS);
		const eased = d3.easeCubicInOut(progress);
		const spinning = !touched && !still;
		if (spinning) yaw += Math.min(now - last, 50) * 0.00025;
		last = now;

		const [unitFrom, unitTo] = reach.map((r) =>
			Math.min(r < 0.4 ? 345 : 280, (width / 2 - 12) / r)
		);
		const unit = d3.interpolateNumber(unitFrom, unitTo)(eased);
		const points = to.map((target, i): Triple => {
			const [right, deep, up] = lerp(from[i], target, eased);
			const x = right * Math.cos(yaw) - deep * Math.sin(yaw);
			const y = right * Math.sin(yaw) + deep * Math.cos(yaw);
			return [
				width / 2 + x * unit,
				height / 2 - ((up - 0.5) * Math.cos(PITCH) + y * Math.sin(PITCH)) * unit,
				y
			];
		});

		const dot = ([x, y]: Triple, radius: number, fill: string) => {
			context.fillStyle = fill;
			context.beginPath();
			context.arc(x, y, radius, 0, 2 * Math.PI);
			context.fill();
		};
		context.globalAlpha = 0.5;
		for (const i of d3.sort(d3.range(SURFACE.length), (i) => -points[i][2]))
			dot(points[i], 2.6, toHex(SURFACE[i]));
		context.globalAlpha = 1;

		const line = points.slice(SURFACE.length);
		line.forEach((point) => dot(point, 8, '#11111b'));
		line.forEach((point, i) => dot(point, 6, toHex(path[i])));

		const { color, backgroundColor } = getComputedStyle(canvas);
		context.font = '600 14px Inter, sans-serif';
		context.lineWidth = 4;
		context.strokeStyle = backgroundColor;
		context.fillStyle = color;
		const label = ([x, y]: Triple, text: string) => {
			context.strokeText(text, x + 13, y + 5);
			context.fillText(text, x + 13, y + 5);
		};
		if (toHex(path[0]) === toHex(path[path.length - 1])) label(line[0], 'low = high');
		else {
			label(line[0], 'low');
			label(line[line.length - 1], 'high');
		}

		if (visible && (progress < 1 || spinning)) queue();
	};
	const queue = () => {
		if (!frame) frame = requestAnimationFrame(draw);
	};
	const place = () => [...SURFACE, ...path].map(space.place);

	const setMap = (next: ColorMap) => {
		path = d3.range(PATH_POINTS).map((i) => next(i / (PATH_POINTS - 1)));
		from = to = place();
		reach = [space.reach, space.reach];
		queue();
	};
	const setSpace = (name: string) => {
		if (SPACES[name] === space) return;
		reach = [space.reach, SPACES[name].reach];
		space = SPACES[name];
		from = to;
		to = place();
		morphStart = still ? -Infinity : performance.now();
		queue();
	};
	const turn = (angle: number) => {
		touched = true;
		yaw += angle;
		queue();
	};
	setMap(map);

	const resizer = new ResizeObserver(queue);
	resizer.observe(canvas);
	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (visible) queue();
	});
	observer.observe(canvas);
	d3.select(canvas).call(
		d3.drag<HTMLCanvasElement, unknown>().on('drag', (event) => turn(event.dx * 0.008))
	);

	return {
		setMap,
		setSpace,
		turn,
		destroy() {
			cancelAnimationFrame(frame);
			resizer.disconnect();
			observer.disconnect();
		}
	};
}
