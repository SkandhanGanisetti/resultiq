// Turns any API error into a friendly message for the user.
export function getErrorMessage(error) {
  if (error?.response) {
    const { status, data } = error.response;
    if (data?.message) return data.message;
    if (status >= 500) return 'Something went wrong on the server. Please try again.';
    return 'The request could not be completed.';
  }
  if (error?.request) {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  return error?.message || 'Something went wrong. Please try again.';
}
