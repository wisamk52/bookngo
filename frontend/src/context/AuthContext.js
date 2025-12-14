import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI, businessOwnerAPI, customerAPI, handleAPIError } from '../services/api';

// Initial state
const initialState = {
  isInitializing: true,
  isLoading: false,
  isAuthenticated: false,
  user: null,
  profile: null,
  token: null,
  error: null,
};

// Action types
const AUTH_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_INITIALIZING: 'SET_INITIALIZING',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_PROFILE: 'UPDATE_PROFILE',
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case AUTH_ACTIONS.SET_INITIALIZING:
      return { ...state, isInitializing: action.payload };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        isLoading: false,
        isInitializing: false,
        isAuthenticated: true,
        user: action.payload.user,
        profile: action.payload.profile,
        token: action.payload.token,
        error: null,
      };
    
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...initialState,
        isInitializing: false,
      };
    
    case AUTH_ACTIONS.SET_ERROR:
      return {
        ...state,
        isLoading: false,
        error: action.payload,
      };
    
    case AUTH_ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };
    
    case AUTH_ACTIONS.UPDATE_PROFILE:
      return {
        ...state,
        profile: action.payload,
      };
    
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing auth token on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const userProfile = await AsyncStorage.getItem('userProfile');

      if (token && userProfile) {
        // Verify token is still valid by fetching current profile
        try {
          const response = await authAPI.getProfile();
          dispatch({
            type: AUTH_ACTIONS.LOGIN_SUCCESS,
            payload: {
              user: response.data.data.user,
              profile: response.data.data.profile,
              token,
            },
          });
        } catch (error) {
          // Token is invalid, clear storage
          await clearAuthData();
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      } else {
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
    }

    dispatch({ type: AUTH_ACTIONS.SET_INITIALIZING, payload: false });
  };

  const clearAuthData = async () => {
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('userProfile');
  };

  const login = async (email, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

      const response = await authAPI.login({ email, password });
      const { user, profile, token } = response.data.data;

      // Store auth data
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('userProfile', JSON.stringify({ user, profile }));

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, profile, token },
      });

      return { success: true };
    } catch (error) {
      const errorMessage = handleAPIError(error);
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

      const response = await authAPI.register(userData);
      const { user, profile, token } = response.data.data;

      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('userProfile', JSON.stringify({ user, profile }));

      dispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { user, profile, token },
      });

      return { success: true, message: response.data.message };
    } catch (error) {
      const errorMessage = handleAPIError(error);
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await clearAuthData();
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    } catch (error) {
      console.error('Error during logout:', error);
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  };

  const updateProfile = async (profileData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

      let response;
      if (state.user.role === 'business_owner') {
        response = await businessOwnerAPI.updateProfile(profileData);
      } else {
        response = await customerAPI.updateProfile(profileData);
      }

      const updatedProfile = response.data.data;
      
      // Update stored profile
      const storedData = await AsyncStorage.getItem('userProfile');
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        parsedData.profile = updatedProfile;
        await AsyncStorage.setItem('userProfile', JSON.stringify(parsedData));
      }

      dispatch({
        type: AUTH_ACTIONS.UPDATE_PROFILE,
        payload: updatedProfile,
      });

      return { success: true };
    } catch (error) {
      const errorMessage = handleAPIError(error);
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

      await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });

      return { success: true };
    } catch (error) {
      const errorMessage = handleAPIError(error);
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
