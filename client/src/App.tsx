import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { LicenseProvider, useLicense } from "./contexts/LicenseContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import ClientPanel from "./pages/ClientPanel";
import ActivationPage from "./pages/ActivationPage";
import { isDesktopApp } from "./lib/desktopExecutor";

function InitialRoute() {
  const { status } = useLicense();
  if (!isDesktopApp()) return <ClientPanel />;
  if (status === "loading") return null;
  return status === "valid" ? <Redirect to="/panel" /> : <ActivationPage />;
}

function PanelRoute() {
  const { status } = useLicense();
  if (!isDesktopApp()) return <ClientPanel />;
  if (status === "loading") return null;
  return status === "valid" ? <ClientPanel /> : <Redirect to="/" />;
}

// O gerenciamento de keys fica no app separado (/admin), fora deste bundle.
function Router() {
  return (
    <Switch>
      <Route path="/" component={InitialRoute} />
      <Route path="/panel" component={PanelRoute} />
      <Route path="/optimization" component={PanelRoute} />
      <Route path="/activate" component={ActivationPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster theme="dark" position="bottom-right" />
          <LicenseProvider>
            <Router />
          </LicenseProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
