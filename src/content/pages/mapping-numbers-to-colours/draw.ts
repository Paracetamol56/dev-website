import { clamp, type ColorMap } from './color';

const LEVELS = 512;

export interface Field {
	width: number;
	height: number;
	values: Float32Array;
}

function createField(width: number, height: number, valueAt: (x: number, y: number) => number) {
	const values = Float32Array.from({ length: width * height }, (_, i) =>
		valueAt((i % width) / (width - 1), Math.floor(i / width) / (height - 1))
	);
	return { width, height, values };
}

const bump = (x: number, y: number, cx: number, cy: number, radius: number) =>
	Math.exp(-(((x - cx) * 2.2) ** 2 + (y - cy) ** 2) / radius ** 2);

export const HILLS: Field = createField(880, 400, (x, y) =>
	Math.min(
		1,
		0.04 +
			0.93 * bump(x, y, 0.3, 0.45, 0.36) +
			0.55 * bump(x, y, 0.6, 0.7, 0.28) +
			0.35 * bump(x, y, 0.82, 0.3, 0.26)
	)
);

export const HILL_AND_HOLLOW: Field = createField(
	360,
	180,
	(x, y) =>
		0.5 + 0.48 * bump(x * 0.9, y, 0.24, 0.5, 0.36) - 0.48 * bump(x * 0.9, y, 0.66, 0.5, 0.36)
);

export function paintField(canvas: HTMLCanvasElement, field: Field, map: ColorMap) {
	const colors = Array.from({ length: LEVELS }, (_, i) => map(i / (LEVELS - 1)));
	canvas.width = field.width;
	canvas.height = field.height;
	const context = canvas.getContext('2d');
	if (!context) return;
	const image = context.createImageData(field.width, field.height);
	field.values.forEach((value, i) => {
		const color = colors[Math.round(clamp(value) * (LEVELS - 1))];
		for (let c = 0; c < 3; c++) image.data[4 * i + c] = color[c] * 255;
		image.data[4 * i + 3] = 255;
	});
	context.putImageData(image, 0, 0);
}

export const SCALE: Field = createField(720, 2, (x) => x);
