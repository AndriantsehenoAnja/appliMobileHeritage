import { createApp } from 'vue';
import { IonicVue } from '@ionic/vue';
import App from './App.vue';
import router from './router';
import { defineCustomElements } from '@ionic/pwa-elements/loader';

import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';
// Thème clair uniquement (base blanche) : la palette sombre automatique n'est plus importée

import './theme/variables.css';
import './theme/global.css';

// Fournit l'interface caméra dans le navigateur (sur Android/iOS, la caméra native est utilisée)
defineCustomElements(window);

const app = createApp(App).use(IonicVue).use(router);

router.isReady().then(() => app.mount('#app'));
