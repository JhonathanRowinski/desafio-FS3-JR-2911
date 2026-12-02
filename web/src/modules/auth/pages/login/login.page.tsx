import { Eye, EyeOff } from 'lucide-react';
import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { isValidEmail } from '../../../../shared/utils/email.validator';
import { login } from './login.handler';
import styles from './login.page.module.scss';

/** Field messages shared by individual blur validation and full submission validation. */
type LoginFieldErrors = Partial<Record<'email' | 'password', string>>;

/**
 * Applies the login email requirements after blur and before submission.
 * @param email Email entered in the form, which may include surrounding whitespace.
 * @returns A field message when the email is missing or invalid.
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
 * Collects validation messages for both credentials, including untouched fields.
 * @param email Email collected from the form.
 * @param password Original password collected from the form.
 * @returns Field messages used to decide whether authentication can start.
 */
function validateForm(email: string, password: string): LoginFieldErrors {
  return {
    email: validateEmail(email),
    password: validatePassword(password),
  };
}

/**
 * Presents the login form, validates credentials on blur and submit, and displays the
 * outcome returned by the authentication handler. The inputs retain their own values.
 */
export default function LoginPage() {
    /** Provides client-side navigation to complete the authentication flow. */
  const navigate = useNavigate();

  /**
   * Controls the visibility of the password in the login form.
   */
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  /** Drives loading feedback and prevents edits while the submitted credentials are in use. */
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Keeps field feedback visible until that field is validated again. */
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  /** Holds the presentation message from a failed login attempt. */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /** Blocks concurrent submissions before React commits the loading state. */
  const submissionInProgress = useRef(false);

  /** Clears the previous login failure once the user begins editing credentials. */
  function clearAuthenticationError(): void {
    setErrorMessage(null);
  }

  /**
   * Revalidates the field that lost focus and preserves the other field's feedback.
   * @param field Field whose value was committed by leaving the input.
   * @param value Current value of the blurred input.
   */
  function validateFieldOnBlur(field: keyof LoginFieldErrors, value: string): void {
    const error = field === 'email' ? validateEmail(value) : validatePassword(value);

    setFieldErrors((previous) => ({ ...previous, [field]: error }));
  }

  /**
   * Collects credentials from the native form, validates both fields, and delegates login.
   * Owns the submission lock and loading feedback until the handler finishes.
   * @param event Form event used to read the uncontrolled inputs and prevent native navigation.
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
            <p>{errorMessage}</p>
          </div>
        )}

        <button
          type="submit"
          className={`button button-primary ${styles.submitButton}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <p className={styles.registerPrompt}>
        Não tem conta? <Link to="/cadastro">Cadastre-se</Link>
      </p>
    </main>
  );
}
