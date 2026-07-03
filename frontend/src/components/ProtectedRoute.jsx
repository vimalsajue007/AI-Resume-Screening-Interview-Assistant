import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children, hrOnly = false }) {
  const { user, isHR } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (hrOnly && !isHR) return <Navigate to="/dashboard" replace />;

  return children;
}
