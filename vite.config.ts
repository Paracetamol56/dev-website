import { sveltekit } from '@sveltejs/kit/vite';
import { sveltekitOG } from '@ethercorps/sveltekit-og/plugin';
import { defineConfig, type Connect, type Plugin } from 'vite';

// Same headers as api/internal/middlewares/corp.go
const isolate: Connect.NextHandleFunction = (req, res, next) => {
	if (req.url?.includes('barnes-hut')) {
		res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
		res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
	}
	next();
};

const crossOriginIsolation: Plugin = {
	name: 'cross-origin-isolation',
	configureServer: (server) => void server.middlewares.use(isolate),
	configurePreviewServer: (server) => void server.middlewares.use(isolate)
};

export default defineConfig({
	plugins: [crossOriginIsolation, sveltekit(), sveltekitOG()],
	server: {
		proxy:
			process.env.NODE_ENV === 'production'
				? undefined
				: {
						'/api': {
							target: 'http://127.0.0.1:8080',
							changeOrigin: true,
							ws: true
						}
				  }
	}
});
