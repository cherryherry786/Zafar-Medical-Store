import { Component, Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { GuestOnly, RequireAdmin, RequireAuth } from "./components/guards/RouteGuards";
import { AdminLayout } from "./components/layout/AdminLayout";
import { CustomerLayout } from "./components/layout/CustomerLayout";
import { Button } from "./components/ui/Button";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { SettingsProvider } from "./contexts/SettingsContext";
import { ToastProvider } from "./contexts/ToastContext";
import { isStoreConfigured } from "./lib/supabase";

// Public & Customer Pages
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import LoginPage from "./pages/auth/LoginPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import SignUpPage from "./pages/auth/SignUpPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import MyOrdersPage from "./pages/customer/MyOrdersPage";
import MyProfilePage from "./pages/customer/MyProfilePage";
import OrderConfirmationPage from "./pages/customer/OrderConfirmationPage";
import OrderDetailsPage from "./pages/customer/OrderDetailsPage";
import UploadPrescriptionPage from "./pages/customer/UploadPrescriptionPage";
import AboutUsPage from "./pages/public/AboutUsPage";
import CartPage from "./pages/public/CartPage";
import ContactUsPage from "./pages/public/ContactUsPage";
import HomePage from "./pages/public/HomePage";
import NotFoundPage from "./pages/public/NotFoundPage";
import ProductDetailPage from "./pages/public/ProductDetailPage";
import ShopPage from "./pages/public/ShopPage";
import StaticPage from "./pages/public/StaticPage";

// Lazy-loaded Admin Pages
const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminProductsPage = lazy(() => import("./pages/admin/AdminProductsPage"));
const AdminProductFormPage = lazy(() => import("./pages/admin/AdminProductFormPage"));
const AdminCategoriesPage = lazy(() => import("./pages/admin/AdminCategoriesPage"));
const AdminOrdersPage = lazy(() => import("./pages/admin/AdminOrdersPage"));
const AdminOrderDetailsPage = lazy(() => import("./pages/admin/AdminOrderDetailsPage"));
const AdminPrescriptionsPage = lazy(() => import("./pages/admin/AdminPrescriptionsPage"));
const AdminCustomersPage = lazy(() => import("./pages/admin/AdminCustomersPage"));
const AdminSettingsPage = lazy(() => import("./pages/admin/AdminSettingsPage"));

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#D8E5DE] rounded-[12px] p-8 text-center shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
            <h1 className="text-xl font-bold text-[#14261F] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5E7068] mb-5">
              Please reload the page to continue.
            </p>
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
            >
              Reload page
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AdminLoader() {
  return (
    <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
      <div className="h-9 w-9 border-4 border-[#12805C] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  if (!isStoreConfigured) {
    return (
      <div className="min-h-screen bg-[#F6F9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#D8E5DE] rounded-[12px] p-8 text-center shadow-[0_2px_8px_rgba(20,38,31,0.06)]">
          <h1 className="text-xl font-bold text-[#14261F] mb-2">
            This store is not configured yet
          </h1>
          <p className="text-sm text-[#5E7068]">
            Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to
            enable the storefront.
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
            <CartProvider>
              <BrowserRouter>
                <Suspense fallback={<AdminLoader />}>
                  <Routes>
                    {/* Customer & Public Layout */}
                    <Route element={<CustomerLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/shop" element={<ShopPage />} />
                      <Route path="/product/:slug" element={<ProductDetailPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route
                        path="/upload-prescription"
                        element={<UploadPrescriptionPage />}
                      />
                      <Route path="/about" element={<AboutUsPage />} />
                      <Route path="/contact" element={<ContactUsPage />} />
                      <Route path="/terms" element={<StaticPage type="terms" />} />
                      <Route
                        path="/privacy"
                        element={<StaticPage type="privacy" />}
                      />
                      <Route
                        path="/delivery-policy"
                        element={<StaticPage type="delivery" />}
                      />
                      <Route
                        path="/returns"
                        element={<StaticPage type="returns" />}
                      />

                      <Route
                        path="/login"
                        element={
                          <GuestOnly>
                            <LoginPage />
                          </GuestOnly>
                        }
                      />
                      <Route
                        path="/signup"
                        element={
                          <GuestOnly>
                            <SignUpPage />
                          </GuestOnly>
                        }
                      />
                      <Route
                        path="/forgot-password"
                        element={
                          <GuestOnly>
                            <ForgotPasswordPage />
                          </GuestOnly>
                        }
                      />
                      <Route
                        path="/reset-password"
                        element={<ResetPasswordPage />}
                      />

                      <Route
                        path="/checkout"
                        element={
                          <RequireAuth>
                            <CheckoutPage />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/order-confirmation/:orderNumber"
                        element={
                          <RequireAuth>
                            <OrderConfirmationPage />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/account/profile"
                        element={
                          <RequireAuth>
                            <MyProfilePage />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/account/orders"
                        element={
                          <RequireAuth>
                            <MyOrdersPage />
                          </RequireAuth>
                        }
                      />
                      <Route
                        path="/account/orders/:orderNumber"
                        element={
                          <RequireAuth>
                            <OrderDetailsPage />
                          </RequireAuth>
                        }
                      />

                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    {/* Admin Routes */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route
                      element={
                        <RequireAdmin>
                          <AdminLayout />
                        </RequireAdmin>
                      }
                    >
                      <Route path="/admin" element={<AdminDashboardPage />} />
                      <Route
                        path="/admin/products"
                        element={<AdminProductsPage />}
                      />
                      <Route
                        path="/admin/products/new"
                        element={<AdminProductFormPage />}
                      />
                      <Route
                        path="/admin/products/:id/edit"
                        element={<AdminProductFormPage />}
                      />
                      <Route
                        path="/admin/categories"
                        element={<AdminCategoriesPage />}
                      />
                      <Route path="/admin/orders" element={<AdminOrdersPage />} />
                      <Route
                        path="/admin/orders/:orderNumber"
                        element={<AdminOrderDetailsPage />}
                      />
                      <Route
                        path="/admin/prescriptions"
                        element={<AdminPrescriptionsPage />}
                      />
                      <Route
                        path="/admin/customers"
                        element={<AdminCustomersPage />}
                      />
                      <Route
                        path="/admin/settings"
                        element={<AdminSettingsPage />}
                      />
                    </Route>
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </CartProvider>
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </AppErrorBoundary>
  );
}
