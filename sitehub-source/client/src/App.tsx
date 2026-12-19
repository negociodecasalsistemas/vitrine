import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, useEffect } from "react";
import { toast } from "sonner";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { loginErrorMessage } from "./const";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { trpc } from "./lib/trpc";
import { takeReturnTo } from "./lib/login";
import { FirebaseAuthProvider } from "./contexts/FirebaseAuthContext";

const Demo = lazy(() => import("./pages/Demo"));
const Pedido = lazy(() => import("./pages/Pedido"));
const Config = lazy(() => import("./pages/Config"));
const SitePage = lazy(() => import("./pages/SitePage"));
const Painel = lazy(() => import("./pages/Painel"));
const Editor = lazy(() => import("./pages/Editor"));
const MeuNegocio = lazy(() => import("./pages/MeuNegocio"));

function Router() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/modelo/:slug/produto/:productId"} component={Demo} />
        <Route path={"/modelo/:slug"} component={Demo} />
        <Route path={"/pedido/:id"} component={Pedido} />
        <Route path={"/s/:id"} component={SitePage} />
        <Route path={"/painel"} component={Painel} />
        <Route path={"/meu-negocio"} component={MeuNegocio} />
        <Route path={"/painel/:id"} component={Editor} />
        <Route path={"/config"} component={Config} />
        <Route path={"/:slug/produto/:productId"} component={Demo} />
        <Route path={"/:slug"} component={Demo} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

/** Depois de entrar, volta para onde o visitante estava (ex.: compra ou painel). */
function LoginReturner() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  useEffect(() => {
    if (!me.data) return;
    const to = takeReturnTo();
    if (to && to !== window.location.pathname + window.location.search) window.location.replace(to);
  }, [me.data]);
  return null;
}

function App() {
  useEffect(() => {
    const message = loginErrorMessage();
    if (message) toast.error(message);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <FirebaseAuthProvider>
            <Toaster />
            <LoginReturner />
            <Router />
          </FirebaseAuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
