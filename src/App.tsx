import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "sonner";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import NewJob from "./pages/NewJob";
import JobLink from "./pages/JobLink";
import { RequireAuth } from "./components/layout/RequireAuth";

export default function App() {
  return (
    <BrowserRouter>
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
        {/* The link clients open. Anyone can view it; signing in happens right on the page. */}
        <Route path="/j/:slug" element={<JobLink />} />
      </Routes>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}