import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { DuplicateEmailException } from '../../../common/exceptions/duplicate-email.exception';
import { PasswordHasher } from '../../../infra/security/password-hasher';
import { TokenGenerator } from '../../../infra/security/token-generator';
import { CreateUserModel } from '../../users/models/create-user.model';
import { UserRepository } from '../../users/repositories/user.repository';
import { LoginModel } from '../models/login.model';
import { LoginResultModel } from '../models/login-result.model';
import { RegisterModel } from '../models/register.model';

/** Coordinates account registration and password-based authentication. */
@Injectable()
export class AuthService {
  /** Creates the authentication service from application contracts.
   * @param userRepository User persistence contract.
   * @param passwordHasher Password hashing contract.
   * @param tokenGenerator Access token generation contract.
   */
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: TokenGenerator,
  ) {}

  /** Registers a normalized user without authenticating them.
   * @param input Registration data from the application layer.
   * @throws ConflictException when the email already exists.
   */
  async register(input: RegisterModel): Promise<void> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();

    if (await this.userRepository.findByEmail(email)) {
      throw this.duplicateEmailConflict();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const newUser = new CreateUserModel(name, email, passwordHash);

    try {
      await this.userRepository.create(newUser);
    } catch (error) {
      if (error instanceof DuplicateEmailException) {
        throw this.duplicateEmailConflict();
      }
      
      throw error;
    }
  }

  /** Authenticates a user and issues an access token.
   * @param input Normalized login credentials.
   * @returns Token and display name for the authenticated user.
   * @throws UnauthorizedException when the email or password is invalid.
   */
  async login(input: LoginModel): Promise<LoginResultModel> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);
    if (!user || !(await this.passwordHasher.verify(input.password, user.passwordHash))) {
      throw new UnauthorizedException('E-mail ou senha incorretos. Verifique os dados e tente novamente.');
    }
    const accessToken = await this.tokenGenerator.generateAccessToken(user.id);
    return new LoginResultModel(accessToken, user.name);
  }

  /** Creates the common conflict response for all duplicate email paths.
   * @returns HTTP conflict exception with the public registration message.
   */
  private duplicateEmailConflict(): ConflictException {
    return new ConflictException('Usuário já cadastrado.');
  }
}
