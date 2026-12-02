import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { PasswordHasher } from '../../../infra/security/password-hasher';
import { TokenGenerator } from '../../../infra/security/token-generator';
import { UserModel } from '../../users/models/user.model';
import { UserRepository } from '../../users/repositories/user.repository';
import { LoginModel } from '../models/login.model';
import { LoginResultModel } from '../models/login-result.model';
import { RegisterModel } from '../models/register.model';

/**
 * Coordinates user registration and authentication through persistence,
 * password hashing, and access token generation.
 */
@Injectable()
export class AuthService {
  /**
   * Initializes the authentication service with its dependencies.
   *
   * @param userRepository Repository responsible for user persistence.
   * @param passwordHasher Component responsible for password hashing and verification.
   * @param tokenGenerator Component responsible for access token generation.
   */
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: TokenGenerator,
  ) {}

  /**
   * Registers a user with normalized account data and a hashed password,
   * without issuing an access token.
   *
   * @param input User registration data.
   * @throws ConflictException If the email is already registered.
   */
  async register(input: RegisterModel): Promise<void> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();

    if (await this.userRepository.findByEmail(email)) {
      throw new ConflictException({
        message: 'Usuário já cadastrado.',
        detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
      });
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const newUser = new UserModel(name, email, passwordHash);

    await this.userRepository.create(newUser);
  }

  /**
   * Validates user credentials and issues an access token after
   * successful authentication.
   *
   * @param input User authentication credentials.
   * @returns Access token and authenticated user's display name.
   * @throws UnauthorizedException If the credentials are invalid.
   */
  async login(input: LoginModel): Promise<LoginResultModel> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);

    const isUserPasswordValid =
      user && (await this.passwordHasher.verify(input.password, user.passwordHash));

    if (!isUserPasswordValid) {
      throw new UnauthorizedException({
        message: 'E-mail ou senha incorretos.',
        detail: 'Verifique os dados e tente novamente.',
      });
    }

    const accessToken = await this.tokenGenerator.generateAccessToken(user.email);

    return new LoginResultModel(accessToken, user.name);
  }
}
