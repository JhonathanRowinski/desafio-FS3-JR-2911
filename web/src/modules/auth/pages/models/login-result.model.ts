/** Reports the authentication outcome to the login form in presentation terms. */
export type LoginResultModel =
  | {
      /** Indicates that authentication succeeded and the session was established. */
      success: true;
    }
  | {
      /** Indicates that the form should show authentication feedback. */
      success: false;
      /** User-facing message selected by the login handler for this failure. */
      message: string;
    };
