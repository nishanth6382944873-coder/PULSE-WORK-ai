import "./App.css";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import ProtectedRoute from "./component/ProtectedRoute";
import Navbar from "./component/Navbar";
import Home from "./component/Home";
import Projects from "./component/Project";
import Employees from "./pages/employees";
import EmployeeDetail from "./pages/EmployeeDetail";
import Users from "./pages/Users";
import Upload from "./pages/Upload";
import AiAssistant from "./pages/AiAssistant";
import LiveFeed from "./pages/LiveFeed";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-indigo-50/40 to-sky-50/40">
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route path="/home" element={<Home />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/employees/:id" element={<EmployeeDetail />} />
                <Route path="/users" element={<Users />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/ai" element={<AiAssistant />} />
                <Route path="/live" element={<LiveFeed />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <footer className="border-t border-slate-200/70 bg-white/70 py-4 text-center text-xs text-slate-500">
            Pulse Work · React, Express, MongoDB &amp; Cloudinary
          </footer>
        </div>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
