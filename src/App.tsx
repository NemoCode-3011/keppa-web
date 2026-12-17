import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "sonner";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import NewJob from "./pages/NewJob";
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
      </Routes>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}