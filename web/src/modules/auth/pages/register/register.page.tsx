import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link } from 'react-router';

import { isValidEmail } from '../../../../shared/utils/email.validator';
import { register } from './register.handler';
import styles from './register.page.module.scss';

/**
 * Represents validation messages associated with registration fields,
 * allowing individual field validation and full form submission
 * to share the same feedback structure.
 */
type RegisterFieldErrors = Partial<
  Record<'name' | 'email' | 'password' | 'confirmPassword', string>
>;

/**
 * Applies the registration name requirements during field blur and form
 * submission, preventing missing or oversized names from reaching the API.
 *
 * @param name Full name entered in the form, possibly with surrounding whitespace.
 * @returns A validation message when the name is missing or exceeds
 * the maximum length requirement; otherwise, undefined.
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
 * Applies the registration email requirements during field blur and form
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
 * preventing incomplete credentials from reaching the registration handler.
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
 * Ensures that the password confirmation matches the original credential
 * during field blur and form submission, preventing inconsistent passwords
 * from reaching the registration flow.
 *
 * @param password Original password entered in the form, including whitespace.
 * @param confirmPassword Confirmation value used exclusively for form validation.
 * @returns A validation message when the confirmation is missing or differs
 * from the original password; otherwise, undefined.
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
 * Consolidates the individual field validations during form submission,
 * including fields the user has not interacted with, to ensure that
 * registration starts only when all form requirements are satisfied.
 *
 * @param name Full name collected from the form.
 * @param email Email collected from the form.
 * @param password Original password used to create the account.
 * @param confirmPassword Confirmation value used exclusively for form validation.
 * @returns Validation messages used to determine whether registration can proceed.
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
 * Presents the account creation form and coordinates field validation,
 * submission feedback, and interaction with the registration handler.
 *
 * Keeps credential values within native form inputs and delegates account
 * creation and subsequent authentication to the handler, keeping session
 * management and API error handling outside the presentation layer.
 */
export default function RegisterPage() {
  /**
   * Controls the visibility of the original password field, allowing the
   * user to review the credential before registration without modifying
   * its underlying value.
   */
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  /**
   * Controls the visibility of the password confirmation independently
   * from the original password field, allowing the user to review both
   * credentials before registration.
   */
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  /**
   * Controls the visual loading state throughout account creation and
   * subsequent authentication, displaying the submission spinner and
   * preventing changes to the credentials while the operation is in progress.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Stores validation messages associated with individual form fields,
   * keeping their feedback visible until the corresponding validation
   * is executed again during field blur or form submission.
   */
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

  /**
   * Stores the user-facing message returned by the registration handler
   * when account creation or subsequent automatic authentication fails,
   * keeping HTTP error details outside the presentation layer.
   */
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Provides a synchronous submission lock that prevents concurrent
   * registration flows before React commits the visual loading state.
   */
  const submissionInProgress = useRef(false);

  /**
   * Clears feedback from the previous registration flow when the user
   * edits the form or initiates a new submission, preventing outdated
   * messages from remaining visible.
   */
  function clearRegistrationError(): void {
    setErrorMessage(null);
  }

  /**
   * Validates the field that lost focus while preserving unrelated
   * validation messages.
   *
   * Revalidates password confirmation when the original password changes
   * and a confirmation has already been provided, using native form values
   * to maintain consistency without introducing controlled inputs.
   *
   * @param field Field whose input lost focus.
   * @param input Blurred input used to retrieve its current value and,
   * when necessary, the related password fields.
   */
  function validateFieldOnBlur(field: keyof RegisterFieldErrors, input: HTMLInputElement): void {
    const errors: RegisterFieldErrors = {};

    if (field === 'name' || field === 'email') {
      errors[field] = field === 'name' ? validateName(input.value) : validateEmail(input.value);
    } else if (input.form) {
      const values = new FormData(input.form);
      const password = String(values.get('password') ?? '');
      const confirmPassword = String(values.get('confirmPassword') ?? '');

      if (field === 'password') {
        errors.password = validatePassword(password);
      }

      if (field === 'confirmPassword' || confirmPassword) {
        errors.confirmPassword = validateConfirmPassword(password, confirmPassword);
      }
    }

    setFieldErrors((previous) => ({ ...previous, ...errors }));
  }

  /**
   * Coordinates form submission by collecting account details, validating
   * all fields, and delegating registration to the registration handler.
   *
   * Ensures that password confirmation remains restricted to form validation
   * and maintains the submission lock and loading state throughout account
   * creation and subsequent automatic authentication.
   *
   * Displays any failure message returned by the handler without exposing
   * authentication or HTTP implementation details to the presentation layer.
   *
   * @param event Form submission event used to collect account details
   * and prevent the browser's default submission behavior.
   */
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') ?? '').trim();
    const email = String(values.get('email') ?? '').trim();
    const password = String(values.get('password') ?? '');
    const confirmPassword = String(values.get('confirmPassword') ?? '');
    const errors = validateForm(name, email, password, confirmPassword);

    setFieldErrors(errors);
    clearRegistrationError();

    if (errors.name || errors.email || errors.password || errors.confirmPassword) {
      return;
    }

    submissionInProgress.current = true;
    setIsSubmitting(true);

    try {
      const errorMessage = await register({ name, email, password });

      if (errorMessage) {
        setErrorMessage(errorMessage);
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

      <form className={styles.form} onSubmit={handleSubmit} aria-busy={isSubmitting} noValidate>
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
            <p id="name-error" className={styles.fieldError} role="alert">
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
            <p id="password-error" className={styles.fieldError} role="alert">
              {fieldErrors.password}
            </p>
          ) : (
            <p id="password-hint" className={styles.fieldHint}>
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
            <p id="confirm-password-error" className={styles.fieldError} role="alert">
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
            <LoaderCircle className="button-spinner" size={16} strokeWidth={1.5} aria-hidden="true" />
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
