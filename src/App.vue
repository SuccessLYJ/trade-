<script setup lang="ts">
import { onMounted } from 'vue';
import { initDatabase } from './db/database';

onMounted(async () => {
    await initDatabase();
});
</script>

<template>
    <router-view />
</template>

<style>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    background: #f5f5f5;
    color: #333;
}
</style>
