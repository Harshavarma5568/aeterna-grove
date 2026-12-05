import { Suspense, lazy, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import PublicLayout from '@/layouts/PublicLayout';
import AccountLayout from '@/layouts/AccountLayout';
import AdminLayout from '@/layouts/AdminLayout';
import { RequireCustomer, RequirePermission, RequireStaff } from '@/components/Guards';
import ErrorBoundary from '@/components/ErrorBoundary';
import Toaster from '@/components/Toaster';
import Loader from '@/components/Loader';

const Home = lazy(() => import('@/pages/Home'));
const Products = lazy(() => import('@/pages/Products'));
const ProductDetail = lazy(() => import('@/pages/ProductDetail'));
const Manufacturing = lazy(() => import('@/pages/Manufacturing'));
const Traceability = lazy(() => import('@/pages/Traceability'));
const TraceabilityLookup = lazy(() => import('@/pages/Traceability').then((m) => ({ default: m.TraceabilityLookup })));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const Cart = lazy(() => import('@/pages/Cart'));
const Checkout = lazy(() => import('@/pages/Checkout'));

const AccountHome = lazy(() => import('@/pages/account/AccountHome'));
const Orders = lazy(() => import('@/pages/account/Orders'));
const OrderDetail = lazy(() => import('@/pages/account/OrderDetail'));
const Referrals = lazy(() => import('@/pages/account/Referrals'));
const Network = lazy(() => import('@/pages/account/Network'));
const Rewards = lazy(() => import('@/pages/account/Rewards'));
const Wallet = lazy(() => import('@/pages/account/Wallet'));
const Redeem = lazy(() => import('@/pages/account/Redeem'));
const Withdrawals = lazy(() => import('@/pages/account/Withdrawals'));
const BatchHistory = lazy(() => import('@/pages/account/BatchHistory'));
const Addresses = lazy(() => import('@/pages/account/Addresses'));
const Notifications = lazy(() => import('@/pages/account/Notifications'));
const Profile = lazy(() => import('@/pages/account/Profile'));
const Settings = lazy(() => import('@/pages/account/Settings'));

const AdminOverview = lazy(() => import('@/pages/admin/AdminOverview'));
const AdminProducts = lazy(() => import('@/pages/admin/AdminProducts'));
const AdminBatches = lazy(() => import('@/pages/admin/AdminBatches'));
const AdminInventory = lazy(() => import('@/pages/admin/AdminInventory'));
const AdminOrders = lazy(() => import('@/pages/admin/AdminOrders'));
const AdminCustomers = lazy(() => import('@/pages/admin/AdminCustomers'));
const AdminReferrals = lazy(() => import('@/pages/admin/AdminReferrals'));
const AdminRewards = lazy(() => import('@/pages/admin/AdminRewards'));
const AdminWithdrawals = lazy(() => import('@/pages/admin/AdminWithdrawals'));
const AdminSettings = lazy(() => import('@/pages/admin/AdminSettings'));

const NotFound = () => (
  <section className="mx-auto max-w-md px-6 py-24 text-center">
    <h1 className="text-6xl font-semibold text-forest">Page not found</h1>
    <p className="mt-2 text-charcoal/70">That address does not exist.</p>
    <Link to="/products" className="btn-forest mt-6">Explore our oils</Link>
  </section>
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

const guard = (perm: Parameters<typeof RequirePermission>[0]['perm']) => <RequirePermission perm={perm} />;

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:productId" element={<ProductDetail />} />
            <Route path="/manufacturing" element={<Manufacturing />} />
            <Route path="/traceability" element={<TraceabilityLookup />} />
            <Route path="/traceability/:batchId" element={<Traceability />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<RequireCustomer />}>
            <Route path="/account" element={<AccountLayout />}>
              <Route index element={<AccountHome />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:orderId" element={<OrderDetail />} />
              <Route path="referrals" element={<Referrals />} />
              <Route path="network" element={<Network />} />
              <Route path="rewards" element={<Rewards />} />
              <Route path="wallet" element={<Wallet />} />
              <Route path="redeem" element={<Redeem />} />
              <Route path="withdrawals" element={<Withdrawals />} />
              <Route path="batches" element={<BatchHistory />} />
              <Route path="addresses" element={<Addresses />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<RequireStaff />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route element={guard('dashboard.view')}><Route index element={<AdminOverview />} /></Route>
              <Route element={guard('products.manage')}><Route path="products" element={<AdminProducts />} /></Route>
              <Route element={guard('batches.view')}><Route path="batches" element={<AdminBatches />} /></Route>
              <Route element={guard('inventory.view')}><Route path="inventory" element={<AdminInventory />} /></Route>
              <Route element={guard('orders.view')}><Route path="orders" element={<AdminOrders />} /></Route>
              <Route element={guard('customers.view')}><Route path="customers" element={<AdminCustomers />} /></Route>
              <Route element={guard('referrals.view')}><Route path="referrals" element={<AdminReferrals />} /></Route>
              <Route element={guard('rewards.view')}><Route path="rewards" element={<AdminRewards />} /></Route>
              <Route element={guard('withdrawals.view')}><Route path="withdrawals" element={<AdminWithdrawals />} /></Route>
              <Route element={guard('settings.manage')}><Route path="settings" element={<AdminSettings />} /></Route>
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </ErrorBoundary>
  );
}
