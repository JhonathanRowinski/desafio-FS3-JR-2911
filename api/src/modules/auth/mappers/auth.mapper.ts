import { LoginRequestDto } from '../dto/login-request.dto';
import { LoginResponseDto } from '../dto/login-response.dto';
import { RegisterRequestDto } from '../dto/register-request.dto';
import { LoginModel } from '../models/login.model';
import { LoginResultModel } from '../models/login-result.model';
import { RegisterModel } from '../models/register.model';

/** Converts HTTP contracts to application models and safe response DTOs. */
export class AuthMapper {
  /** Maps and normalizes a registration request.
   * @param dto Validated registration request.
   * @returns Application registration model.
   */
  static toRegisterModel(dto: RegisterRequestDto): RegisterModel {
    return new RegisterModel(dto.name.trim(), dto.email.trim().toLowerCase(), dto.password);
  }

  /** Maps and normalizes a login request.
   * @param dto Validated login request.
   * @returns Application login model.
   */
  static toLoginModel(dto: LoginRequestDto): LoginModel {
    return new LoginModel(dto.email.trim().toLowerCase(), dto.password);
  }

  /** Maps the service result to the public HTTP representation.
   * @param result Safe application login result.
   * @returns Response DTO containing only the token and display name.
   */
  static toLoginResponseDto(result: LoginResultModel): LoginResponseDto {
    return new LoginResponseDto(result.accessToken, result.name);
  }
}
