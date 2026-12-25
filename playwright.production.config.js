import {defineConfig} from '@playwright/test';
// La candidate est testée sous le chemin de production, sur une origine locale jetable.
export default defineConfig({testDir:'./tests/browser',testMatch:['production-candidate.spec.js','production-transition.spec.js','production-rollback.spec.js'],timeout:120000,workers:1,reporter:'list',use:{serverMode:'production',trace:'retain-on-failure'},projects:['chromium','firefox','webkit'].map(browserName=>({name:browserName,use:{browserName}}))});
