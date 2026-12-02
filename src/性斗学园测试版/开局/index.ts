// @no-ci
import { createApp } from 'vue';
import app from './app.vue';
import './tailwind.css';
import './index.scss';
import '../shared/skylink.scss';
import '../shared/skylink-opening.scss';
import '../shared/skylink-admission.scss';
import '../shared/skylink-dossier.scss';

const application = createApp(app);
$(() => application.mount('#app'));
$(window).one('pagehide', () => application.unmount());
