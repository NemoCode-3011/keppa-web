import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "sonner";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/home" element={<Dashboard />} />
      </Routes>
      <Toaster position="top-center" />
    </BrowserRouter>
  );
}