<script lang="ts">
	// Purely decorative: every root element is aria-hidden and ignores pointer input.
	type Token = readonly [kind: 'kw' | 'fn' | 'str' | 'key' | 'dim' | 'txt', text: string];
	type Line = readonly Token[];

	interface Panel {
		side: 'left' | 'right';
		file: string;
		tag: string;
		lines: readonly Line[];
	}

	const PANELS: readonly Panel[] = [
		{
			side: 'left',
			file: 'developer.ts',
			tag: 'frontend',
			lines: [
				[['kw', 'const '], ['fn', 'developer'], ['dim', ' = {']],
				[['key', '  name'], ['dim', ': '], ['str', "'Faisal Ramadhan'"], ['dim', ',']],
				[['key', '  role'], ['dim', ': '], ['str', "'Full Stack'"], ['dim', ',']],
				[['key', '  ui'], ['dim', ': ['], ['str', "'Svelte'"], ['dim', ', '], ['str', "'Vue'"], ['dim', '],']],
				[['key', '  api'], ['dim', ': ['], ['str', "'Spring'"], ['dim', ', '], ['str', "'Nest'"], ['dim', '],']],
				[['dim', '};']],
				[['txt', ' ']],
				[['kw', 'export default '], ['fn', 'developer'], ['dim', ';']]
			]
		},
		{
			side: 'right',
			file: 'server.ts',
			tag: 'backend',
			lines: [
				[['kw', 'async function '], ['fn', 'build'], ['dim', '() {']],
				[['kw', '  const '], ['txt', 'idea'], ['dim', ' = '], ['kw', 'await '], ['fn', 'plan'], ['dim', '();']],
				[['kw', '  const '], ['txt', 'app'], ['dim', ' = '], ['fn', 'code'], ['dim', '(idea);']],
				[['txt', ' ']],
				[['kw', '  await '], ['fn', 'test'], ['dim', '(app);']],
				[['kw', '  return '], ['fn', 'deploy'], ['dim', '(app);']],
				[['dim', '}']]
			]
		}
	];

	const SNIPPET: Line = [
		['kw', 'const '],
		['fn', 'dev'],
		['dim', ' = { '],
		['key', 'stack'],
		['dim', ': '],
		['str', "'full'"],
		['dim', ' };']
	];

	const PIPELINE = ['client', 'api', 'database'] as const;
</script>

{#snippet code(line: Line)}{#each line as [kind, text], i (i)}<span class={kind}>{text}</span>{/each}{/snippet}

{#snippet pipeline()}
	<div class="pipeline">
		{#each PIPELINE as node, i (node)}
			{#if i > 0}
				<span class="link"><span class="packet" style="--delay: {i * 0.8}s"></span></span>
			{/if}
			<span class="node">{node}</span>
		{/each}
	</div>
{/snippet}

{#each PANELS as panel, p (panel.file)}
	<div class="panel panel--{panel.side}" aria-hidden="true">
		<div class="window">
			<div class="bar">
				<span class="dot"></span>
				<span>{panel.file}</span>
				<span class="tag">{panel.tag}</span>
			</div>
			<div class="body">
				{#each panel.lines as line, i (i)}
					<div class="row">
						<span class="number">{i + 1}</span>
						<span class="code" style="--delay: {0.7 + p * 0.5 + i * 0.28}s">{@render code(line)}</span>
					</div>
				{/each}
			</div>
			{#if panel.side === 'right'}
				<div class="footer">{@render pipeline()}</div>
			{/if}
		</div>
	</div>
{/each}

<div class="strip strip--top" aria-hidden="true">
	<span class="code" style="--delay: 0.7s">{@render code(SNIPPET)}</span>
</div>
<div class="strip strip--bottom" aria-hidden="true">{@render pipeline()}</div>

<style>
	.panel,
	.strip {
		position: absolute;
		pointer-events: none;
		user-select: none;
		font-family: var(--font-inconsolata);
	}

	/* Phones and portrait tablets: slim strips above and below the signature. */
	.panel {
		display: none;
	}

	.strip {
		left: 50%;
		z-index: 8;
		translate: -50% 0;
		font-size: clamp(0.75rem, 2.2vw, 1.05rem);
	}
	.strip--top {
		top: clamp(5.25rem, 11vh, 9rem);
		padding: 0.4em 0.9em;
		border: 1px solid rgba(52, 211, 153, 0.18);
		border-radius: 0.5rem;
		background: rgba(52, 211, 153, 0.04);
	}
	.strip--bottom {
		bottom: clamp(7rem, 13vh, 10rem);
		width: min(78vw, 28rem);
	}

	@media (max-height: 719px) {
		.strip--bottom {
			display: none;
		}
	}
	@media (max-height: 639px) {
		.strip--top {
			display: none;
		}
	}

	/* Landscape tablets and up: editor windows in the gutters beside the signature. */
	@media (min-width: 1024px) {
		.strip {
			display: none;
		}
		.panel {
			display: block;
			z-index: 5;
			width: min(21vw, 22rem);
			font-size: clamp(0.625rem, 0.85vw, 0.9rem);
		}
		/* Stay near the signature on ultrawide screens. */
		.panel--left {
			top: 20%;
			left: max(2vw, calc(50% - 46rem));
		}
		.panel--right {
			top: 44%;
			right: max(2vw, calc(50% - 46rem));
		}
	}

	.window {
		overflow: hidden;
		border: 1px solid rgba(52, 211, 153, 0.18);
		border-radius: 0.75rem;
		background: linear-gradient(145deg, rgba(52, 211, 153, 0.07), rgba(10, 10, 10, 0.72) 45%);
		box-shadow: 0 0 45px -18px rgba(52, 211, 153, 0.4);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 0.6em;
		padding: 0.6em 0.9em;
		border-bottom: 1px solid rgba(255, 255, 255, 0.07);
		color: rgba(255, 255, 255, 0.5);
	}
	.dot {
		width: 0.5em;
		height: 0.5em;
		border-radius: 50%;
		background: #34d399;
	}
	.tag {
		margin-left: auto;
		color: rgba(52, 211, 153, 0.6);
	}

	.body {
		padding: 0.8em 0.9em;
		line-height: 1.75;
	}
	.row {
		display: flex;
		gap: 0.9em;
	}
	.number {
		color: rgba(255, 255, 255, 0.2);
	}
	.code {
		display: block;
		white-space: pre;
	}
	.footer {
		padding: 0.8em 0.9em;
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}

	.kw {
		color: #a78bfa;
	}
	.fn {
		color: #38bdf8;
	}
	.str {
		color: #34d399;
	}
	.key {
		color: #fbbf24;
	}
	.txt {
		color: rgba(255, 255, 255, 0.8);
	}
	.dim {
		color: rgba(255, 255, 255, 0.45);
	}

	.pipeline {
		display: flex;
		align-items: center;
		gap: 0.5em;
		color: rgba(255, 255, 255, 0.65);
	}
	.node {
		padding: 0.2em 0.6em;
		border: 1px solid rgba(52, 211, 153, 0.25);
		border-radius: 0.35rem;
		background: rgba(52, 211, 153, 0.05);
	}
	.link {
		position: relative;
		flex: 1;
		height: 1px;
		overflow: hidden;
		background: rgba(52, 211, 153, 0.25);
	}
	.packet {
		position: absolute;
		inset: 0;
		background: linear-gradient(to right, transparent, #34d399, transparent);
	}

	@media (prefers-reduced-motion: no-preference) {
		.window,
		.strip {
			animation: appear 0.9s ease-out both;
		}
		.panel {
			animation: float 7s ease-in-out infinite alternate;
		}
		.panel--right {
			animation-delay: -3.5s;
		}
		.code {
			animation: type 0.6s steps(24, end) var(--delay) both;
		}
		.packet {
			animation: send 2.4s ease-in-out var(--delay) infinite backwards;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	@keyframes float {
		from {
			transform: translateY(-6px);
		}
		to {
			transform: translateY(6px);
		}
	}
	@keyframes type {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0);
		}
	}
	@keyframes send {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(100%);
		}
	}
</style>
