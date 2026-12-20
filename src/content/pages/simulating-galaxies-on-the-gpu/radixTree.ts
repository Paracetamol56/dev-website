import * as d3 from 'd3';

export const GRID = 8;
export const BITS = 6;

export interface Star {
	x: number;
	y: number;
	code: string;
}

export interface TreeNode {
	first: number;
	last: number;
	prefix: string;
	children: TreeNode[];
}

const bits = (value: number) => value.toString(2).padStart(BITS / 2, '0');

function mortonCode(x: number, y: number) {
	const [column, row] = [bits(Math.floor(x)), bits(Math.floor(y))];
	return d3
		.range(BITS / 2)
		.map((i) => row[i] + column[i])
		.join('');
}

export function randomStars(count: number, random: () => number): Star[] {
	const cells = d3
		.shuffler(random)(d3.cross(d3.range(GRID), d3.range(GRID)))
		.slice(0, count);
	return cells
		.map(([column, row]) => {
			const x = column + 0.2 + 0.6 * random();
			const y = row + 0.2 + 0.6 * random();
			return { x, y, code: mortonCode(x, y) };
		})
		.sort((a, b) => d3.ascending(a.code, b.code));
}

export function buildTree(stars: Star[], first = 0, last = stars.length - 1): TreeNode {
	const [start, end] = [stars[first].code, stars[last].code];
	if (first === last) return { first, last, prefix: start, children: [] };
	const length = d3.range(BITS).findIndex((i) => start[i] !== end[i]);
	const middle = stars.findIndex((star, i) => i > first && star.code[length] !== start[length]);
	return {
		first,
		last,
		prefix: start.slice(0, length),
		children: [buildTree(stars, first, middle - 1), buildTree(stars, middle, last)]
	};
}

export function region({ prefix }: TreeNode) {
	const read = (offset: number) => [...prefix].filter((_, i) => i % 2 === offset).join('');
	const [row, column] = [read(0), read(1)];
	const width = GRID / 2 ** column.length;
	const height = GRID / 2 ** row.length;
	return {
		x: parseInt(column || '0', 2) * width,
		y: parseInt(row || '0', 2) * height,
		width,
		height
	};
}
