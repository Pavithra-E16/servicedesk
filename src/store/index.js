import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { setSessionExpiredHandler } from '../services/apiClient';
import auth, { sessionExpired } from './slices/authSlice';
import notification from './slices/notificationSlice';
import project from './slices/projectSlice';
import ticket from './slices/ticketSlice';

const reducer = combineReducers({ auth, project, ticket, notification });

export const createStore = (preloadedState) => configureStore({ reducer, preloadedState });
export const store = createStore();
setSessionExpiredHandler(() => store.dispatch(sessionExpired()));

export const useAppDispatch = useDispatch.withTypes();
export const useAppSelector = useSelector.withTypes();
