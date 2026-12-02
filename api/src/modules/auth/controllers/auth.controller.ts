import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { Public } from '../../../common/decorators/public.decorator';
import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { LoginRequestDto } from '../dto/login-request.dto';
import { LoginResponseDto } from '../dto/login-response.dto';
import { RegisterRequestDto } from '../dto/register-request.dto';
import { LoginModel } from '../models/login.model';
import { RegisterModel } from '../models/register.model';
import { AuthService } from '../services/auth.service';

/**
 * Handles user registration and authentication requests, delegating
 * business operations to the authentication service.
 */
@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  /**
   * Initializes the authentication controller.
   *
   * @param authService Service responsible for registration and authentication.
   */
  constructor(private readonly authService: AuthService) {}

  /**
   * Registers a new user account.
   *
   * @param dto User registration data.
   * @returns Promise resolved after successful registration.
   * @throws ConflictException If the email is already registered.
   */
  @Public()
  @Post('cadastro')
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ description: 'User account registered.' })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async register(@Body() dto: RegisterRequestDto): Promise<void> {
    const model = new RegisterModel(dto.name, dto.email, dto.password);

    await this.authService.register(model);
  }

  /**
   * Authenticates a user and issues an access token.
   *
   * @param dto User authentication credentials.
   * @returns Access token and user display name.
   * @throws UnauthorizedException If the credentials are invalid.
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  async login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    const model = new LoginModel(dto.email, dto.password);

    const result = await this.authService.login(model);

    return new LoginResponseDto(result.accessToken, result.name);
  }
}
