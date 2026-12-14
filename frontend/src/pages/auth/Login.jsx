import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { getErrorMessage } from '../../utils/errors.js';
import { homePathForRole } from '../../utils/roles.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';

const schema = z.object({
  username: z.string().trim().min(1, 'This field is required'),
  password: z.string().min(1, 'Password is required'),
});

const ROLE_TEXT = {
  admin: {
    heading: 'Admin sign in',
    helper: 'Manage examinations, marks and performance reports.',
    label: 'Email',
    placeholder: 'admin@resultiq.edu',
  },
  student: {
    heading: 'Student sign in',
    helper: 'View your examination results and performance.',
    label: 'Enrollment number',
    placeholder: 'e.g. 22B81A0501',
  },
};

export default function Login() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { username: '', password: '' } });

  if (isAuthenticated) return <Navigate to={homePathForRole(user.role)} replace />;

  const text = ROLE_TEXT[role];

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setServerError('');
    reset();
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const loggedIn = await login({ ...values, role });
      navigate(homePathForRole(loggedIn.role), { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Form side */}
      <div className="flex w-full flex-col justify-center px-6 py-10 sm:px-12 lg:w-1/2 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xl font-semibold">ResultIQ</span>
          </div>

          <h1 className="text-2xl font-semibold">{text.heading}</h1>
          <p className="mt-1.5 text-sm text-muted">{text.helper}</p>

          {/* Role toggle */}
          <div
            className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Sign in as"
          >
            {['admin', 'student'].map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={role === value}
                onClick={() => switchRole(value)}
                className={`rounded-md py-2 text-sm font-medium capitalize transition-colors ${
                  role === value ? 'bg-surface text-primary shadow-sm' : 'text-muted hover:text-ink'
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            {serverError && <Alert>{serverError}</Alert>}

            <Input
              label={text.label}
              placeholder={text.placeholder}
              autoComplete="username"
              error={errors.username?.message}
              {...register('username')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="text-muted hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              }
              {...register('password')}
            />

            <Button type="submit" loading={isSubmitting} className="w-full">
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>

      {/* Brand side (desktop only) */}
      <div className="hidden flex-col justify-between bg-primary p-12 text-white lg:flex lg:w-1/2">
        <span className="text-sm font-medium text-white/80">ResultIQ</span>
        <div>
          <h2 className="max-w-md text-4xl font-semibold leading-tight">
            Manage results. Understand performance.
          </h2>
          <p className="mt-4 max-w-md text-white/80">
            One place to record marks, calculate grades automatically and see how every class is doing.
          </p>
        </div>
        <span className="text-xs text-white/60">Online Examination Result and Performance Analysis System</span>
      </div>
    </div>
  );
}
