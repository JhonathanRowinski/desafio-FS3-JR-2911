import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Argon2PasswordHasher } from './argon2-password-hasher';
import { JwtTokenGenerator } from './jwt-token-generator';
import { PasswordHasher } from './password-hasher';
import { TokenGenerator } from './token-generator';

/** Provides password hashing and JWT implementations to application features. */
@Module({
  imports: [JwtModule.registerAsync({
    imports: [ConfigModule],
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      secret: config.getOrThrow<string>('JWT_SECRET'),
      signOptions: { algorithm: 'HS256', expiresIn: Number(process.env.JWT_EXPIRES_IN_SECONDS) },
      verifyOptions: { algorithms: ['HS256'] },
    }),
  })],
  providers: [
    Argon2PasswordHasher,
    JwtTokenGenerator,
    { provide: PasswordHasher, useExisting: Argon2PasswordHasher },
    { provide: TokenGenerator, useExisting: JwtTokenGenerator },
  ],
  exports: [PasswordHasher, TokenGenerator, JwtModule],
})
export class SecurityModule {}
