import { lazy, Suspense } from "react";

import {
  Routes,
  Route,
  Navigate,
  Link,
} from "react-router-dom";

import { Box, Typography, Button } from "@mui/material";

import LoadingScreen from "../components/common/LoadingScreen";
import ErrorBoundary from "../components/common/ErrorBoundary";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Account from "../pages/Account";

import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "./ProtectedRoute";

import { useAuth } from "../context/AuthContext";
import { dashboardPath } from "../utils/session";

import AdminDashboard from "../pages/admin/AdminDashboard";
import UserManagement from "../pages/admin/UserManagement";
import PasswordAnalyzer from "../pages/modules/PasswordAnalyzer";
import PhishingDetector from "../pages/modules/PhishingDetector.jsx";

// ==========================================
// LAZY LOADED PAGES
// ==========================================

const LandingPage = lazy(() =>
  import("../pages/public/LandingPage")
);

const WebsiteScanner = lazy(() =>
  import("../pages/modules/WebsiteScanner")
);

const QrScanner = lazy(() =>
  import("../pages/modules/QrScanner")
);

const VirtualBanking = lazy(() =>
  import("../pages/modules/VirtualBanking")
);

const AtmSimulator = lazy(() =>
  import("../pages/modules/AtmSimulator")
);

const UpiSimulator = lazy(() =>
  import("../pages/modules/UpiSimulator")
);

// FIREWALL SIMULATOR

const FirewallSimulator = lazy(() =>
  import("../pages/modules/FirewallSimulator")
);

const EncryptionSimulator = lazy(() =>
  import("../pages/modules/EncryptionSimulator")
);

const CyberQuiz = lazy(() =>
  import("../pages/modules/CyberSafetyQuiz")
);

const UserDashboard = lazy(() =>
  import("../pages/user/UserDashboard")
);

const GuestDashboard = lazy(() =>
  import("../pages/guest/GuestDashboard")
);

// ==========================================
// ROLE CONFIGURATION
// ==========================================

const panels = [
  {
    role: "ADMIN",
    path: "/admin",
    Dashboard: AdminDashboard,
  },
  {
    role: "USER",
    path: "/user",
    Dashboard: UserDashboard,
  },
  {
    role: "GUEST",
    path: "/guest",
    Dashboard: GuestDashboard,
  },
];

// ==========================================
// HOME REDIRECTION
// ==========================================

function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Navigate
      to={user ? dashboardPath(user.role) : "/login"}
      replace
    />
  );
}

// ==========================================
// UNAUTHORIZED PAGE
// ==========================================

function Unauthorized() {
  return (
    <Box sx={{ textAlign: "center", p: 3, mt: 10 }}>
      <Typography
        variant="h2"
        color="error"
        fontWeight={700}
      >
        403
      </Typography>

      <Typography variant="h5" sx={{ my: 2 }}>
        Access Denied
      </Typography>

      <Typography color="text.secondary">
        You do not have permission to access this page.
      </Typography>

      <Button
        component={Link}
        to="/"
        variant="contained"
        sx={{ mt: 3 }}
      >
        Return to Workspace
      </Button>
    </Box>
  );
}

// ==========================================
// APPLICATION ROUTES
// ==========================================

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route
          path="/"
          element={
            <ErrorBoundary key="landing-page">
              <LandingPage />
            </ErrorBoundary>
          }
        />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        {/* ROLE BASED PROTECTED ROUTES */}

        {panels.map(({ role, path, Dashboard }) => (
          <Route
            key={role}
            element={
              <ProtectedRoute allowedRoles={[role]} />
            }
          >
            <Route
              path={path}
              element={<DashboardLayout />}
            >
              <Route
                index
                element={
                  <Navigate to="dashboard" replace />
                }
              />

              {/* DASHBOARD */}

              <Route
                path="dashboard"
                element={
                  <ErrorBoundary key={`${role}-dashboard`}>
                    <Dashboard />
                  </ErrorBoundary>
                }
              />

              {/* ADMIN USER MANAGEMENT */}

              {role === "ADMIN" && (
                <Route
                  path="users"
                  element={
                    <ErrorBoundary key="admin-users">
                      <UserManagement />
                    </ErrorBoundary>
                  }
                />
              )}

              {/* PASSWORD ANALYZER */}

              <Route
                path="password-analyzer"
                element={
                  <ErrorBoundary key={`${role}-password`}>
                    <PasswordAnalyzer />
                  </ErrorBoundary>
                }
              />

              {/* PHISHING DETECTOR */}

              <Route
                path="phishing-detector"
                element={
                  <ErrorBoundary key={`${role}-phishing`}>
                    <PhishingDetector />
                  </ErrorBoundary>
                }
              />

              {/* WEBSITE SCANNER */}

              <Route
                path="url-scanner"
                element={
                  <ErrorBoundary key={`${role}-website`}>
                    <Suspense fallback={<LoadingScreen />}>
                      <WebsiteScanner />
                    </Suspense>
                  </ErrorBoundary>
                }
              />

              {/* QR CODE SCANNER */}

              <Route
                path="qr-scanner"
                element={
                  <ErrorBoundary key={`${role}-qr`}>
                    <Suspense fallback={<LoadingScreen />}>
                      <QrScanner />
                    </Suspense>
                  </ErrorBoundary>
                }
              />

              {/* ======================================
                  VIRTUAL BANKING SIMULATOR
                  ADMIN AND USER ONLY
              ====================================== */}

              <Route
                path="banking"
                element={
                  role === "ADMIN" || role === "USER" ? (
                    <ErrorBoundary key={`${role}-banking`}>
                      <Suspense fallback={<LoadingScreen />}>
                        <VirtualBanking />
                      </Suspense>
                    </ErrorBoundary>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      replace
                    />
                  )
                }
              />

              {/* ======================================
                  ATM SIMULATOR
                  ADMIN AND USER ONLY
              ====================================== */}

              <Route
                path="atm"
                element={
                  role === "ADMIN" || role === "USER" ? (
                    <ErrorBoundary key={`${role}-atm`}>
                      <Suspense fallback={<LoadingScreen />}>
                        <AtmSimulator />
                      </Suspense>
                    </ErrorBoundary>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      replace
                    />
                  )
                }
              />

              {/* ======================================
                  UPI PAYMENT SIMULATOR
                  ADMIN AND USER ONLY
              ====================================== */}

              <Route
                path="upi"
                element={
                  role === "ADMIN" || role === "USER" ? (
                    <ErrorBoundary key={`${role}-upi`}>
                      <Suspense fallback={<LoadingScreen />}>
                        <UpiSimulator />
                      </Suspense>
                    </ErrorBoundary>
                  ) : (
                    <Navigate
                      to="/unauthorized"
                      replace
                    />
                  )
                }
              />

              {/* ======================================
                  FIREWALL SIMULATOR
                  ADMIN, USER AND GUEST
              ====================================== */}

              <Route
                path="firewall"
                element={
                  <ErrorBoundary key={`${role}-firewall`}>
                    <Suspense fallback={<LoadingScreen />}>
                      <FirewallSimulator />
                    </Suspense>
                  </ErrorBoundary>
                }
              />

                            {/* ENCRYPTION & DECRYPTION */}

              <Route
                path="encryption"
                element={
                  <ErrorBoundary key={`${role}-encryption`}>
                    <Suspense fallback={<LoadingScreen />}>
                      <EncryptionSimulator />
                    </Suspense>
                  </ErrorBoundary>
                }
              />

              {/* CYBER SAFETY QUIZ */}

              <Route
                path="quiz"
                element={
                  <ErrorBoundary key={`${role}-quiz`}>
                    <Suspense fallback={<LoadingScreen />}>
                      <CyberQuiz />
                    </Suspense>
                  </ErrorBoundary>
                }
              />

              {/* ACCOUNT */}

              <Route
                path="account"
                element={<Account />}
              />

            </Route>
          </Route>
        ))}

        {/* UNAUTHORIZED ROUTE */}

        <Route
          path="/unauthorized"
          element={<Unauthorized />}
        />

        {/* FALLBACK ROUTE */}

        <Route path="*" element={<Home />} />

      </Routes>
    </Suspense>
  );
}

