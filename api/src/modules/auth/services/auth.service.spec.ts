import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { DuplicateEmailException } from '../../../common/exceptions/duplicate-email.exception';
import { PasswordHasher } from '../../../infra/security/password-hasher';
import { TokenGenerator } from '../../../infra/security/token-generator';
import { CreateUserModel } from '../../users/models/create-user.model';
import { UserModel } from '../../users/models/user.model';
import { UserRepository } from '../../users/repositories/user.repository';
import { LoginModel } from '../models/login.model';
import { LoginResultModel } from '../models/login-result.model';
import { RegisterModel } from '../models/register.model';
import { AuthService } from './auth.service';

/**
 * Verifies the authentication service independently of database persistence,
 * password hashing, and cryptographic token generation implementations.
 *
 * Covers user registration, credential authentication, data normalization,
 * password preservation, duplicate email handling, dependency failures,
 * and authentication response contracts.
 */
describe('AuthService', () => {
  /** Authentication service under test. */
  let service: AuthService;

  /** Mocked repository used to simulate user lookup and persistence. */
  let userRepository: jest.Mocked<UserRepository>;

  /** Mocked password hasher used to simulate credential hashing and verification. */
  let passwordHasher: jest.Mocked<PasswordHasher>;

  /** Mocked token generator used to simulate access token issuance. */
  let tokenGenerator: jest.Mocked<TokenGenerator>;

  /**
   * Initializes the authentication service with isolated dependencies
   * and default successful registration and token generation behavior.
   *
   * Recreates all mocks before each test to prevent shared state
   * and interactions between independent scenarios.
   */
  beforeEach(() => {
    userRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    passwordHasher = {
      hash: jest.fn(),
      verify: jest.fn(),
    };

    tokenGenerator = {
      generateAccessToken: jest.fn(),
    };

    service = new AuthService(
      userRepository,
      passwordHasher,
      tokenGenerator,
    );

    userRepository.findByEmail.mockResolvedValue(null);

    userRepository.create.mockResolvedValue(
      new UserModel(11, 'Maria', 'maria@example.com', ''),
    );

    passwordHasher.hash.mockResolvedValue('$argon2id$hash');
    tokenGenerator.generateAccessToken.mockResolvedValue('signed-token');
  });

  /** Verifies user registration rules and persistence orchestration. */
  describe('register', () => {
    it('registers a normalized user without creating a token', async () => {
      const model = new RegisterModel(
        ' Maria ',
        ' MARIA@EXAMPLE.COM ',
        'password',
      );

      await expect(service.register(model)).resolves.toBeUndefined();

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        'maria@example.com',
      );

      expect(userRepository.create).toHaveBeenCalledWith(
        new CreateUserModel('Maria', 'maria@example.com', '$argon2id$hash'),
      );

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('hashes the original password before persistence', async () => {
      const model = new RegisterModel(
        'Maria',
        'maria@example.com',
        ' Pass Word ',
      );

      await service.register(model);

      expect(passwordHasher.hash).toHaveBeenCalledWith(' Pass Word ');

      const createdUser = userRepository.create.mock.calls[0][0];

      expect(createdUser.passwordHash).toBe('$argon2id$hash');
      expect(createdUser).not.toHaveProperty('password');

      expect(
        passwordHasher.hash.mock.invocationCallOrder[0],
      ).toBeLessThan(userRepository.create.mock.invocationCallOrder[0]);
    });

    it('rejects an email that already exists before hashing or persistence', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel(4, 'Maria', 'maria@example.com', 'hash'),
      );

      const model = new RegisterModel(
        'Maria',
        'maria@example.com',
        'password',
      );

      const duplicate = service.register(model);

      await expect(duplicate).rejects.toBeInstanceOf(ConflictException);
      await expect(duplicate).rejects.toThrow('Usuário já cadastrado.');

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('maps a concurrent duplicate email violation to the same conflict', async () => {
      userRepository.create.mockRejectedValue(
        new DuplicateEmailException(),
      );

      const model = new RegisterModel(
        'Maria',
        'maria@example.com',
        'password',
      );

      const duplicate = service.register(model);

      await expect(duplicate).rejects.toBeInstanceOf(ConflictException);
      await expect(duplicate).rejects.toThrow('Usuário já cadastrado.');

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('propagates unexpected persistence errors', async () => {
      const error = new Error('Database unavailable');

      userRepository.create.mockRejectedValue(error);

      const model = new RegisterModel(
        'Maria',
        'maria@example.com',
        'password',
      );

      await expect(service.register(model)).rejects.toBe(error);

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('does not persist a user when password hashing fails', async () => {
      const error = new Error('Password hashing failed');

      passwordHasher.hash.mockRejectedValue(error);

      const model = new RegisterModel(
        'Maria',
        'maria@example.com',
        'password',
      );

      await expect(service.register(model)).rejects.toBe(error);

      expect(userRepository.create).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });
  });

  /** Verifies credential authentication and access token issuance. */
  describe('login', () => {
    it('authenticates a user and requests a token for their identifier', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel(7, 'Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel(
        ' MARIA@EXAMPLE.COM ',
        'password',
      );

      await service.login(model);

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        'maria@example.com',
      );

      expect(passwordHasher.verify).toHaveBeenCalledWith(
        'password',
        'hash',
      );

      expect(tokenGenerator.generateAccessToken).toHaveBeenCalledWith(7);
    });

    it('preserves the original password during credential verification', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel(7, 'Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel(
        'maria@example.com',
        ' Pass Word ',
      );

      await service.login(model);

      expect(passwordHasher.verify).toHaveBeenCalledWith(
        ' Pass Word ',
        'hash',
      );
    });

    it('returns only the access token and display name after login', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel(7, 'Maria da Silva', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel('maria@example.com', 'password');

      const result = await service.login(model);

      expect(result).toEqual(
        new LoginResultModel('signed-token', 'Maria da Silva'),
      );

      expect(Object.keys(result).sort()).toEqual([
        'accessToken',
        'name',
      ]);
    });

    it('rejects an unknown email with the generic credential error', async () => {
      const model = new LoginModel('missing@example.com', 'password');

      const rejectedLogin = service.login(model);

      await expect(rejectedLogin).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      await expect(rejectedLogin).rejects.toThrow(
        'E-mail ou senha incorretos. Verifique os dados e tente novamente.',
      );

      expect(passwordHasher.verify).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password with the same credential error', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel(7, 'Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(false);

      const model = new LoginModel(
        'maria@example.com',
        'wrong-password',
      );

      const rejectedLogin = service.login(model);

      await expect(rejectedLogin).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      await expect(rejectedLogin).rejects.toThrow(
        'E-mail ou senha incorretos. Verifique os dados e tente novamente.',
      );

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('does not generate a token when password verification fails unexpectedly', async () => {
      const error = new Error('Password verification failed');

      userRepository.findByEmail.mockResolvedValue(
        new UserModel(7, 'Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockRejectedValue(error);

      const model = new LoginModel('maria@example.com', 'password');

      await expect(service.login(model)).rejects.toBe(error);

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });
  });
});