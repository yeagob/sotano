/** The dedicated CrazyGames upload build never shares the asset-iframe or standalone website URL. */
export const crazyGamesBuild = CRAZYGAMES_BUILD;
export const crazyGamesPublicUrl: string | null = CRAZYGAMES_PUBLIC_URL || null;

/** A public, operator-verified game page, or no URL while the portal has not approved the listing. */
export function distributionShareUrl(webUrl: string, portal = crazyGamesBuild, publicUrl = crazyGamesPublicUrl): string | null {
  return portal ? publicUrl : webUrl;
}

/** The portal cannot replay a seed through the standalone site's query string. Retain the seed itself. */
export function distributionSeedValue(label: string, webUrl: string, portal = crazyGamesBuild): string {
  return portal ? label : webUrl;
}
