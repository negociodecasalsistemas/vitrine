import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { FirebaseAuthProvider } from "./contexts/FirebaseAuthContext";
import { PublicConfigProvider } from "./contexts/PublicConfigContext";

const Demo = lazy(() => import("./pages/Demo"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Pedido = lazy(() => import("./pages/Pedido"));
const SitePage = lazy(() => import("./pages/SitePage"));
const MeuNegocio = lazy(() => import("./pages/MeuNegocio"));
const Editor = lazy(() => import("./pages/Editor"));
const Admin = lazy(() => import("./pages/Admin"));

function Loading() {
  return <div className="min-h-screen bg-paper" />;
}

function Router() {
  return (
    <Suspense fallback={<Loading />}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/modelo/:slug/produto/:productId"} component={Demo} />
        <Route path={"/modelo/:slug"} component={Demo} />
        <Route path={"/pagamento/:id"} component={Checkout} />
        <Route path={"/pedido/:id"} component={Pedido} />
        <Route path={"/s/:id"} component={SitePage} />
        <Route path={"/admin"} component={Admin} />
        <Route path={"/meu-negocio"} component={MeuNegocio} />
        <Route path={"/painel"} component={MeuNegocio} />
        <Route path={"/painel/:id"} component={Editor} />
        <Route path={"/config"}>{() => <Redirect to="/admin" />}</Route>
        <Route path={"/:slug/produto/:productId"} component={Demo} />
        <Route path={"/:slug"} component={Demo} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <PublicConfigProvider>
            <FirebaseAuthProvider>
              <Toaster position="top-center" richColors />
              <Router />
            </FirebaseAuthProvider>
          </PublicConfigProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
