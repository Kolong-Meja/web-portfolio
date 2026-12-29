<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import About from '$lib/components/sections/About.svelte';
	import Skill from '$lib/components/sections/Skill.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import Experience from '$lib/components/sections/Experience.svelte';
	import Projects from '$lib/components/sections/Projects.svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import { onMount } from 'svelte';
	import gsap from 'gsap';
	import ScrollTrigger from 'gsap/dist/ScrollTrigger';
	import ScrollSmoother from 'gsap/dist/ScrollSmoother';

	const NAV_LINKS = ['about', 'skill', 'project', 'experience'] as const;

	onMount(() => {
		let smoother: ScrollSmoother | undefined;
		const controller = new AbortController();
		// Keep native momentum on touch screens, including tablets with a trackpad.
		const desktop = window.matchMedia(
			'(hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) and (prefers-reduced-motion: no-preference)'
		);
		function syncScroll() {
			if (!desktop.matches) {
				smoother?.kill();
				smoother = undefined;
				return;
			}
			gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
			smoother = ScrollSmoother.create({
				wrapper: '#smooth-wrapper',
				content: '#smooth-content',
				smooth: 0.55
			});
		}
		desktop.addEventListener('change', syncScroll, { signal: controller.signal });
		syncScroll();

		for (const name of NAV_LINKS) {
			const buttons = document.querySelectorAll<HTMLButtonElement>(`.${name}-link`);
			if (buttons.length === 0) {
				console.warn(`[Navigation] Button ".${name}-link" not found in DOM`);
				continue;
			}
			for (const button of buttons) {
				button.addEventListener(
					'click',
					() => {
						const section = document.querySelector<HTMLElement>(`.${name}-section`);
						if (!section) return;
						if (smoother) smoother.scrollTo(section, true, 'top 64px');
						else section.scrollIntoView({ block: 'start' });
					},
					{ signal: controller.signal }
				);
			}
		}

		return () => {
			controller.abort();
			smoother?.kill();
		};
	});
</script>

<Navbar />
<div id="smooth-wrapper">
	<div id="smooth-content">
		<Header />
		<About />
		<Skill />
		<Projects />
		<Experience />
		<Footer />
	</div>
</div>
