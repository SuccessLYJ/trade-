<template>
    <div class="node-panel" :class="nodeTypeClass">
        <div class="node-header">
            <span class="node-type-badge">{{ nodeTypeLabel }}</span>
            <span class="node-title">{{ title }}</span>
        </div>

        <div class="node-content">
            <!-- 企业信息 -->
            <div class="info-row">
                <span class="label">企业:</span>
                <span class="value">{{ enterpriseName || '未选择' }}</span>
            </div>

            <!-- 金额信息 -->
            <div class="info-row">
                <span class="label">金额:</span>
                <span class="value amount">{{ formatAmount(amount) }}</span>
            </div>

            <!-- 保留金额（入链节点和普通节点） -->
            <div v-if="showRetained" class="info-row">
                <span class="label">保留金额:</span>
                <input
                    type="number"
                    :value="retainedAmount"
                    @input="updateRetained"
                    class="retained-input"
                    min="0"
                />
            </div>

            <!-- 输出分配（入链节点） -->
            <div v-if="nodeType === 'input'" class="port-section">
                <div class="section-title">输出分配</div>
                <div v-for="(port, idx) in outputPorts" :key="idx" class="port-item">
                    <span class="port-name">{{ port.nodeName }}</span>
                    <input
                        type="number"
                        :value="port.amount"
                        @input="updatePortAmount(idx, $event)"
                        class="port-amount"
                        min="0"
                    />
                </div>
                <div class="port-summary">
                    已分配: {{ totalOutput }}/{{ amount }}
                    <span v-if="outputRemaining !== 0" class="error">
                        (剩余: {{ outputRemaining }})
                    </span>
                </div>
            </div>

            <!-- 输入接收（出链节点） -->
            <div v-if="nodeType === 'output'" class="port-section">
                <div class="section-title">输入接收</div>
                <div v-for="(port, idx) in inputPorts" :key="idx" class="port-item">
                    <span class="port-name">{{ port.nodeName }}</span>
                    <span class="port-amount">{{ formatAmount(port.amount) }}</span>
                </div>
                <div class="port-summary">
                    接收总计: {{ totalInput }}
                </div>
            </div>

            <!-- 输入输出（普通节点） -->
            <div v-if="nodeType === 'normal'" class="port-section">
                <div class="section-title">输入接收</div>
                <div v-for="(port, idx) in inputPorts" :key="'in-' + idx" class="port-item">
                    <span class="port-name">{{ port.nodeName }}</span>
                    <span class="port-amount">{{ formatAmount(port.amount) }}</span>
                </div>

                <div class="section-title" style="margin-top: 12px;">输出分配</div>
                <div v-for="(port, idx) in outputPorts" :key="'out-' + idx" class="port-item">
                    <span class="port-name">{{ port.nodeName }}</span>
                    <input
                        type="number"
                        :value="port.amount"
                        @input="updateNormalPortAmount(idx, $event)"
                        class="port-amount"
                        min="0"
                    />
                </div>
            </div>

            <!-- 连接按钮已移除，连接通过画布上的拖拽端口完成 -->
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AnyNodeData, PortConnection } from '../../../types/node';

const props = defineProps<{
    nodeData: AnyNodeData;
}>();

const title = computed(() => props.nodeData.enterpriseName || '未命名');

const emit = defineEmits<{
    (e: 'update', data: Partial<AnyNodeData>): void;
    (e: 'updatePort', portIndex: number, amount: number): void;
    (e: 'updateRetained', amount: number): void;
    (e: 'connect'): void;
}>();

const nodeType = computed(() => props.nodeData.type);
const enterpriseName = computed(() => props.nodeData.enterpriseName || '-');
const amount = computed(() => props.nodeData.amount);
const retainedAmount = computed(() => (props.nodeData as any).retainedAmount || 0);

const nodeTypeClass = computed(() => `node-${nodeType.value}`);
const nodeTypeLabel = computed(() => {
    const map: Record<string, string> = {
        input: '入链',
        output: '出链',
        normal: '普通',
    };
    return map[nodeType.value] || '未知';
});

const showRetained = computed(() =>
    nodeType.value === 'input' || nodeType.value === 'normal'
);

const inputPorts = computed(() => (props.nodeData as any).inputs || []);
const outputPorts = computed(() => (props.nodeData as any).outputs || []);

const totalOutput = computed(() =>
    outputPorts.value.reduce((sum: number, p: PortConnection) => sum + p.amount, 0)
);

const totalInput = computed(() =>
    inputPorts.value.reduce((sum: number, p: PortConnection) => sum + p.amount, 0)
);

const outputRemaining = computed(() => amount.value - totalOutput.value - retainedAmount.value);

function formatAmount(val: number) {
    return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
    }).format(val);
}

function updateRetained(e: Event) {
    const value = parseFloat((e.target as HTMLInputElement).value) || 0;
    emit('updateRetained', value);
}

function updatePortAmount(idx: number | string, e: Event) {
    const value = parseFloat((e.target as HTMLInputElement).value) || 0;
    emit('updatePort', Number(idx), value);
}

function updateNormalPortAmount(idx: number | string, e: Event) {
    const value = parseFloat((e.target as HTMLInputElement).value) || 0;
    emit('updatePort', Number(idx), value);
}
</script>

<style scoped>
.node-panel {
    background: #1e1e1e;
    border-radius: 8px;
    min-width: 220px;
    color: #fff;
    font-size: 13px;
}

.node-header {
    padding: 10px 12px;
    border-bottom: 1px solid #333;
    display: flex;
    align-items: center;
    gap: 8px;
}

.node-type-badge {
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: bold;
}

.node-input .node-type-badge {
    background: #4caf50;
    color: #fff;
}

.node-output .node-type-badge {
    background: #ff9800;
    color: #fff;
}

.node-normal .node-type-badge {
    background: #2196f3;
    color: #fff;
}

.node-title {
    font-weight: 500;
}

.node-content {
    padding: 12px;
}

.info-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 8px;
}

.label {
    color: #888;
}

.value {
    font-weight: 500;
}

.value.amount {
    color: #4caf50;
}

.retained-input {
    width: 80px;
    background: #333;
    border: 1px solid #444;
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
}

.port-section {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #333;
}

.section-title {
    font-size: 11px;
    color: #888;
    margin-bottom: 8px;
    text-transform: uppercase;
}

.port-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    padding: 4px 0;
}

.port-name {
    color: #aaa;
    font-size: 12px;
}

.port-amount {
    width: 70px;
    background: #333;
    border: 1px solid #444;
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
}

.port-summary {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid #333;
    font-size: 12px;
    color: #888;
}

.port-summary .error {
    color: #f44336;
}

.connection-actions {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #333;
}

.btn-connect {
    width: 100%;
    padding: 8px 12px;
    background: #333;
    border: 1px dashed #555;
    color: #4caf50;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    transition: all 0.2s;
}

.btn-connect:hover {
    background: #444;
    border-color: #4caf50;
}
</style>
