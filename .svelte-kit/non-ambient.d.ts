
// this file is generated — do not edit it


declare module "svelte/elements" {
	export interface HTMLAttributes<T> {
		'data-sveltekit-keepfocus'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-noscroll'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-preload-code'?:
			| true
			| ''
			| 'eager'
			| 'viewport'
			| 'hover'
			| 'tap'
			| 'off'
			| undefined
			| null;
		'data-sveltekit-preload-data'?: true | '' | 'hover' | 'tap' | 'off' | undefined | null;
		'data-sveltekit-reload'?: true | '' | 'off' | undefined | null;
		'data-sveltekit-replacestate'?: true | '' | 'off' | undefined | null;
	}
}

export {};


declare module "$app/types" {
	export interface AppTypes {
		RouteId(): "/" | "/blog" | "/blog/chess-blunders" | "/blog/jaccard-similarity" | "/blog/master-equations" | "/research";
		RouteParams(): {
			
		};
		LayoutParams(): {
			"/": Record<string, never>;
			"/blog": Record<string, never>;
			"/blog/chess-blunders": Record<string, never>;
			"/blog/jaccard-similarity": Record<string, never>;
			"/blog/master-equations": Record<string, never>;
			"/research": Record<string, never>
		};
		Pathname(): "/" | "/blog" | "/blog/chess-blunders" | "/blog/jaccard-similarity" | "/blog/master-equations" | "/research";
		ResolvedPathname(): `${"" | `/${string}`}${ReturnType<AppTypes['Pathname']>}`;
		Asset(): "/blog/chess-blunders/bottom10_openings.png" | "/blog/chess-blunders/bottom9_curves.png" | "/blog/chess-blunders/checks.png" | "/blog/chess-blunders/color_effects.png" | "/blog/chess-blunders/eda.png" | "/blog/chess-blunders/top10_openings.png" | "/blog/chess-blunders/top9_curves.png" | "/blog/chess-blunders/typical_curves.png" | "/vcsi-logo.png" | string & {};
	}
}