import { createRouter, createWebHistory } from 'vue-router';
import EnterprisePage from '../views/EnterprisePage.vue';
import StartPage from '../views/StartPage.vue';
import EditorPage from '../views/EditorPage.vue';

const routes = [
    { path: '/', name: 'Start', component: StartPage },
    { path: '/enterprise', name: 'Enterprise', component: EnterprisePage },
    { path: '/editor', name: 'Editor', component: EditorPage },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

export default router;
