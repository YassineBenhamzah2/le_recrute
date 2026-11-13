import React from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import './App.css';
import './index.css';
import './tailwind.css';
import App from './App';
import './bootstrap.min.css';
import 'css-pro-layout/dist/css/css-pro-layout.min.css';
import 'react-pro-sidebar/dist/css/styles.css';
import { Provider } from 'react-redux';
import store from './store';

if (import.meta.env.REACT_APP_API_URL) {
  axios.defaults.baseURL = import.meta.env.REACT_APP_API_URL;
}

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <App />
  </Provider>
);
