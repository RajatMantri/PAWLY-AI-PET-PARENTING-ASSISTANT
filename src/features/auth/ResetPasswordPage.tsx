import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resetPasswordSchema, type ResetPasswordFormValues } from './schemas';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { friendlyAuthError } from './authErrors';

type Status = 'checking' | 'ready' | 'invalid' | 'done';

export function ResetPasswordPage() {
  const { supabase } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('checking');
  const [values, setValues] = useState<ResetPasswordFormValues>({ password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmPassword?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setStatus('invalid');
      return;
    }

    let active = true;

    // The email link lands here with a recovery code in the URL; exchanging
    // it establishes the session that authorises the password change.
    supabase.auth
      .exchangeCodeForSession(window.location.href)
      .then(({ error }) => {
        if (!active) return;
        setStatus(error ? 'invalid' : 'ready');
      })
      .catch(() => {
        if (active) setStatus('invalid');
      });

    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = resetPasswordSchema.safeParse(values);
    if (!parsed.success) {
      const errors: typeof fieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as 'password' | 'confirmPassword';
        if (!errors[key]) {
          errors[key] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    if (!supabase) {
      setFieldErrors({ form: 'The app is not connected yet. Please try again later.' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setSubmitting(false);

    if (error) {
      setFieldErrors({ form: friendlyAuthError(error.message) });
      return;
    }

    setStatus('done');
    setTimeout(() => navigate('/app/dashboard', { replace: true }), 1200);
  }

  return (
    <AuthLayout>
      {status === 'checking' && (
        <p className="flex items-center justify-center gap-2 py-8 text-sm text-foreground/70">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Checking your reset link…
        </p>
      )}

      {status === 'invalid' && (
        <div className="space-y-5 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-primary">
            This reset link has expired
          </h1>
          <p className="text-sm leading-6 text-foreground/70">
            Password reset links only work once and expire after a while. Request a fresh one and
            it will arrive in moments.
          </p>
          <Button asChild className="rounded-full">
            <Link to="/forgot-password">Request a new link</Link>
          </Button>
        </div>
      )}

      {status === 'ready' && (
        <>
          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-primary">
              Choose a new password
            </h1>
            <p className="mt-2 text-sm leading-6 text-foreground/70">
              Pick something at least 8 characters long.
            </p>
          </div>
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <PasswordInput
              id="password"
              label="New password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={values.password}
              onChange={(value) => setValues((prev) => ({ ...prev, password: value }))}
              error={fieldErrors.password}
            />
            <PasswordInput
              id="confirmPassword"
              label="Confirm new password"
              autoComplete="new-password"
              placeholder="Repeat your new password"
              value={values.confirmPassword}
              onChange={(value) => setValues((prev) => ({ ...prev, confirmPassword: value }))}
              error={fieldErrors.confirmPassword}
            />
            {fieldErrors.form && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {fieldErrors.form}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full rounded-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating password…
                </>
              ) : (
                'Save new password'
              )}
            </Button>
          </form>
        </>
      )}

      {status === 'done' && (
        <p className="py-8 text-center text-sm font-medium text-success-foreground">
          Your password has been updated. Taking you to your dashboard…
        </p>
      )}
    </AuthLayout>
  );
}
