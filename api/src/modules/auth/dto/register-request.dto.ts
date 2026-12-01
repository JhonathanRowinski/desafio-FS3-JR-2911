import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** Validated HTTP contract for account registration. */
export class RegisterRequestDto {
  /** Display name trimmed before validation. */
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  /** Email trimmed and lowercased before validation. */
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  /** Password validated without modifying spaces or capitalization. */
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;
}
