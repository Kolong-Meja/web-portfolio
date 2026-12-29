import adapter from '@sveltejs/adapter-netlify';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const config = {
	preprocess: vitePreprocess(),
	// SvelteKit 2 generates @const tags in its root component.
	onwarn(warning, forward) {
		if (
			warning.code === 'const_tag_deprecated' &&
			/\.svelte-kit[/\\]generated[/\\]root\.svelte$/.test(warning.filename ?? '')
		) return;
		forward(warning);
	},
	kit: {
		adapter: adapter({
			edge: false,
			split: false
		})
	}
};

export default config;
