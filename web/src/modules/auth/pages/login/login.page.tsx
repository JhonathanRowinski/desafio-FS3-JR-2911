import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { useErrorToast } from '../../../../shared/hooks/use-error-toast';
import { isValidEmail } from '../../../../shared/utils/email.validator';

import { login } from './login.handler';

import styles from './login.page.module.scss';

/**
 * Represents field validation messages shared between
 * individual field validation and form submission.
 */
type LoginFieldErrors = Partial<Record<'email' | 'password', string>>;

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
 * Consolidates all field validations to prevent invalid
 * credentials from reaching the authentication handler.
 *
 * @param email Email collected from the form.
 * @param password Original password collected from the form.
 * @returns Validation messages associated with the login fields.
 */
function validateForm(
  email: string,
  password: string,
): LoginFieldErrors {
  return {
    email: validateEmail(email),
    password: validatePassword(password),
  };
}

/**
 * Presents the login form and coordinates field validation
 * and submission feedback, delegating authentication, navigation
 * and contextual error handling to the login handler.
 */
export default function LoginPage() {
  /**
   * Provides the navigation function used by the handler
   * to redirect the user after successful authentication.
   */
  const navigate = useNavigate();

  /**
   * Provides the global error presentation callback used by
   * the handler to report unexpected authentication failures.
   */
  const { showError } = useErrorToast();

  /**
   * Controls password visibility without modifying the credential value.
   */
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  /**
   * Controls loading feedback and prevents credential changes
   * while authentication is in progress.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Stores individual field validation messages until the corresponding
   * validation is executed again.
   */
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  /**
   * Stores the unauthorized authentication message returned
   * by the handler for presentation within the login form.
   */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Prevents concurrent authentication attempts before React commits
   * the corresponding loading state.
   */
  const submissionInProgress = useRef(false);

  /**
   * Clears previous authentication feedback when the form is edited
   * or a new submission begins.
   */
  function clearAuthenticationError(): void {
    setErrorMessage(null);
  }

  /**
   * Validates the field that lost focus using the shared form validators,
   * preserving unrelated validation messages.
   *
   * @param field Field whose input lost focus.
   * @param value Current value of the blurred input.
   */
  function validateFieldOnBlur(
    field: keyof LoginFieldErrors,
    value: string,
  ): void {
    const error = field === 'email'
      ? validateEmail(value)
      : validatePassword(value);

    setFieldErrors((previous) => ({
      ...previous,
      [field]: error,
    }));
  }

  /**
   * Collects and validates credentials before delegating authentication
   * and subsequent navigation to the login handler.
   *
   * Maintains the submission lock and loading state throughout authentication,
   * displaying unauthorized authentication messages within the form and
   * delegating unexpected error feedback to the handler.
   *
   * @param event Form submission event used to collect credentials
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
    const email = String(values.get('email') ?? '').trim();
    const password = String(values.get('password') ?? '');
    const errors = validateForm(email, password);

    setFieldErrors(errors);
    clearAuthenticationError();

    if (errors.email || errors.password) {
      return;
    }

    submissionInProgress.current = true;

    setIsSubmitting(true);

    try {
      const authenticationError = await login(
        { email, password },
        navigate,
        showError,
      );

      if (authenticationError) {
        setErrorMessage(authenticationError);
      }
    } finally {
      submissionInProgress.current = false;

      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.card} aria-labelledby="login-title">
      <header className={styles.heading}>
        <h1 id="login-title">Bem-vindo de volta</h1>
        <p>Acesse sua conta para continuar</p>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        noValidate
      >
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
            onBlur={(event) => validateFieldOnBlur('email', event.currentTarget.value)}
            onChange={clearAuthenticationError}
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
              autoComplete="current-password"
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
              readOnly={isSubmitting}
              required
              onBlur={(event) => validateFieldOnBlur('password', event.currentTarget.value)}
              onChange={clearAuthenticationError}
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

          {fieldErrors.password && (
            <p
              id="password-error"
              className={styles.fieldError}
              role="alert"
            >
              {fieldErrors.password}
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
          aria-label={isSubmitting ? 'Entrando…' : undefined}
        >
          {isSubmitting ? (
            <LoaderCircle
              className="button-spinner"
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ) : (
            'Entrar'
          )}
        </button>
      </form>

      <p className={styles.registerPrompt}>
        Não tem conta? <Link to="/cadastro">Cadastre-se</Link>
      </p>
    </main>
  );
}
