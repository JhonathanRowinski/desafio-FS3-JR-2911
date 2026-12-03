import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link } from 'react-router';

import { useErrorToast } from '../../../../shared/hooks/use-error-toast';
import { isValidEmail } from '../../../../shared/utils/email.validator';

import { register } from './register.handler';

import styles from './register.page.module.scss';

/**
 * Represents field validation messages shared between
 * individual field validation and form submission.
 */
type RegisterFieldErrors = Partial<
  Record<'name' | 'email' | 'password' | 'confirmPassword', string>
>;

/**
 * Validates the required name and its maximum length before registration.
 *
 * @param name Full name entered in the form.
 * @returns A validation message, or undefined when valid.
 */
function validateName(name: string): string | undefined {
  const value = name.trim();

  if (!value) {
    return 'Informe seu nome completo.';
  }

  if (value.length > 150) {
    return 'O nome deve conter no máximo 150 caracteres.';
  }

  return undefined;
}

/**
 * Validates the required email using the shared email validator.
 *
 * @param email Email entered in the form.
 * @returns A validation message, or undefined when valid.
 */
function validateEmail(email: string): string | undefined {
  const value = email.trim();

  if (!value) {
    return 'Informe seu e-mail.';
  }

  if (value.length > 255 || !isValidEmail(value)) {
    return 'Informe um e-mail válido.';
  }

  return undefined;
}

/**
 * Validates the required password and its minimum length.
 *
 * @param password Original password value, including whitespace.
 * @returns A validation message, or undefined when valid.
 */
function validatePassword(password: string): string | undefined {
  if (!password) {
    return 'Informe sua senha.';
  }

  if (password.length < 8) {
    return 'A senha deve conter no mínimo 8 caracteres.';
  }

  return undefined;
}

/**
 * Ensures that the password confirmation matches the original credential.
 *
 * @param password Original password entered in the form.
 * @param confirmPassword Confirmation value used exclusively for validation.
 * @returns A validation message, or undefined when valid.
 */
function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword) {
    return 'Confirme sua senha.';
  }

  if (password !== confirmPassword) {
    return 'As senhas não coincidem.';
  }

  return undefined;
}

/**
 * Consolidates all field validations to prevent invalid account
 * details from reaching the registration handler.
 *
 * @param name Full name collected from the form.
 * @param email Email collected from the form.
 * @param password Original password used to create the account.
 * @param confirmPassword Confirmation value used exclusively for validation.
 * @returns Validation messages associated with the registration fields.
 */
function validateForm(
  name: string,
  email: string,
  password: string,
  confirmPassword: string,
): RegisterFieldErrors {
  return {
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  };
}

/**
 * Presents the registration form and coordinates field validation
 * and submission feedback, delegating account creation, authentication
 * and contextual error handling to the registration handler.
 */
export default function RegisterPage() {
  /**
   * Provides the global error presentation callback used by the handler
   * to report unexpected registration and authentication failures.
   */
  const { showError } = useErrorToast();

  /**
   * Controls password visibility without modifying the credential value.
   */
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  /**
   * Controls password confirmation visibility independently
   * from the original password field.
   */
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  /**
   * Controls loading feedback and prevents form changes throughout
   * registration and subsequent automatic authentication.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Stores individual field validation messages until the corresponding
   * validation is executed again.
   */
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

  /**
   * Stores the registration conflict message returned by the handler
   * for presentation within the form.
   */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Prevents concurrent registration attempts before React commits
   * the corresponding loading state.
   */
  const submissionInProgress = useRef(false);

  /**
   * Clears previous registration feedback when the form is edited
   * or a new submission begins.
   */
  function clearRegistrationError(): void {
    setErrorMessage(null);
  }

  /**
   * Validates the field that lost focus while preserving unrelated
   * validation messages. Revalidates password confirmation when
   * the original password changes and a confirmation already exists.
   *
   * @param field Field whose input lost focus.
   * @param input Blurred input used to retrieve related form values.
   */
  function validateFieldOnBlur(
    field: keyof RegisterFieldErrors,
    input: HTMLInputElement,
  ): void {
    const errors: RegisterFieldErrors = {};

    if (field === 'name' || field === 'email') {
      errors[field] = field === 'name'
        ? validateName(input.value)
        : validateEmail(input.value);
    } else if (input.form) {
      const values = new FormData(input.form);
      const password = String(values.get('password') ?? '');
      const confirmPassword = String(values.get('confirmPassword') ?? '');

      if (field === 'password') {
        errors.password = validatePassword(password);
      }

      if (field === 'confirmPassword' || confirmPassword) {
        errors.confirmPassword = validateConfirmPassword(
          password,
          confirmPassword,
        );
      }
    }

    setFieldErrors((previous) => ({
      ...previous,
      ...errors,
    }));
  }

  /**
   * Collects and validates account details before delegating registration
   * and automatic authentication to the handler.
   *
   * Maintains the submission lock and loading state throughout the operation,
   * displaying registration conflicts within the form and delegating
   * unexpected error feedback to the handler.
   *
   * @param event Form submission event used to collect account details
   * and prevent the browser's default submission behavior.
   */
  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') ?? '').trim();
    const email = String(values.get('email') ?? '').trim();
    const password = String(values.get('password') ?? '');
    const confirmPassword = String(values.get('confirmPassword') ?? '');

    const errors = validateForm(
      name,
      email,
      password,
      confirmPassword,
    );

    setFieldErrors(errors);
    clearRegistrationError();

    if (
      errors.name ||
      errors.email ||
      errors.password ||
      errors.confirmPassword
    ) {
      return;
    }

    submissionInProgress.current = true;

    setIsSubmitting(true);

    try {
      const registrationError = await register(
        { name, email, password },
        showError,
      );

      if (registrationError) {
        setErrorMessage(registrationError);
      }
    } finally {
      submissionInProgress.current = false;

      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.card} aria-labelledby="register-title">
      <header className={styles.heading}>
        <h1 id="register-title">Criar conta</h1>
        <p>Preencha os dados para se cadastrar</p>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        noValidate
      >
        <div className={styles.field}>
          <label htmlFor="name">Nome completo</label>

          <input
            id="name"
            name="name"
            type="text"
            className="input"
            placeholder="Seu nome"
            autoComplete="name"
            maxLength={150}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? 'name-error' : undefined}
            readOnly={isSubmitting}
            required
            onBlur={(event) => validateFieldOnBlur('name', event.currentTarget)}
            onChange={clearRegistrationError}
          />

          {fieldErrors.name && (
            <p
              id="name-error"
              className={styles.fieldError}
              role="alert"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="email">E-mail</label>

          <input
            id="email"
            name="email"
            type="email"
            className="input"
            placeholder="seu@email.com"
            autoComplete="email"
            maxLength={255}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            readOnly={isSubmitting}
            required
            onBlur={(event) => validateFieldOnBlur('email', event.currentTarget)}
            onChange={clearRegistrationError}
          />

          {fieldErrors.email && (
            <p
              id="email-error"
              className={styles.fieldError}
              role="alert"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="password">Senha</label>

          <div className={styles.passwordField}>
            <input
              id="password"
              name="password"
              type={isPasswordVisible ? 'text' : 'password'}
              className={`input ${styles.passwordInput}`}
              placeholder="••••••••"
              autoComplete="new-password"
              minLength={8}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? 'password-error' : 'password-hint'}
              readOnly={isSubmitting}
              required
              onBlur={(event) => validateFieldOnBlur('password', event.currentTarget)}
              onChange={clearRegistrationError}
            />

            <button
              type="button"
              className={styles.passwordToggle}
              aria-label={isPasswordVisible ? 'Ocultar senha' : 'Exibir senha'}
              onClick={() => setIsPasswordVisible((previous) => !previous)}
            >
              {isPasswordVisible ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          {fieldErrors.password ? (
            <p
              id="password-error"
              className={styles.fieldError}
              role="alert"
            >
              {fieldErrors.password}
            </p>
          ) : (
            <p
              id="password-hint"
              className={styles.fieldHint}
            >
              Mínimo de 8 caracteres
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="confirm-password">Confirme sua senha</label>

          <div className={styles.passwordField}>
            <input
              id="confirm-password"
              name="confirmPassword"
              type={isConfirmPasswordVisible ? 'text' : 'password'}
              className={`input ${styles.passwordInput}`}
              placeholder="••••••••"
              autoComplete="new-password"
              aria-invalid={fieldErrors.confirmPassword ? true : undefined}
              aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
              readOnly={isSubmitting}
              required
              onBlur={(event) =>
                validateFieldOnBlur('confirmPassword', event.currentTarget)
              }
              onChange={clearRegistrationError}
            />

            <button
              type="button"
              className={styles.passwordToggle}
              aria-label={
                isConfirmPasswordVisible
                  ? 'Ocultar confirmação de senha'
                  : 'Exibir confirmação de senha'
              }
              onClick={() => setIsConfirmPasswordVisible((previous) => !previous)}
            >
              {isConfirmPasswordVisible ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          {fieldErrors.confirmPassword && (
            <p
              id="confirm-password-error"
              className={styles.fieldError}
              role="alert"
            >
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        {errorMessage && (
          <div className={styles.formError} role="alert">
            <TriangleAlert
              className={styles.formErrorIcon}
              size={20}
              aria-hidden="true"
            />

            <p>{errorMessage}</p>
          </div>
        )}

        <button
          type="submit"
          className={`button button-primary ${styles.submitButton}`}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          aria-label={isSubmitting ? 'Criando conta…' : undefined}
        >
          {isSubmitting ? (
            <LoaderCircle
              className="button-spinner"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : (
            'Criar conta'
          )}
        </button>
      </form>

      <p className={styles.loginPrompt}>
        Já tem conta? <Link to="/login">Entrar</Link>
      </p>
    </main>
  );
}
