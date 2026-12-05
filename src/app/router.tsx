import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { LandingPage } from '@/features/dashboard/LandingPage';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { PlaceholderPage } from '@/features/dashboard/PlaceholderPage';
import { MyPetsPage } from '@/features/pets/MyPetsPage';
import { PetFormPage } from '@/features/pets/PetFormPage';
import { PetProfilePage } from '@/features/pets/PetProfilePage';
import { AuthGuard, RedirectIfAuthenticated } from '@/features/auth/AuthGuard';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { AppShell } from '@/components/layout/AppShell';
import { CareRoutinesPage } from '@/features/care/pages/CareRoutinesPage';
import { CareHistoryPage } from '@/features/care/pages/CareHistoryPage';

function AppShellRoute() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />

      {/* Auth screens: signed-in users are sent to the dashboard instead */}
      <Route element={<RedirectIfAuthenticated />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Protected application shell */}
      <Route element={<AuthGuard />}>
        <Route path="/app/dashboard" element={<Dashboard />} />
        <Route element={<AppShellRoute />}>
          <Route path="/app/pets" element={<MyPetsPage />} />
          <Route path="/app/pets/new" element={<PetFormPage />} />
          <Route path="/app/pets/:petId" element={<PetProfilePage />} />
          <Route path="/app/pets/:petId/edit" element={<PetFormPage />} />
          <Route path="/app/care" element={<CareRoutinesPage />} />
          <Route path="/app/care/history" element={<CareHistoryPage />} />
        </Route>
        <Route
          path="/app/health"
          element={
            <PlaceholderPage
              title="Health Records"
              description="Vaccinations and grooming records arrive in Phase 7."
            />
          }
        />
        <Route
          path="/app/appointments"
          element={
            <PlaceholderPage
              title="Appointments"
              description="Vet appointment scheduling arrives in Phase 7."
            />
          }
        />
        <Route
          path="/app/planner"
          element={
            <PlaceholderPage
              title="AI Care Planner"
              description="AI-generated care routines arrive in Phase 8."
            />
          }
        />
        <Route
          path="/app/settings"
          element={
            <PlaceholderPage
              title="Settings"
              description="Profile settings arrive in Phase 9."
            />
          }
        />
      </Route>

      <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
