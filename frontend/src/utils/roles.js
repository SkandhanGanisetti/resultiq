// Where each role lands after logging in.
export const homePathForRole = (role) =>
  role === 'admin' ? '/admin/dashboard' : '/student/results';
