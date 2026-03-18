<template>
    <div class="enterprise-page">
        <div class="page-header">
            <h2>企业管理</h2>
            <button class="btn-primary" @click="showAddModal = true">新增企业</button>
        </div>

        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>企业ID</th>
                        <th>企业名称</th>
                        <th>企业代码</th>
                        <th>状态</th>
                        <th>创建时间</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="ent in enterprises" :key="ent.id">
                        <td>{{ ent.id }}</td>
                        <td>{{ ent.name }}</td>
                        <td>{{ ent.code }}</td>
                        <td>
                            <span :class="['status-badge', ent.status]">
                                {{ ent.status === 'active' ? '启用' : '禁用' }}
                            </span>
                        </td>
                        <td>{{ formatDate(ent.createdAt) }}</td>
                        <td>
                            <button class="btn-text" @click="editEnterprise(ent)">编辑</button>
                            <button class="btn-text danger" @click="handleDelete(ent.id)">删除</button>
                        </td>
                    </tr>
                    <tr v-if="enterprises.length === 0">
                        <td colspan="6" class="empty-row">暂无数据</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- 新增/编辑弹窗 -->
        <div v-if="showAddModal" class="modal-overlay" @click.self="closeModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>{{ editingEnterprise ? '编辑企业' : '新增企业' }}</h3>
                    <button class="btn-close" @click="closeModal">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>企业名称</label>
                        <input
                            v-model="formData.name"
                            type="text"
                            placeholder="请输入企业名称"
                            class="form-input"
                        />
                    </div>
                    <div class="form-group">
                        <label>企业代码</label>
                        <input
                            v-model="formData.code"
                            type="text"
                            placeholder="请输入企业代码"
                            class="form-input"
                        />
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" @click="closeModal">取消</button>
                    <button class="btn-primary" @click="handleSubmit">确定</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useEnterpriseStore } from '../stores';
import type { Enterprise } from '../types/node';

const store = useEnterpriseStore();

const enterprises = ref<Enterprise[]>([]);
const showAddModal = ref(false);
const editingEnterprise = ref<Enterprise | null>(null);

const formData = reactive({
    name: '',
    code: '',
});

onMounted(async () => {
    await store.loadEnterprises();
    enterprises.value = store.activeEnterprises;
});

function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleString('zh-CN');
}

function editEnterprise(ent: Enterprise) {
    editingEnterprise.value = ent;
    formData.name = ent.name;
    formData.code = ent.code;
    showAddModal.value = true;
}

function closeModal() {
    showAddModal.value = false;
    editingEnterprise.value = null;
    formData.name = '';
    formData.code = '';
}

function handleSubmit() {
    if (!formData.name || !formData.code) {
        alert('请填写完整信息');
        return;
    }

    if (editingEnterprise.value) {
        store.updateEnterprise(editingEnterprise.value.id, {
            name: formData.name,
            code: formData.code,
        });
    } else {
        store.addEnterprise({
            name: formData.name,
            code: formData.code,
        });
    }

    // 重新从 store 获取数据，确保响应式更新
    enterprises.value = store.enterprises.filter(e => e.status === 'active');
    closeModal();
}

function handleDelete(id: string) {
    if (confirm('确定要删除该企业吗？')) {
        store.removeEnterprise(id);
        // 重新从 store 获取数据，确保响应式更新
        enterprises.value = store.enterprises.filter(e => e.status === 'active');
    }
}
</script>

<style scoped>
.enterprise-page {
    padding: 24px;
}

.page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
}

.page-header h2 {
    margin: 0;
    color: #333;
}

.btn-primary {
    padding: 10px 20px;
    background: #4caf50;
    color: #fff;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    transition: background 0.2s;
}

.btn-primary:hover {
    background: #43a047;
}

.btn-secondary {
    padding: 10px 20px;
    background: #f5f5f5;
    color: #333;
    border: 1px solid #ddd;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
}

.btn-text {
    padding: 4px 8px;
    background: none;
    border: none;
    color: #4caf50;
    cursor: pointer;
    font-size: 13px;
}

.btn-text.danger {
    color: #f44336;
}

.btn-text:hover {
    text-decoration: underline;
}

.table-container {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    overflow: hidden;
}

.data-table {
    width: 100%;
    border-collapse: collapse;
}

.data-table th,
.data-table td {
    padding: 14px 16px;
    text-align: left;
    border-bottom: 1px solid #eee;
}

.data-table th {
    background: #f9f9f9;
    font-weight: 600;
    color: #666;
    font-size: 13px;
}

.data-table td {
    color: #333;
    font-size: 14px;
}

.status-badge {
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 12px;
}

.status-badge.active {
    background: #e8f5e9;
    color: #4caf50;
}

.status-badge.inactive {
    background: #ffebee;
    color: #f44336;
}

.empty-row {
    text-align: center;
    color: #999;
    padding: 40px !important;
}

/* Modal */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal {
    background: #fff;
    border-radius: 12px;
    width: 400px;
    max-width: 90%;
    box-shadow: 0 4px 20px rgba(0,0,0,0.2);
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid #eee;
}

.modal-header h3 {
    margin: 0;
    color: #333;
}

.btn-close {
    background: none;
    border: none;
    font-size: 24px;
    color: #999;
    cursor: pointer;
}

.modal-body {
    padding: 20px;
}

.form-group {
    margin-bottom: 16px;
}

.form-group label {
    display: block;
    margin-bottom: 6px;
    color: #666;
    font-size: 14px;
}

.form-input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    font-size: 14px;
    box-sizing: border-box;
}

.form-input:focus {
    outline: none;
    border-color: #4caf50;
}

.modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid #eee;
}
</style>
