import { Navigate, Route, Routes } from 'react-router-dom';
import { HomeRedirect } from './components/HomeRedirect.jsx';
import { Layout } from './components/Layout.jsx';
import { PrivateRoute } from './components/PrivateRoute.jsx';
import { Calls } from './pages/Calls.jsx';
import { CallDetail } from './pages/CallDetail.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Login } from './pages/Login.jsx';
import { Signup } from './pages/Signup.jsx';
import { Upload } from './pages/Upload.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/calls" element={<Calls />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/calls/:id" element={<CallDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
