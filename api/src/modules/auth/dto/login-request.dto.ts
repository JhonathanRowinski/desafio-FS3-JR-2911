import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Validated HTTP contract for user login. */
export class LoginRequestDto {
  /** Email trimmed and lowercased before validation. */
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  /** Password validated without modification or registration complexity rules. */
  @IsString()
  @IsNotEmpty()
  password!: string;
}
