import { MIN_PASSWORD_LENGTH } from '../../../shared/rules';

export { MIN_PASSWORD_LENGTH };

export const nameField = {
  autoComplete: 'name',
  textContentType: 'name',
  autoCorrect: false,
  importantForAutofill: 'yes',
};

export const emailField = {
  autoComplete: 'email',
  textContentType: 'username',
  keyboardType: 'email-address',
  autoCapitalize: 'none',
  autoCorrect: false,
  importantForAutofill: 'yes',
};

export const currentPasswordField = {
  secureTextEntry: true,
  autoComplete: 'current-password',
  textContentType: 'password',
  autoCapitalize: 'none',
  autoCorrect: false,
  importantForAutofill: 'yes',
};

export const newPasswordField = {
  secureTextEntry: true,
  autoComplete: 'new-password',
  textContentType: 'newPassword',
  passwordRules: `minlength: ${MIN_PASSWORD_LENGTH};`,
  autoCapitalize: 'none',
  autoCorrect: false,
  importantForAutofill: 'yes',
};
