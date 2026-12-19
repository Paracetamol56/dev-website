const BACKGROUND = [12, 8, 22];
const LINE_COLOR = [173 / 255, 86 / 255, 227 / 255];

export const HEADER = { aperture: 0.085, focus: 1.7, width: 1400, height: 700 };

export function blurRadius(depth: number, focus: number, aperture: number, focal: number) {
	return focal * aperture * Math.abs(1 / focus - 1 / depth);
}

/** Same computation as the fragment shader: x runs along the line, y across it */
export function lineLight(x: number, y: number, length: number, radius: number, width: number) {
	const chord = Math.sqrt(Math.max(radius * radius - y * y, 0));
	const covered = Math.max(Math.min(length, x + chord) - Math.max(0, x - chord), 0);
	return { chord, covered, light: (width * covered) / (Math.PI * radius * radius) };
}

export function compress(light: number) {
	return 1 - Math.exp(-light * 1.25);
}

/** Fills a canvas with the light returned for each point, in CSS pixels */
export function paint(
	canvas: HTMLCanvasElement,
	width: number,
	height: number,
	lightAt: (x: number, y: number) => number
) {
	const ratio = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = Math.max(1, Math.round(width * ratio));
	canvas.height = Math.max(1, Math.round(height * ratio));
	const context = canvas.getContext('2d');
	if (!context) return;
	const image = context.createImageData(canvas.width, canvas.height);
	for (let j = 0, k = 0; j < canvas.height; j++) {
		for (let i = 0; i < canvas.width; i++, k += 4) {
			const light = lightAt((i + 0.5) / ratio, (j + 0.5) / ratio);
			for (let c = 0; c < 3; c++) {
				const value = compress(light * LINE_COLOR[c]);
				image.data[k + c] = BACKGROUND[c] + value * (255 - BACKGROUND[c]);
			}
			image.data[k + 3] = 255;
		}
	}
	context.putImageData(image, 0, 0);
}
