import { Route, Switch, Redirect } from "wouter";
import { ProtectedRoute } from "./components/protected-route";
import { AdminLayout } from "./components/layout";
import SignInPage from "./pages/sign-in";
import DashboardPage from "./pages/dashboard";
import AdminServersPage from "./pages/admin-servers";
import AdminUsersPage from "./pages/admin-users";
import AnalyticsPage from "./pages/analytics";

function AdminApp() {
  return (
    <AdminLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/servers" component={AdminServersPage} />
        <Route path="/users" component={AdminUsersPage} />
        <Route path="/analytics" component={AnalyticsPage} />
        <Route>
          <Redirect to="/" />
        </Route>
      </Switch>
    </AdminLayout>
  );
}

export default function App() {
  return (
    <Switch>
      <Route path="/sign-in" component={SignInPage} />
      <Route>
        <ProtectedRoute>
          <AdminApp />
        </ProtectedRoute>
      </Route>
    </Switch>
  );
}
