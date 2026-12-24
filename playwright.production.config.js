import {defineConfig} from '@playwright/test';
// La candidate est testée sous le chemin de production, sur une origine locale jetable.
export default defineConfig({testDir:'./tests/browser',testMatch:['production-candidate.spec.js','production-transition.spec.js'],timeout:120000,workers:1,reporter:'list',use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure'},projects:['chromium','firefox','webkit'].map(browserName=>({name:browserName,use:{browserName}})),webServer:{command:'node tests/production-candidate-server.mjs',url:'http://127.0.0.1:4173/Lingua/',reuseExistingServer:false}});
