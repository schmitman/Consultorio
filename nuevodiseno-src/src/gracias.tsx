import {createRoot} from 'react-dom/client';
import { Gracias } from './components/Gracias';
import './index.css';
import { initAnalytics, track } from './analytics';

initAnalytics();
track('page_view', { page_title: 'Mara Schmitman | gracias', page_location: location.href });

createRoot(document.getElementById('root')!).render(<Gracias />);
