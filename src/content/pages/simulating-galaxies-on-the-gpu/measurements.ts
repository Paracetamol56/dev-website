// Milliseconds per step, by number of stars
export const COUNTS = [
	1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000, 2000000, 5000000
];

export const SERIES = [
	{
		name: 'CPU tree',
		stroke: 'stroke-ctp-peach',
		dash: '',
		times: [0.788, 1.56, 3.72, 7.27, 15.2, 46.4, 106, 230, 642]
	},
	{
		name: 'GPU, every pair',
		stroke: 'stroke-ctp-overlay2',
		dash: '2 4',
		times: [0.088, 0.166, 0.312, 0.778, 2.93, 16.4, 61.4, 238]
	},
	{
		name: 'CPU tree, GPU forces',
		stroke: 'stroke-ctp-overlay2',
		dash: '8 4',
		times: [0.295, 0.491, 0.836, 1.54, 2.97, 7.72, 18.9, 32.9, 98.3, 164, 328]
	},
	{
		name: 'GPU tree',
		stroke: 'stroke-ctp-mauve',
		dash: '',
		times: [0.218, 0.304, 0.284, 0.373, 0.991, 1.56, 2.11, 4.12, 9.34, 18.3, 38.6, 155]
	}
];
