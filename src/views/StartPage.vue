<template>
    <div class="start-page">
        <div class="page-header">
            <h2>交易排量配置</h2>
            <button class="btn-link" @click="$router.push('/enterprise')">
                企业管理
            </button>
        </div>

        <div class="form-container">
            <div class="form-card">
                <div class="card-header input">
                    <span class="icon">⬇️</span>
                    <h3>入链信息</h3>
                </div>
                <div class="card-body">
                    <div class="form-group">
                        <label>企业选择 <span class="required">*</span></label>
                        <select v-model="formData.inputEnterpriseId" class="form-select">
                            <option value="">请选择入链企业</option>
                            <option
                                v-for="ent in enterprises"
                                :key="ent.id"
                                :value="ent.id"
                            >
                                {{ ent.name }} ({{ ent.code }})
                            </option>
                        </select>
                        <span v-if="errors.inputEnterprise" class="error-text">
                            {{ errors.inputEnterprise }}
                        </span>
                    </div>
                    <div class="form-group">
                        <label>入链订单金额 <span class="required">*</span></label>
                        <input
                            v-model.number="formData.inputAmount"
                            type="number"
                            placeholder="请输入金额"
                            class="form-input"
                            min="0"
                        />
                        <span v-if="errors.inputAmount" class="error-text">
                            {{ errors.inputAmount }}
                        </span>
                    </div>
                </div>
            </div>

            <div class="arrow">→</div>

            <div class="form-card">
                <div class="card-header output">
                    <span class="icon">⬆️</span>
                    <h3>出链信息</h3>
                </div>
                <div class="card-body">
                    <div class="form-group">
                        <label>企业选择 <span class="required">*</span></label>
                        <select v-model="formData.outputEnterpriseId" class="form-select">
                            <option value="">请选择出链企业</option>
                            <option
                                v-for="ent in enterprises"
                                :key="ent.id"
                                :value="ent.id"
                            >
                                {{ ent.name }} ({{ ent.code }})
                            </option>
                        </select>
                        <span v-if="errors.outputEnterprise" class="error-text">
                            {{ errors.outputEnterprise }}
                        </span>
                    </div>
                    <div class="form-group">
                        <label>出链订单金额 <span class="required">*</span></label>
                        <input
                            v-model.number="formData.outputAmount"
                            type="number"
                            placeholder="请输入金额"
                            class="form-input"
                            min="0"
                        />
                        <span v-if="errors.outputAmount" class="error-text">
                            {{ errors.outputAmount }}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        <div class="validation-rules">
            <h4>校验规则：</h4>
            <ul>
                <li :class="{ valid: !errors.sameEnterprise }">
                    入链企业和出链企业不能相同
                </li>
                <li :class="{ valid: formData.inputAmount > formData.outputAmount }">
                    入链金额要大于出链金额
                </li>
            </ul>
        </div>

        <div class="form-actions">
            <button class="btn-submit" @click="handleSubmit" :disabled="!isValid">
                提交并进入画布
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useEnterpriseStore, useTransactionStore } from '../stores';
import type { Enterprise } from '../types/node';

const router = useRouter();
const enterpriseStore = useEnterpriseStore();
const transactionStore = useTransactionStore();

const enterprises = ref<Enterprise[]>([]);

const formData = reactive({
    inputEnterpriseId: '',
    inputAmount: 0,
    outputEnterpriseId: '',
    outputAmount: 0,
});

const errors = reactive({
    inputEnterprise: '',
    inputAmount: '',
    outputEnterprise: '',
    outputAmount: '',
    sameEnterprise: '',
});

onMounted(async () => {
    await enterpriseStore.loadEnterprises();
    enterprises.value = enterpriseStore.activeEnterprises;
});

const isValid = computed(() => {
    return (
        formData.inputEnterpriseId &&
        formData.inputAmount > 0 &&
        formData.outputEnterpriseId &&
        formData.outputAmount > 0 &&
        formData.inputEnterpriseId !== formData.outputEnterpriseId &&
        formData.inputAmount > formData.outputAmount
    );
});

function validate() {
    // 重置错误
    errors.inputEnterprise = '';
    errors.inputAmount = '';
    errors.outputEnterprise = '';
    errors.outputAmount = '';
    errors.sameEnterprise = '';

    let valid = true;

    if (!formData.inputEnterpriseId) {
        errors.inputEnterprise = '请选择入链企业';
        valid = false;
    }

    if (!formData.inputAmount || formData.inputAmount <= 0) {
        errors.inputAmount = '请输入有效的入链金额';
        valid = false;
    }

    if (!formData.outputEnterpriseId) {
        errors.outputEnterprise = '请选择出链企业';
        valid = false;
    }

    if (!formData.outputAmount || formData.outputAmount <= 0) {
        errors.outputAmount = '请输入有效的出链金额';
        valid = false;
    }

    if (formData.inputEnterpriseId === formData.outputEnterpriseId) {
        errors.sameEnterprise = '入链企业和出链企业不能相同';
        valid = false;
    }

    if (formData.inputAmount <= formData.outputAmount) {
        errors.inputAmount = '入链金额必须大于出链金额';
        valid = false;
    }

    return valid;
}

function handleSubmit() {
    if (!validate()) return;

    const inputEnterprise = enterprises.value.find(e => e.id === formData.inputEnterpriseId)!;
    const outputEnterprise = enterprises.value.find(e => e.id === formData.outputEnterpriseId)!;

    // 保存交易记录
    transactionStore.createRecord({
        inputEnterprise,
        inputAmount: formData.inputAmount,
        outputEnterprise,
        outputAmount: formData.outputAmount,
    });

    // 跳转到画布页
    router.push('/editor');
}
</script>

<style scoped>
.start-page {
    max-width: 900px;
    margin: 0 auto;
    padding: 32px 24px;
}

.page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 32px;
}

.page-header h2 {
    margin: 0;
    color: #333;
}

.btn-link {
    background: none;
    border: none;
    color: #4caf50;
    cursor: pointer;
    font-size: 14px;
    text-decoration: underline;
}

.form-container {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-bottom: 32px;
}

.form-card {
    flex: 1;
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.1);
    overflow: hidden;
}

.card-header {
    padding: 16px 20px;
    display: flex;
    align-items: center;
    gap: 12px;
}

.card-header.input {
    background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
}

.card-header.output {
    background: linear-gradient(135deg, #ff9800 0%, #fb8c00 100%);
}

.card-header h3 {
    margin: 0;
    color: #fff;
    font-size: 16px;
}

.card-header .icon {
    font-size: 20px;
}

.card-body {
    padding: 24px;
}

.form-group {
    margin-bottom: 20px;
}

.form-group:last-child {
    margin-bottom: 0;
}

.form-group label {
    display: block;
    margin-bottom: 8px;
    color: #555;
    font-size: 14px;
    font-weight: 500;
}

.required {
    color: #f44336;
}

.form-select,
.form-input {
    width: 100%;
    padding: 12px 14px;
    border: 1px solid #ddd;
    border-radius: 8px;
    font-size: 15px;
    box-sizing: border-box;
    transition: border-color 0.2s;
}

.form-select:focus,
.form-input:focus {
    outline: none;
    border-color: #4caf50;
    box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.1);
}

.error-text {
    display: block;
    margin-top: 6px;
    color: #f44336;
    font-size: 12px;
}

.arrow {
    font-size: 32px;
    color: #999;
}

.validation-rules {
    background: #f9f9f9;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 32px;
}

.validation-rules h4 {
    margin: 0 0 12px 0;
    color: #666;
    font-size: 14px;
}

.validation-rules ul {
    margin: 0;
    padding-left: 20px;
}

.validation-rules li {
    color: #999;
    font-size: 13px;
    margin-bottom: 6px;
}

.validation-rules li.valid {
    color: #4caf50;
}

.form-actions {
    text-align: center;
}

.btn-submit {
    padding: 14px 48px;
    background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
}

.btn-submit:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(76, 175, 80, 0.4);
}

.btn-submit:disabled {
    background: #ccc;
    cursor: not-allowed;
}
</style>
