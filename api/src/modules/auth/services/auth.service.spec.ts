import {
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '../../../infra/security/password-hasher';
import { TokenGenerator } from '../../../infra/security/token-generator';
import { UserModel } from '../../users/models/user.model';
import { UserRepository } from '../../users/repositories/user.repository';
import { LoginModel } from '../models/login.model';
import { LoginResultModel } from '../models/login-result.model';
import { RegisterModel } from '../models/register.model';
import { AuthService } from './auth.service';

/**
 * Verifies user registration and authentication rules independently
 * of database persistence, password hashing, and token generation.
 */
describe('AuthService', () => {
  /** Authentication service under test. */
  let service: AuthService;

  /** Mocked repository responsible for user lookup and persistence. */
  let userRepository: jest.Mocked<UserRepository>;

  /** Mocked component responsible for password hashing and verification. */
  let passwordHasher: jest.Mocked<PasswordHasher>;

  /** Mocked component responsible for access token generation. */
  let tokenGenerator: jest.Mocked<TokenGenerator>;

  /**
   * Recreates the authentication service and its mocked dependencies
   * before each test to ensure independent execution.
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

    service = new AuthService(userRepository, passwordHasher, tokenGenerator);

    userRepository.findByEmail.mockResolvedValue(null);

    userRepository.create.mockResolvedValue(undefined);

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
        new UserModel('Maria', 'maria@example.com', '$argon2id$hash'),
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

      expect(passwordHasher.hash.mock.invocationCallOrder[0]).toBeLessThan(
        userRepository.create.mock.invocationCallOrder[0],
      );
    });

    it('rejects an email that already exists before hashing or persistence', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      const model = new RegisterModel('Maria', 'maria@example.com', 'password');

      const result = service.register(model);

      await expect(result).rejects.toBeInstanceOf(ConflictException);

      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Usuário já cadastrado.',
          detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
        },
      });

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('propagates a conflict exception raised during concurrent registration', async () => {
      const error = new ConflictException({
        message: 'Usuário já cadastrado.',
        detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
      });

      userRepository.create.mockRejectedValue(error);

      const model = new RegisterModel('Maria', 'maria@example.com', 'password');

      await expect(service.register(model)).rejects.toBe(error);

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('propagates a formatted persistence exception without modification', async () => {
      const cause = new Error('Database unavailable');

      const error = new InternalServerErrorException(
        {
          message: 'Não foi possível cadastrar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause },
      );

      userRepository.create.mockRejectedValue(error);

      const model = new RegisterModel('Maria', 'maria@example.com', 'password');

      await expect(service.register(model)).rejects.toBe(error);

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('does not persist a user when the email lookup fails', async () => {
      const error = new InternalServerErrorException({
        message: 'Não foi possível consultar o usuário.',
        detail: 'Tente novamente mais tarde.',
      });

      userRepository.findByEmail.mockRejectedValue(error);

      const model = new RegisterModel('Maria', 'maria@example.com', 'password');

      await expect(service.register(model)).rejects.toBe(error);

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('does not persist a user when password hashing fails', async () => {
      const error = new Error('Password hashing failed');

      passwordHasher.hash.mockRejectedValue(error);

      const model = new RegisterModel('Maria', 'maria@example.com', 'password');

      await expect(service.register(model)).rejects.toBe(error);

      expect(userRepository.create).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });
  });

  /** Verifies credential authentication and access token issuance. */
  describe('login', () => {
    it('authenticates a user and requests a token for their email', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel(' MARIA@EXAMPLE.COM ', 'password');

      await service.login(model);

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        'maria@example.com',
      );

      expect(passwordHasher.verify).toHaveBeenCalledWith('password', 'hash');
      expect(tokenGenerator.generateAccessToken).toHaveBeenCalledWith(
        'maria@example.com',
      );
    });

    it('preserves the original password during credential verification', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel('maria@example.com', ' Pass Word ');

      await service.login(model);

      expect(passwordHasher.verify).toHaveBeenCalledWith(' Pass Word ', 'hash');
    });

    it('returns only the access token and display name after login', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria da Silva', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);

      const model = new LoginModel('maria@example.com', 'password');

      const result = await service.login(model);

      expect(result).toEqual(
        new LoginResultModel('signed-token', 'Maria da Silva'),
      );

      expect(Object.keys(result).sort()).toEqual(['accessToken', 'name']);
    });

    it('rejects an unknown email with the generic credential error', async () => {
      const model = new LoginModel('missing@example.com', 'password');

      const result = service.login(model);

      await expect(result).rejects.toBeInstanceOf(UnauthorizedException);

      await expect(result).rejects.toMatchObject({
        response: {
          message: 'E-mail ou senha incorretos.',
          detail: 'Verifique os dados e tente novamente.',
        },
      });

      expect(passwordHasher.verify).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password with the same credential error', async () => {
      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(false);

      const model = new LoginModel('maria@example.com', 'wrong-password');

      const result = service.login(model);

      await expect(result).rejects.toBeInstanceOf(UnauthorizedException);

      await expect(result).rejects.toMatchObject({
        response: {
          message: 'E-mail ou senha incorretos.',
          detail: 'Verifique os dados e tente novamente.',
        },
      });

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('propagates a formatted user lookup exception without modification', async () => {
      const cause = new Error('Database unavailable');

      const error = new InternalServerErrorException(
        {
          message: 'Não foi possível consultar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause },
      );

      userRepository.findByEmail.mockRejectedValue(error);

      const model = new LoginModel('maria@example.com', 'password');

      await expect(service.login(model)).rejects.toBe(error);

      expect(passwordHasher.verify).not.toHaveBeenCalled();
      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('does not generate a token when password verification fails unexpectedly', async () => {
      const error = new Error('Password verification failed');

      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockRejectedValue(error);

      const model = new LoginModel('maria@example.com', 'password');

      await expect(service.login(model)).rejects.toBe(error);

      expect(tokenGenerator.generateAccessToken).not.toHaveBeenCalled();
    });

    it('propagates an unexpected token generation failure', async () => {
      const error = new Error('Token generation failed');

      userRepository.findByEmail.mockResolvedValue(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );

      passwordHasher.verify.mockResolvedValue(true);
      tokenGenerator.generateAccessToken.mockRejectedValue(error);

      const model = new LoginModel('maria@example.com', 'password');

      await expect(service.login(model)).rejects.toBe(error);
    });
  });
});
