import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PasswordHasher } from './password-hasher';

/** Hashes and verifies passwords using the Argon2id algorithm. */
@Injectable()
export class Argon2PasswordHasher extends PasswordHasher {
  /** Hashes a password using a fresh library-generated salt.
   * @param password Original password to protect.
   * @returns Encoded Argon2id hash.
   */
  hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  /** Verifies a password against its encoded Argon2id hash.
   * @param password Original password to check.
   * @param passwordHash Encoded hash read from the repository.
   * @returns Whether the password matches.
   */
  verify(password: string, passwordHash: string): Promise<boolean> {
    return argon2.verify(passwordHash, password);
  }
}
