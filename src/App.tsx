import { lazy, Suspense, useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import { AskCursor } from "@/components/rd/AskCursor";
import { useAutoInstallPrompt } from "./hooks/useAutoInstallPrompt";

// Secondary routes are code-split; the workspace (/app) stays in the main bundle.
const Landing = lazy(() => import("./pages/Landing"));
const Home = lazy(() => import("./pages/Home"));

/** "/" is the front door. Old deep links like /?tab=3 still open the workspace directly. */
const HomeOrApp = () => (useLocation().search ? <Index /> : <Home />);
const Install = lazy(() => import("./pages/Install"));
const Methods = lazy(() => import("./pages/Methods"));
const ProductionAccess = lazy(() => import("./pages/ProductionAccess"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const AppInner = () => {
  useAutoInstallPrompt();
  return null;
};

/** Sits inside Suspense, so its effect only runs once the first page has loaded. Tells the loading screen (public/boot.js) to leave. */
const BootReady = () => {
  useEffect(() => { window.dispatchEvent(new Event("oncosync:ready")); }, []);
  return null;
};

const RouteFallback = () => (
  <div className="min-h-screen bg-background" role="status" aria-live="polite">
    <span className="sr-only">Loading…</span>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    {/* reducedMotion="user" makes every framer-motion animation honour prefers-reduced-motion */}
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AppInner />
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <BootReady />
            <AskCursor />
            <Routes>
              <Route path="/" element={<HomeOrApp />} />
              <Route path="/about" element={<Landing />} />
              <Route path="/app" element={<Index />} />
              <Route path="/methods" element={<Methods />} />
              <Route path="/install" element={<Install />} />
              <Route path="/access" element={<ProductionAccess />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </MotionConfig>
  </QueryClientProvider>
);

export default App;
