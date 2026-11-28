/** Keep older validation messages readable if passed by an imported fixture. */
export function displayCopy(message: string) {
  return message
    .replace('This email isn’t registered in the demo. Choose one of the demo accounts below.', 'This email isn’t registered. Choose an account below.')
    .replace('This action is not available for your demo account.', 'This action is not available for your account.')
    .replace('Unable to access or save browser demo data.', 'Unable to access or save your browser data.');
}
