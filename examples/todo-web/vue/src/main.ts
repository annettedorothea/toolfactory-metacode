import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import { startDevExecuteClient } from './adapters/devExecuteClient';
import './styles.css';

createApp(App).use(createPinia()).mount('#app');
startDevExecuteClient();
