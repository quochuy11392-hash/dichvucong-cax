import React from 'react';
import { createRoot } from 'react-dom/client';
import 'zmp-ui/zaui.css';
import App from './pages/index';

const root = createRoot(document.getElementById('app'));
root.render(<App />);
