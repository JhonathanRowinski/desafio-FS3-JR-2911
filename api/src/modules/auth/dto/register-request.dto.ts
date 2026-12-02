import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * Represents the data required to register a user account.
 */
export class RegisterRequestDto {
  /**
   * Display name associated with the user account.
   *
   * @example "Maria da Silva"
   */
  @ApiProperty({ minLength: 1 })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(150)
  name!: string;

  /**
   * Email address associated with the user account.
   *
   * @example "maria@example.com"
   */
  @IsString()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  /**
   * Password associated with the user account.
   *
   * @example "SamplePassword123!"
   */
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password!: string;
}