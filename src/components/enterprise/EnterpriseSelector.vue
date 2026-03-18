<template>
    <div class="enterprise-selector">
        <select
            :value="modelValue?.id || ''"
            @change="handleChange"
            class="select-input"
        >
            <option value="">请选择企业</option>
            <option
                v-for="ent in enterprises"
                :key="ent.id"
                :value="ent.id"
                :disabled="ent.id === excludeId"
            >
                {{ ent.name }} ({{ ent.code }})
            </option>
        </select>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Enterprise } from '../../types/node';

const props = defineProps<{
    modelValue: Enterprise | null;
    excludeId?: string;
}>();

const emit = defineEmits<{
    (e: 'update:modelValue', value: Enterprise | null): void;
}>();

const enterprises = computed<Enterprise[]>(() => {
    // 从 store 获取，这里用 prop 传入
    return [];
});

function handleChange(e: Event) {
    const id = (e.target as HTMLSelectElement).value;
    emit('update:modelValue', id ? { id, name: '', code: '', status: 'active', createdAt: '', updatedAt: '' } : null);
}
</script>

<style scoped>
.enterprise-selector {
    width: 100%;
}

.select-input {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    background: #fff;
    font-size: 14px;
    cursor: pointer;
    transition: border-color 0.2s;
}

.select-input:hover {
    border-color: #4caf50;
}

.select-input:focus {
    outline: none;
    border-color: #4caf50;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.select-input option:disabled {
    color: #999;
}
</style>
