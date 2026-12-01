import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator';
import { AuthMapper } from '../mappers/auth.mapper';
import { LoginResponseDto } from '../dto/login-response.dto';
import { LoginRequestDto } from '../dto/login-request.dto';
import { RegisterRequestDto } from '../dto/register-request.dto';
import { AuthService } from '../services/auth.service';

/** Exposes public registration and login endpoints. */
@Controller('auth')
export class AuthController {
  /** Creates the authentication controller.
   * @param authService Application service for registration and login.
   */
  constructor(private readonly authService: AuthService) {}

  /** Registers a new user and returns no response body.
   * @param dto Validated registration request.
   */
  @Public()
  @Post('cadastro')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterRequestDto): Promise<void> {
    await this.authService.register(AuthMapper.toRegisterModel(dto));
  }

  /** Authenticates a user and returns a signed access token.
   * @param dto Validated login request.
   * @returns Public token response containing the display name.
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    const result = await this.authService.login(AuthMapper.toLoginModel(dto));
    return AuthMapper.toLoginResponseDto(result);
  }
}
