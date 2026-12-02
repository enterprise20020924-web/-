import { createApp } from 'vue';
import App from './App.vue';
import './preview.css';
import './reference.css';
if (new URLSearchParams(location.search).get('layout') === 'phone') document.body.dataset.phone = 'true';
createApp(App).mount('#app');
