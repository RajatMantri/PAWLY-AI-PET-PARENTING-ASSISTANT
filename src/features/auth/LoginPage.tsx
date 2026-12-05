import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginSchema, type LoginFormValues } from './schemas';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { friendlyAuthError } from './authErrors';

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

export function LoginPage() {
  const { supabase } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<LoginFormValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrors({});

    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormErrors;
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    if (!supabase) {
      setErrors({ form: 'The app is not connected yet. Please try again later.' });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      setSubmitting(false);
      setErrors({ form: friendlyAuthError(error.message) });
      return;
    }

    navigate('/app/dashboard', { replace: true });
  }

  return (
    <AuthLayout>
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <PawlyMark />
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-primary">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-6 text-foreground/70">
          Log in to see today&rsquo;s care plan for your pets.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={(e) => setValues((prev) => ({ ...prev, email: e.target.value }))}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && (
            <p id="email-error" className="text-sm text-destructive">{errors.email}</p>
          )}
        </div>

        <PasswordInput
          id="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          value={values.password}
          onChange={(value) => setValues((prev) => ({ ...prev, password: value }))}
          error={errors.password}
        />

        {errors.form && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errors.form}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="w-full rounded-full">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Logging in…
            </>
          ) : (
            'Log in'
          )}
        </Button>

        <div className="flex flex-col items-center gap-2 text-sm text-foreground/70">
          <Link to="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
            Forgot your password?
          </Link>
          <p>
            New to Pawly?{' '}
            <Link to="/signup" className="font-medium text-primary underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </form>
    </AuthLayout>
  );
}

function PawlyMark() {
  return <span className="font-display text-xl font-bold">P</span>;
}
