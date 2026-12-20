import * as d3 from 'd3';

export type Triple = [number, number, number];
export type ColorMap = (t: number) => Triple;
type Matrix = [Triple, Triple, Triple];

const { abs, atan2, cbrt, cos, hypot, max, min, sign, sin } = Math;
const DEGREES = 180 / Math.PI;

export const clamp = (value: number, low = 0, high = 1) => min(max(value, low), high);
const each = (c: Triple, f: (value: number, i: number) => number) => c.map(f) as Triple;
const multiply = (m: Matrix, v: Triple) =>
	m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]) as Triple;
export const lerp = (a: Triple, b: Triple, t: number) => each(a, (v, i) => v + (b[i] - v) * t);

export const toLinear = (c: Triple) =>
	each(c, (v) => (abs(v) <= 0.04045 ? v / 12.92 : sign(v) * ((abs(v) + 0.055) / 1.055) ** 2.4));
const fromLinear = (c: Triple) =>
	each(c, (v) =>
		abs(v) <= 0.0031308 ? v * 12.92 : sign(v) * (1.055 * abs(v) ** (1 / 2.4) - 0.055)
	);

const RGB_TO_LMS: Matrix = [
	[0.4122214708, 0.5363325363, 0.0514459929],
	[0.2119034982, 0.6806995451, 0.1073969566],
	[0.0883024619, 0.2817188376, 0.6299787005]
];
const LMS_TO_OKLAB: Matrix = [
	[0.2104542553, 0.793617785, -0.0040720468],
	[1.9779984951, -2.428592205, 0.4505937099],
	[0.0259040371, 0.7827717662, -0.808675766]
];
const OKLAB_TO_LMS: Matrix = [
	[1, 0.3963377774, 0.2158037573],
	[1, -0.1055613458, -0.0638541728],
	[1, -0.0894841775, -1.291485548]
];
const LMS_TO_RGB: Matrix = [
	[4.0767416621, -3.3077115913, 0.2309699292],
	[-1.2684380046, 2.6097574011, -0.3413193965],
	[-0.0041960863, -0.7034186147, 1.707614701]
];

export const toOklab = (c: Triple) =>
	multiply(LMS_TO_OKLAB, each(multiply(RGB_TO_LMS, toLinear(c)), cbrt));
const fromOklab = (c: Triple) =>
	fromLinear(
		multiply(
			LMS_TO_RGB,
			each(multiply(OKLAB_TO_LMS, c), (v) => v ** 3)
		)
	);

const toOklch = (c: Triple): Triple => {
	const [L, a, b] = toOklab(c);
	return [L, hypot(a, b), (atan2(b, a) * DEGREES + 360) % 360];
};
const fromOklch = ([L, C, h]: Triple) => fromOklab([L, C * cos(h / DEGREES), C * sin(h / DEGREES)]);

const RGB_TO_XYZ: Matrix = [
	[0.4124564, 0.3575761, 0.1804375],
	[0.2126729, 0.7151522, 0.072175],
	[0.0193339, 0.119192, 0.9503041]
];
const XYZ_TO_RGB: Matrix = [
	[3.2404542, -1.5371385, -0.4985314],
	[-0.969266, 1.8760108, 0.041556],
	[0.0556434, -0.2040259, 1.0572252]
];
const WHITE: Triple = [0.95047, 1, 1.08883];
const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;
const compress = (t: number) => (t > EPSILON ? cbrt(t) : (KAPPA * t + 16) / 116);
const expand = (t: number) => (t ** 3 > EPSILON ? t ** 3 : (116 * t - 16) / KAPPA);

export const toXyz = (c: Triple) => each(multiply(RGB_TO_XYZ, toLinear(c)), (v, i) => v / WHITE[i]);
export const toCielab = (c: Triple): Triple => {
	const [x, y, z] = each(toXyz(c), compress);
	return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const fromCielab = ([L, a, b]: Triple) => {
	const y = (L + 16) / 116;
	return fromLinear(
		multiply(
			XYZ_TO_RGB,
			each([y + a / 500, y, y - b / 200], (v, i) => expand(v) * WHITE[i])
		)
	);
};
export const toCieluv = (c: Triple): Triple => {
	const [X, Y, Z] = multiply(RGB_TO_XYZ, toLinear(c));
	const sum = X + 15 * Y + 3 * Z;
	if (sum < 1e-9) return [0, 0, 0];
	const whiteSum = WHITE[0] + 15 * WHITE[1] + 3 * WHITE[2];
	const L = 116 * compress(Y) - 16;
	return [
		L,
		13 * L * ((4 * X) / sum - (4 * WHITE[0]) / whiteSum),
		13 * L * ((9 * Y) / sum - (9 * WHITE[1]) / whiteSum)
	];
};

export const toHsl = ([r, g, b]: Triple): Triple => {
	const high = max(r, g, b);
	const delta = high - min(r, g, b);
	const l = high - delta / 2;
	if (delta < 1e-9) return [0, 0, l];
	const h =
		high === r ? ((g - b) / delta + 6) % 6 : high === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
	return [h * 60, delta / (1 - abs(2 * l - 1)), l];
};
const fromHsl = ([h, s, l]: Triple) =>
	each([0, 8, 4], (n) => {
		const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
		return l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1));
	});
export const toHsv = (c: Triple): Triple => {
	const value = max(...c);
	return [toHsl(c)[0], value ? (value - min(...c)) / value : 0, value];
};

const onScreen = (c: Triple) => c.every((v) => v > -0.0005 && v < 1.0005);

export function fit([L, C, h]: Triple): Triple {
	let low = 0;
	let high = C;
	if (onScreen(fromOklch([L, C, h]))) low = C;
	else
		for (let i = 0; i < 18; i++) {
			const middle = (low + high) / 2;
			if (onScreen(fromOklch([L, middle, h]))) low = middle;
			else high = middle;
		}
	return each(fromOklch([L, low, h]), (v) => clamp(v));
}

export const toHex = (c: Triple) =>
	'#' + c.map((v) => d3.format('02x')(Math.round(clamp(v) * 255))).join('');
export const fromHex = (hex: string) =>
	each([1, 3, 5], (i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export const grey = (c: Triple) => fromOklab([toOklab(c)[0], 0, 0]);

// Machado, Oliveira and Fernandes (2009): severity 0.5 for -omaly, 1 for -opia
const DEFICIENCIES = {
	protanomaly: [
		[0.458064, 0.679578, -0.137642],
		[0.092785, 0.846313, 0.060902],
		[-0.007494, -0.016807, 1.024301]
	],
	protanopia: [
		[0.152286, 1.052583, -0.204868],
		[0.114503, 0.786281, 0.099216],
		[-0.003882, -0.048116, 1.051998]
	],
	deuteranomaly: [
		[0.547494, 0.607765, -0.155259],
		[0.181692, 0.781742, 0.036566],
		[-0.01041, 0.027275, 0.983136]
	],
	deuteranopia: [
		[0.367322, 0.860646, -0.227968],
		[0.280085, 0.672501, 0.047413],
		[-0.01182, 0.04294, 0.968881]
	],
	tritanomaly: [
		[1.017277, 0.027029, -0.044306],
		[-0.006113, 0.958479, 0.047634],
		[0.006379, 0.248708, 0.744913]
	],
	tritanopia: [
		[1.255528, -0.076749, -0.178779],
		[-0.078411, 0.930809, 0.147602],
		[0.004733, 0.691367, 0.3039]
	]
} satisfies Record<string, Matrix>;

const deficient = (name: keyof typeof DEFICIENCIES) => (c: Triple) =>
	fromLinear(each(multiply(DEFICIENCIES[name], toLinear(c)), (v) => clamp(v)));

// A yellowed lens, and scattered light that lowers the contrast
const cataract = (c: Triple) =>
	fromLinear(each(toLinear(c), (v, i) => (0.8 * v + 0.1) * [1, 0.85, 0.5][i]));

export const VISIONS: [string, (c: Triple) => Triple][] = [
	['Normal vision', (c) => c],
	['Red-weak (protanomaly)', deficient('protanomaly')],
	['Red-blind (protanopia)', deficient('protanopia')],
	['No colour (achromatopsia)', grey],
	['Green-weak (deuteranomaly)', deficient('deuteranomaly')],
	['Green-blind (deuteranopia)', deficient('deuteranopia')],
	['Cataract', cataract],
	['Blue-weak (tritanomaly)', deficient('tritanomaly')],
	['Blue-blind (tritanopia)', deficient('tritanopia')]
];
export const greenBlind = deficient('deuteranopia');

type Mixer = (a: Triple, b: Triple, t: number) => Triple;

const mixAngle = (a: number, b: number, t: number) => a + (((b - a + 540) % 360) - 180) * t;
const mixPolar =
	(to: (c: Triple) => Triple, from: (c: Triple) => Triple, chroma: number, hue: number): Mixer =>
	(a, b, t) => {
		const [start, end] = [to(a), to(b)];
		if (start[chroma] < 1e-3) start[hue] = end[hue];
		if (end[chroma] < 1e-3) end[hue] = start[hue];
		const mixed = lerp(start, end, t);
		mixed[hue] = mixAngle(start[hue], end[hue], t);
		return from(mixed);
	};

export const MIXERS: Record<string, Mixer> = {
	sRGB: lerp,
	HSL: mixPolar(toHsl, fromHsl, 1, 0),
	CIELAB: (a, b, t) => fromCielab(lerp(toCielab(a), toCielab(b), t)),
	OKLab: (a, b, t) => fromOklab(lerp(toOklab(a), toOklab(b), t)),
	OKLCH: mixPolar(toOklch, fit, 1, 2)
};

const fromD3 =
	(scheme: (t: number) => string): ColorMap =>
	(t) => {
		const { r, g, b } = d3.rgb(scheme(t));
		return [r / 255, g / 255, b / 255];
	};

export const MAPS: Record<string, ColorMap> = {
	Jet: (t) => each([3, 2, 1], (k) => clamp(1.5 - abs(4 * t - k))),
	Rainbow: (t) => fromHsl([270 * (1 - t), 1, 0.5]),
	Turbo: fromD3(d3.interpolateTurbo),
	Viridis: fromD3(d3.interpolateViridis),
	Cividis: fromD3(d3.interpolateCividis),
	Inferno: fromD3(d3.interpolateInferno),
	Grey: (t) => fromOklab([0.12 + 0.86 * t, 0, 0])
};

const { Grey, ...colourful } = MAPS;
export const PATHS: Record<string, ColorMap> = {
	...colourful,
	Plasma: fromD3(d3.interpolatePlasma),
	Grey,
	Diverging: (t) => {
		const distance = abs(2 * t - 1);
		return fit([0.96 - 0.54 * distance, 0.17 * distance ** 0.8, t < 0.5 ? 255 : 28]);
	},
	Cyclic: (t) => fit([0.75, 0.125, 360 * t + 20])
};

export const VISION_MAPS: Record<string, ColorMap> = {
	'Red-green': fromD3(d3.interpolateRdYlGn),
	Jet: MAPS.Jet,
	Viridis: MAPS.Viridis,
	Cividis: MAPS.Cividis,
	Inferno: MAPS.Inferno
};
