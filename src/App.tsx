import { BrowserRouter, Routes, Route } from "react-router";
import { Toaster } from "sonner";
import { DemoTag } from "./components/demo/DemoTag";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import PostJob from "./pages/PostJob";
import FindFreelancers from "./pages/FindFreelancers";
import Notifications from "./pages/Notifications";
import Job from "./pages/Job";
import MyPassport from "./pages/MyPassport";
import Passport from "./pages/Passport";
import { RequireAuth } from "./components/layout/RequireAuth";
import { SessionGate } from "./components/layout/SessionGate";
import NotFound from "./pages/NotFound";
import FindWork from "./pages/FindWork";
import JobPost from "./pages/JobPost";
import Proposals from "./pages/Proposals";
import ProposalView from "./pages/ProposalView";
import Offer from "./pages/Offer";
import Messages from "./pages/Messages";
import Conversation from "./pages/Conversation";
import Start from "./pages/Start";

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
              <RequireAuth only="client">
                <PostJob />
              </RequireAuth>
            }
          />
          <Route
            path="/jobs/:id/edit"
            element={
              <RequireAuth only="client">
                <PostJob key="edit" />
              </RequireAuth>
            }
          />
          {/* Shown once after the very first sign-in: find work or hire */}
          <Route
            path="/start"
            element={
              <RequireAuth>
                <Start />
              </RequireAuth>
            }
          />
          {/* The job board. Public, so people can look before signing in */}
          <Route path="/jobs" element={<FindWork />} />
          <Route
            path="/freelancers"
            element={
              <RequireAuth only="client">
                <FindFreelancers />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <Notifications />
              </RequireAuth>
            }
          />
          {/* One job on the board, also public so shared links work */}
          <Route path="/jobs/:id" element={<JobPost />} />
          {/* Hiring: the client picks a proposal and sends an offer; the freelancer answers it */}
          <Route
            path="/jobs/:id/proposals"
            element={
              <RequireAuth only="client">
                <Proposals />
              </RequireAuth>
            }
          />
          <Route
            path="/proposals/:id"
            element={
              <RequireAuth only="client">
                <ProposalView />
              </RequireAuth>
            }
          />
          <Route
            path="/offers/:id"
            element={
              <RequireAuth>
                <Offer />
              </RequireAuth>
            }
          />
          {/* A job that's been agreed and is under way (moved from /jobs/:id) */}
          <Route
            path="/contracts/:id"
            element={
              <RequireAuth>
                <Job />
              </RequireAuth>
            }
          />
          {/* Messages: only ever about a job */}
          <Route
            path="/messages"
            element={
              <RequireAuth>
                <Messages />
              </RequireAuth>
            }
          />
          <Route
            path="/messages/:id"
            element={
              <RequireAuth>
                <Conversation />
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
          {/* Anything else */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </SessionGate>
      <Toaster position="top-center" />
      <DemoTag />
    </BrowserRouter>
  );
}