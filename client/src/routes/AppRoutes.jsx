import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from './paths';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import AuthLayout from '../components/layout/AuthLayout';
import DashboardLayout from '../components/layout/DashboardLayout';
import PublicLayout from '../components/layout/PublicLayout';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import VerifyEmail from '../pages/auth/VerifyEmail';
import ResetPassword from '../pages/auth/ResetPassword';
import TravellerDashboard from '../pages/traveller/Dashboard';
import PartnerDashboard from '../pages/partner/Dashboard';
import AdminDashboard from '../pages/admin/Dashboard';
import Wishlist from '../pages/traveller/Wishlist';
import WriteReview from '../pages/traveller/WriteReview';
import AdminUsers from '../pages/admin/Users';
import AdminPackages from '../pages/admin/Packages';
import AdminBookings from '../pages/admin/Bookings';
import AdminReviews from '../pages/admin/Reviews';
import Profile from '../pages/shared/Profile';
import NotFound from '../pages/public/NotFound';
import Home from '../pages/public/Home';
import Destinations from '../pages/public/Destinations';
import DestinationDetail from '../pages/public/DestinationDetail';
import Packages from '../pages/public/Packages';
import PackageDetail from '../pages/public/PackageDetail';
import MyTrips from '../pages/traveller/MyTrips';
import TripForm from '../pages/traveller/TripForm';
import TripPlanner from '../pages/traveller/TripPlanner';
import Checkout from '../pages/traveller/Checkout';
import Payment from '../pages/traveller/Payment';
import Confirmed from '../pages/traveller/Confirmed';
import MyBookings from '../pages/traveller/MyBookings';
import BookingDetail from '../pages/traveller/BookingDetail';
import BookingRequests from '../pages/partner/BookingRequests';
import CheckoutLayout from '../components/layout/CheckoutLayout';
import MyPackages from '../pages/partner/MyPackages';
import PackageForm from '../pages/partner/PackageForm';
import AdminDestinations from '../pages/admin/Destinations';
import DestinationForm from '../pages/admin/DestinationForm';
import Spinner from '../components/ui/Spinner';

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to={user.emailVerified === false ? '/verify-email' : homePathFor(user.role)} replace /> : children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnly><AuthLayout /></GuestOnly>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/verify-email" element={<VerifyEmail />} />
        </Route>
        <Route element={<RoleRoute roles={['traveller']} />}>
          <Route element={<CheckoutLayout />}>
            <Route path="/packages/:id/book" element={<Checkout />} />
            <Route path="/bookings/:id/pay" element={<Payment />} />
          </Route>
          <Route path="/bookings/:id/confirmed" element={<Confirmed />} />
        </Route>
        <Route element={<DashboardLayout />}>
          <Route element={<RoleRoute roles={['traveller']} />}>
            <Route path="/traveller" element={<TravellerDashboard />} />
            <Route path="/traveller/trips" element={<MyTrips />} />
            <Route path="/traveller/bookings" element={<MyBookings />} />
            <Route path="/traveller/bookings/:id" element={<BookingDetail />} />
            <Route path="/traveller/bookings/:id/review" element={<WriteReview />} />
            <Route path="/traveller/wishlist" element={<Wishlist />} />
            <Route path="/traveller/trips/new" element={<TripForm />} />
            <Route path="/traveller/trips/:id" element={<TripPlanner />} />
            <Route path="/traveller/trips/:id/edit" element={<TripForm />} />
          </Route>
          <Route element={<RoleRoute roles={['provider']} />}>
            <Route path="/partner" element={<PartnerDashboard />} />
            <Route path="/partner/packages" element={<MyPackages />} />
            <Route path="/partner/bookings" element={<BookingRequests />} />
            <Route path="/partner/packages/new" element={<PackageForm />} />
            <Route path="/partner/packages/:id/edit" element={<PackageForm />} />
          </Route>
          <Route element={<RoleRoute roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/packages" element={<AdminPackages />} />
            <Route path="/admin/bookings" element={<AdminBookings />} />
            <Route path="/admin/reviews" element={<AdminReviews />} />
            <Route path="/admin/destinations" element={<AdminDestinations />} />
            <Route path="/admin/destinations/new" element={<DestinationForm />} />
            <Route path="/admin/destinations/:slug/edit" element={<DestinationForm />} />
          </Route>
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:slug" element={<DestinationDetail />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/packages/:id" element={<PackageDetail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
