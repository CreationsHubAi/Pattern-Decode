import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Mfa from './pages/Mfa';
import Home from './pages/Home';
import Investigate from './pages/Investigate';
import Topic from './pages/Topic';
import ReportView from './pages/ReportView';
import ReportEdit from './pages/ReportEdit';
import { loginPath } from '@/lib/theme';

// Sends a signed-out visitor to sign in, and back to where they were afterwards.
const ToLogin = () => <Navigate to={loginPath()} replace />;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      {/* Anyone can read: the home page, every topic and every published report. */}
      <Route path="/" element={<Home />} />
      <Route path="/t/:slug" element={<Topic />} />
      <Route path="/t/:slug/:section" element={<Topic />} />
      <Route path="/report/:id" element={<ReportView />} />
      <Route path="/example" element={<Navigate to="/t/example" replace />} />
      {/* Starting an investigation and writing a report need an account. */}
      <Route element={<ProtectedRoute unauthenticatedElement={<ToLogin />} />}>
        <Route path="/investigate" element={<Investigate />} />
        <Route path="/report/:id/edit" element={<ReportEdit />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App