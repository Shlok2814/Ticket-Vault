import React from 'react';
import { UserRole } from '@ticket-booking/shared';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  fallback?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  fallback
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading-spinner">Loading authentication...</div>;
  }

  if (!user) {
    return fallback ? <>{fallback}</> : <div className="card">Please log in to view this content.</div>;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="card">
        <h3>Access Restricted</h3>
        <p>Your current account role ({user.role}) does not have permission to view this section.</p>
      </div>
    );
  }

  return <>{children}</>;
};
