import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "./components/layout";
import Dashboard from "./pages/dashboard";
import POS from "./pages/pos";
import Inventory from "./pages/inventory";
import Categories from "./pages/categories";
import Customers from "./pages/customers";
import Suppliers from "./pages/suppliers";
import Purchases from "./pages/purchases";
import Expenses from "./pages/expenses";
import Ledger from "./pages/ledger";
import AiAssistant from "./pages/ai-assistant";
import SettingsPage from "./pages/settings";
import LowStock from "./pages/low-stock";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    }
  }
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/pos" component={POS} />
        <Route path="/inventory" component={Inventory} />
        <Route path="/low-stock" component={LowStock} />
        <Route path="/categories" component={Categories} />
        <Route path="/customers" component={Customers} />
        <Route path="/suppliers" component={Suppliers} />
        <Route path="/purchases" component={Purchases} />
        <Route path="/expenses" component={Expenses} />
        <Route path="/ledger" component={Ledger} />
        <Route path="/ai" component={AiAssistant} />
        <Route path="/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
