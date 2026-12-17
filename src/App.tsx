import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "sonner";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import NewJob from "./pages/NewJob";
import JobLink from "./pages/JobLink";
import Job from "./pages/Job";
import MyPassport from "./pages/MyPassport";
import Passport from "./pages/Passport";
import { RequireAuth } from "./components/layout/RequireAuth";
import { SessionGate } from "./components/layout/SessionGate";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <SessionGate>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/home" element={<Dashboard />} />
          <Route
            path="/jobs/new"
            element={
              <RequireAuth>
                <NewJob />
              </RequireAuth>
            }
          />
          <Route
            path="/jobs/:id"
            element={
              <RequireAuth>
                <Job />
              </RequireAuth>
            }
          />
          <Route
            path="/me"
            element={
              <RequireAuth>
                <MyPassport />
              </RequireAuth>
            }
          />
          {/* Public pages: anyone with the link can open these */}
          <Route path="/p/:username" element={<Passport />} />
          {/* The link clients open. Anyone can view it; signing in happens right on the page. */}
          <Route path="/j/:slug" element={<JobLink />} />
          {/* Anything else */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SessionGate>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}