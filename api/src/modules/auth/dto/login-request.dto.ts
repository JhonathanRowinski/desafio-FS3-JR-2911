import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Represents the credentials required to authenticate a user.
 */
export class LoginRequestDto {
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
  @ApiProperty({ minLength: 1 })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
