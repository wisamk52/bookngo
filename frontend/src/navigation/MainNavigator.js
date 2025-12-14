import React from 'react';
import { useAuth } from '../context/AuthContext';

// Import navigators
import BusinessOwnerNavigator from './BusinessOwnerNavigator';
import CustomerNavigator from './CustomerNavigator';
import AdminNavigator from './AdminNavigator';

const MainNavigator = () => {
  const { user } = useAuth();

  if (user?.role === 'admin') {
    return <AdminNavigator />;
  }

  if (user?.role === 'business_owner') {
    return <BusinessOwnerNavigator />;
  } else if (user?.role === 'customer') {
    return <CustomerNavigator />;
  }

  // Fallback - should not happen if auth is working correctly
  return <CustomerNavigator />;
};

export default MainNavigator;
