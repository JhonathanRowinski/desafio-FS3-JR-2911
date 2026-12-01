import { SetMetadata } from '@nestjs/common';

/** Metadata key checked by the authentication guard for public routes. */
export const IS_PUBLIC_KEY = 'isPublic';

/** Marks a controller or route as accessible without an access token.
 * @returns Nest metadata decorator for public endpoints.
 */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
