import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { isValidEmail } from '../../../../shared/utils/email.validator';
import { login } from './login.handler';
import styles from './login.page.module.scss';

/**
 * Represents validation messages associated with login fields,
 * allowing individual field validation and full form submission
 * to share the same feedback structure.
 */
type LoginFieldErrors = Partial<Record<'email' | 'password', string>>;

/**
 * Applies the login email requirements during field blur and form
 * submission, using the shared email validator to maintain consistency
 * across the application's authentication forms.
 *
 * @param email Email entered in the form, which may include surrounding whitespace.
 * @returns A validation message when the email is missing or invalid;
 * otherwise, undefined.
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
 * Validates the password requirements during field blur and form submission,
 * preventing incomplete credentials from reaching the authentication handler.
 *
 * @param password Original password value, including any whitespace.
 * @returns A validation message when the password is missing or does not
 * meet the minimum length requirement; otherwise, undefined.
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
 * Consolidates the individual field validations during form submission,
 * including fields the user has not interacted with, to ensure that
 * authentication starts only when all form requirements are satisfied.
 *
 * @param email Email collected from the form.
 * @param password Original password collected from the form.
 * @returns Validation messages used to determine whether authentication can proceed.
 */
function validateForm(email: string, password: string): LoginFieldErrors {
  return {
    email: validateEmail(email),
    password: validatePassword(password),
  };
}

/**
 * Presents the login form and coordinates field validation,
 * submission feedback, and interaction with the authentication handler.
 *
 * Keeps credential values within native form inputs and delegates
 * authentication and subsequent navigation to the handler, keeping
 * session management and API error handling outside the presentation layer.
 */
export default function LoginPage() {
  /**
   * Provides the client-side navigation function required by the
   * authentication handler to redirect the user after a successful login.
   */
  const navigate = useNavigate();

  /**
   * Controls the visibility of the password field, allowing the
   * user to review the credential before authentication without modifying
   * its underlying value.
   */
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  /**
   * Controls the visual loading state throughout authentication,
   * displaying the submission spinner and preventing changes to
   * the credentials while the operation is in progress.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Stores validation messages associated with individual form fields,
   * keeping their feedback visible until the corresponding validation
   * is executed again during field blur or form submission.
   */
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  /**
   * Stores the user-facing message returned by the authentication handler
   * when a login attempt fails, keeping HTTP error details outside
   * the presentation layer.
   */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Provides a synchronous submission lock that prevents concurrent
   * authentication attempts before React commits the visual loading state.
   */
  const submissionInProgress = useRef(false);

  /**
   * Clears feedback from the previous authentication attempt when the user
   * edits the form or initiates a new submission, preventing outdated
   * messages from remaining visible.
   */
  function clearAuthenticationError(): void {
    setErrorMessage(null);
  }

  /**
   * Validates the field that lost focus while preserving unrelated
   * validation messages.
   *
   * Reuses the individual field validators to maintain consistent
   * validation rules between field blur and full form submission.
   *
   * @param field Field whose input lost focus.
   * @param value Current value of the blurred input.
   */
  function validateFieldOnBlur(field: keyof LoginFieldErrors, value: string): void {
    const error = field === 'email' ? validateEmail(value) : validatePassword(value);

    setFieldErrors((previous) => ({ ...previous, [field]: error }));
  }

  /**
   * Coordinates form submission by collecting credentials, validating
   * all fields, and delegating authentication to the login handler.
   *
   * Prevents invalid form values from reaching the authentication flow
   * and maintains the submission lock and loading state until the
   * handler completes the operation.
   *
   * Provides the navigation function required by the handler and displays
   * any returned failure message without exposing authentication or HTTP
   * implementation details to the presentation layer.
   *
   * @param event Form submission event used to collect credentials
   * and prevent the browser's default submission behavior.
   */
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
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
      const errorMessage = await login({ email, password }, navigate);

      if (errorMessage) {
        setErrorMessage(errorMessage);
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

      <form className={styles.form} onSubmit={handleSubmit} aria-busy={isSubmitting} noValidate>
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
            <p id="email-error" className={styles.fieldError} role="alert">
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
            <p id="password-error" className={styles.fieldError} role="alert">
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
            <LoaderCircle className="button-spinner" size={16} strokeWidth={1.5} aria-hidden="true" />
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
