/** Build stamp injected by vite.config.ts: package version plus the UTC build time. */
declare const APP_VERSION: string;
/** The branch of the build, injected by vite.config.ts ('' when unknown): the development logs read it. */
declare const DEVLOG_BRANCH: string;

/** Compiled true only for the Vercel Preview environment. */
declare const EGO_TEST_PREVIEW: boolean;

/** Compiled true only in the dedicated CrazyGames distribution. */
declare const CRAZYGAMES_BUILD: boolean;
/** Optional verified public CrazyGames game page; empty until the listing exists. */
declare const CRAZYGAMES_PUBLIC_URL: string;
