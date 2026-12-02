/** Matches the Base64URL alphabet used by compact JWT segments. */
const base64UrlSegment = /^[A-Za-z0-9_-]+$/;

/**
 * Extracts the JWT expiration for local session management.
 * Used by the authentication store to determine session lifetime
 * and schedule automatic expiration.
 *
 * Token authenticity and resource authorization remain
 * the API's responsibility.
 *
 * @param token Access token returned by the authentication API.
 * @returns Expiration in milliseconds, or null if it cannot be extracted.
 */
export function getJwtExpiration(token: string): number | null {
  const segments = token.split('.');

  if (
    segments.length !== 3 ||
    segments.some(
      (segment) =>
        !base64UrlSegment.test(segment) || segment.length % 4 === 1,
    )
  ) {
    return null;
  }

  try {
    const [, payloadSegment] = segments;

    const base64 = payloadSegment
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const bytes = Uint8Array.from(
      atob(base64),
      (character) => character.charCodeAt(0),
    );

    const payload: unknown = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes),
    );

    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('exp' in payload) ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }

    const expiration = payload.exp * 1_000;

    return Number.isFinite(expiration) && expiration > 0
      ? expiration
      : null;
  } catch {
    return null;
  }
}
