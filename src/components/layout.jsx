import { getSystemInfo } from "zmp-sdk";
import { AnimationRoutes, App, Route, SnackbarProvider, ZMPRouter } from "zmp-ui";

// Pages - Home
import HomePage from "../pages/index";

// Requester pages
import RequesterDashboard from "../pages/requester/Dashboard";
import RequestForm from "../pages/requester/RequestForm";
import MyRequests from "../pages/requester/MyRequests";
import RequesterRequestDetail from "../pages/requester/RequestDetail";

// Dispatcher pages
import DispatcherDashboard from "../pages/dispatcher/Dashboard";
import PendingRequests from "../pages/dispatcher/PendingRequests";
import DispatcherRequestDetail from "../pages/dispatcher/RequestDetail";
import TripList from "../pages/dispatcher/TripList";
import TripForm from "../pages/dispatcher/TripForm";
import DispatcherTripDetail from "../pages/dispatcher/TripDetail";
import VehicleStatus from "../pages/dispatcher/VehicleStatus";
import Reports from "../pages/dispatcher/Reports";

// Driver pages
import DriverDashboard from "../pages/driver/DriverDashboard";
import DriverHistory from "../pages/driver/DriverHistory";
import DriverTripDetail from "../pages/driver/TripDetail";
import Checkin from "../pages/driver/Checkin";
import Checkout from "../pages/driver/Checkout";

// Notifications
import NotificationList from "../pages/notifications/NotificationList";

const Layout = () => {
  return (
    // <App theme={getSystemInfo().zaloTheme}>
    <App theme="light">
      <SnackbarProvider>
        <ZMPRouter>
          <AnimationRoutes>
            {/* Home / Role Selection */}
            <Route path="/" element={<HomePage />} />

            {/* Requester Routes */}
            <Route path="/requester" element={<RequesterDashboard />} />
            <Route path="/requester/request" element={<RequestForm />} />
            <Route path="/requester/history" element={<MyRequests />} />
            <Route path="/requester/request/:id" element={<RequesterRequestDetail />} />
            <Route path="/requester/request/:id/edit" element={<RequestForm />} />

            {/* Dispatcher Routes */}
            <Route path="/dispatcher" element={<DispatcherDashboard />} />
            <Route path="/dispatcher/requests" element={<PendingRequests />} />
            <Route path="/dispatcher/request/:id" element={<DispatcherRequestDetail />} />
            <Route path="/dispatcher/trips" element={<TripList />} />
            <Route path="/dispatcher/trip/create" element={<TripForm />} />
            <Route path="/dispatcher/trip/:id" element={<DispatcherTripDetail />} />
            <Route path="/dispatcher/trip/:id/edit" element={<TripForm />} />
            <Route path="/dispatcher/vehicles" element={<VehicleStatus />} />
            <Route path="/dispatcher/reports" element={<Reports />} />

            {/* Driver Routes */}
            <Route path="/driver" element={<DriverDashboard />} />
            <Route path="/driver/history" element={<DriverHistory />} />
            <Route path="/driver/trip/:id" element={<DriverTripDetail />} />
            <Route path="/driver/checkin/:id" element={<Checkin />} />
            <Route path="/driver/checkout/:id" element={<Checkout />} />

            {/* Shared */}
            <Route path="/notifications" element={<NotificationList />} />
          </AnimationRoutes>
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
};

export default Layout;
