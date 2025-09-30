import './App.css';
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import React, { useEffect } from 'react';
import Dashboard from './dashboard/Dashboard';
import LoginForm from './login/login';
import ProtectedRoute from "./component/ProtectedRoute";
import Test from './demo/columnMapper';
import UploadSection from './upload/uploadSection';
import ScreenMapping from './screenMapping/screenMapping';
import { } from '@fortawesome/free-solid-svg-icons' //https://fontawesome.com/search
import ColumnMapper from './demo/columnMapper';
import MappingdAdmin from './admin/admin';

import { Helmet } from 'react-helmet';



const App = () => {
  return (
    <Router>
      <Helmet>
        <title>BMEFLEX</title>
        <meta name="description" content="A modern React application with dynamic routing and SEO features." />
      </Helmet>
      <Routes>
        {/* Login Page */}
        <Route
          path="/"
          element={
            <>
              <Helmet>
                <title>Login - BMEFLEX</title>
                <meta name="description" content="Login to access your account and manage your dashboard." />
              </Helmet>
              <LoginForm />
            </>
          }
        />
        {/* Dashboard Page */}
        <Route
          path="/dashboard"
          element={
            <>
              <Helmet>
                <title>Dashboard - BMEFLEX</title>
                <meta name="description" content="Welcome to your dashboard. Manage your data and settings here." />
              </Helmet>
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            </>
          }
        />
        <Route
          path="/mapping"
          element={
            <>
              <Helmet>
                <title>Mapping - BMEFLEX</title>
                <meta name="description" content="Welcome to your dashboard. Manage your data and settings here." />
              </Helmet>
              <ProtectedRoute>
                <ScreenMapping />
              </ProtectedRoute>
            </>
          }
        />
        <Route
          path="/upload"
          element={
            <>
              <Helmet>
                <title>Upload - BMEFLEX</title>
                <meta name="description" content="Welcome to your dashboard. Manage your data and settings here." />
              </Helmet>
              <ProtectedRoute>
                <UploadSection />
              </ProtectedRoute>
            </>
          }
        />
        <Route
          path="/managemapping"
          element={
            <>
              <Helmet>
                <title>Manage Mapping - BMEFLEX</title>
                <meta name="description" content="Welcome to your dashboard. Manage your data and settings here." />
              </Helmet>
              <ProtectedRoute>
                <MappingdAdmin />
              </ProtectedRoute>
            </>
          }
        />
        <Route
          path="/test"
          element={
            <>
              <Helmet>
                <title>test - BMEFLEX</title>
                <meta name="description" content="Welcome to your dashboard. Manage your data and settings here." />
              </Helmet>
              <ProtectedRoute>
                <ColumnMapper />
              </ProtectedRoute>
            </>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;