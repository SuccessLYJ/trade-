<template>
    <div class="editor-page">
        <div class="toolbar">
            <button class="btn-back" @click="$router.push('/')">← 返回</button>
            <h3>交易排量画布</h3>
            <div class="toolbar-actions">
                <button class="btn-add" @click="addNormalNode">+ 添加普通节点</button>
                <button class="btn-export" @click="exportJson">导出 JSON</button>
            </div>
        </div>

        <div class="editor-layout">
            <!-- 左侧节点面板 -->
            <div class="nodes-panel">
                <div class="panel-section">
                    <h4>入链节点</h4>
                    <div class="node-panel-wrapper">
                        <NodePanel
                            v-if="inputNodeData"
                            :node-data="inputNodeData"
                            @update="updateInputNode"
                            @update-retained="updateInputNodeRetained"
                        />
                        <button class="btn-locate-node" @click="locateNode('input-node')" title="定位到画布">📍</button>
                    </div>
                </div>

                <div class="panel-section">
                    <h4>出链节点</h4>
                    <div class="node-panel-wrapper">
                        <NodePanel
                            v-if="outputNodeData"
                            :node-data="outputNodeData"
                            @update="updateOutputNode"
                        />
                        <button class="btn-locate-node" @click="locateNode('output-node')" title="定位到画布">📍</button>
                    </div>
                </div>

                <div class="panel-section" v-if="normalNodes.length > 0">
                    <h4>普通节点 ({{ normalNodes.length }})</h4>
                    <!-- 搜索框 -->
                    <div class="node-search">
                        <input
                            v-model="nodeSearchQuery"
                            type="text"
                            class="search-input"
                            placeholder="搜索公司名称..."
                        />
                        <button
                            v-if="nodeSearchQuery"
                            class="btn-clear-search"
                            @click="nodeSearchQuery = ''"
                            title="清除搜索"
                        >×</button>
                    </div>
                    <div v-for="node in filteredNormalNodes" :key="node.id" class="normal-node-wrapper">
                        <NodePanel
                            :node-data="node"
                            @update="(data) => updateNormalNode(node.id, data)"
                            @update-retained="(amount) => updateNormalNodeRetained(node.id, amount)"
                        />
                        <div class="node-actions">
                            <button class="btn-locate-node" @click="locateNode(node.id)" title="定位到画布">📍</button>
                            <button class="btn-remove-node" @click="removeNode(node.id)">×</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 右侧画布区域 -->
            <div
                class="canvas-area"
                ref="canvasRef"
                @mousemove="onCanvasMouseMove"
                @mouseup="onCanvasMouseUp"
                @mouseleave="onCanvasMouseUp"
            >
                <!-- SVG连线层 -->
                <svg class="connections-svg" ref="svgRef">
                    <!-- 现有连接线 -->
                    <path
                        v-for="conn in renderedConnections"
                        :key="conn.id"
                        :d="conn.path"
                        class="connection-path"
                        @click="selectConnection(conn)"
                    />
                    <!-- 连接线金额标签 -->
                    <g v-for="conn in renderedConnections" :key="'label-' + conn.id">
                        <rect
                            :x="getConnectionLabelPosition(conn.path).x - 30"
                            :y="getConnectionLabelPosition(conn.path).y - 10"
                            width="60"
                            height="20"
                            rx="4"
                            fill="#2a2a2a"
                            stroke="#4caf50"
                            stroke-width="1"
                        />
                        <text
                            :x="getConnectionLabelPosition(conn.path).x"
                            :y="getConnectionLabelPosition(conn.path).y + 4"
                            text-anchor="middle"
                            fill="#4caf50"
                            font-size="11"
                        >
                            {{ formatAmount(conn.amount) }}
                        </text>
                    </g>
                    <!-- 拖拽中的连线预览 -->
                    <path
                        v-if="isDraggingConnection"
                        :d="tempConnectionPath"
                        class="connection-path temp"
                    />
                </svg>

                <!-- 连接操作菜单 -->
                <div
                    v-if="selectedConnection"
                    class="connection-menu"
                    :style="getConnectionMenuStyle(selectedConnection)"
                >
                    <div class="connection-menu-info">
                        {{ formatAmount(selectedConnection.amount) }}
                    </div>
                    <div class="connection-menu-actions">
                        <button class="btn-edit" @click="editConnection" title="编辑金额">✏️ 编辑</button>
                        <button class="btn-delete" @click="deleteConnection" title="删除连接">🗑️ 删除</button>
                    </div>
                    <button class="btn-close-menu" @click="closeConnectionMenu">&times;</button>
                </div>

                    <!-- 入链节点 -->
                    <div
                        class="canvas-node input"
                        :style="getNodeStyle(inputNodeData)"
                        :data-node-id="'input-node'"
                        @mousedown="onNodeMouseDown($event, 'input-node')"
                    >
                    <!-- 左侧输入端口 -->
                    <div class="port input-port" v-if="hasInputPort(inputNodeData)">
                        <div class="port-dot"></div>
                        <div class="port-label">输入</div>
                    </div>

                    <div class="node-content">
                        <div class="node-icon">⬇️</div>
                        <div class="node-info">
                            <div class="node-type">入链</div>
                            <!-- 公司名称（点击编辑） -->
                            <div class="node-name">
                                {{ inputNodeData?.enterpriseName }}
                                <button class="btn-edit-enterprise" @click.stop="editNodeEnterprise('input-node')" title="编辑企业">✏️</button>
                            </div>
                            <!-- 金额（只读） -->
                            <div class="node-amount">
                                {{ formatAmount(inputNodeData?.amount || 0) }}
                            </div>
                        </div>
                    </div>

                    <!-- 右侧输出端口 -->
                    <div
                        v-if="hasOutputPort(inputNodeData)"
                        class="port output-port"
                        @mousedown.stop="onOutputPortMouseDown($event, 'input-node')"
                        @mouseup.stop="onOutputPortMouseUp"
                    >
                        <div class="port-dot"></div>
                        <div class="port-label">输出</div>
                    </div>
                </div>

                    <!-- 普通节点 -->
                    <div
                        v-for="node in normalNodes"
                        :key="node.id"
                        class="canvas-node normal"
                        :style="getNodeStyle(node)"
                        :data-node-id="node.id"
                        @mousedown="onNodeMouseDown($event, node.id)"
                    >
                    <!-- 左侧输入端口 -->
                    <div
                        v-if="hasInputPort(node)"
                        class="port input-port"
                        @mouseup.stop="onInputPortMouseUp($event, node.id)"
                    >
                        <div class="port-dot"></div>
                        <div class="port-label">输入</div>
                    </div>

                    <div class="node-content">
                        <div class="node-icon">⬡</div>
                        <div class="node-info">
                            <div class="node-type">普通</div>
                            <!-- 公司名称（点击编辑） -->
                            <div class="node-name">
                                {{ node.enterpriseName || '未命名' }}
                                <button class="btn-edit-enterprise" @click.stop="editNodeEnterprise(node.id)" title="编辑企业">✏️</button>
                            </div>
                            <!-- 金额（只读） -->
                            <div class="node-amount">
                                {{ formatAmount(node.amount) }}
                            </div>
                        </div>
                    </div>

                    <!-- 右侧输出端口 -->
                    <div
                        v-if="hasOutputPort(node)"
                        class="port output-port"
                        @mousedown.stop="onOutputPortMouseDown($event, node.id)"
                        @mouseup.stop="onOutputPortMouseUp"
                    >
                        <div class="port-dot"></div>
                        <div class="port-label">输出</div>
                    </div>
                </div>

                    <!-- 出链节点 -->
                    <div
                        class="canvas-node output"
                        :style="getNodeStyle(outputNodeData)"
                        :data-node-id="'output-node'"
                        @mousedown="onNodeMouseDown($event, 'output-node')"
                    >
                    <!-- 左侧输入端口 -->
                    <div
                        v-if="hasInputPort(outputNodeData)"
                        class="port input-port"
                        @mouseup.stop="onInputPortMouseUp($event, 'output-node')"
                    >
                        <div class="port-dot"></div>
                        <div class="port-label">输入</div>
                    </div>

                    <div class="node-content">
                        <div class="node-icon">⬆️</div>
                        <div class="node-info">
                            <div class="node-type">出链</div>
                            <!-- 公司名称（点击编辑） -->
                            <div class="node-name">
                                {{ outputNodeData?.enterpriseName }}
                                <button class="btn-edit-enterprise" @click.stop="editNodeEnterprise('output-node')" title="编辑企业">✏️</button>
                            </div>
                            <!-- 金额（只读） -->
                            <div class="node-amount">
                                {{ formatAmount(outputNodeData?.amount || 0) }}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="canvas-hint" v-if="normalNodes.length === 0">
                    点击"添加普通节点"开始配置交易关系<br/>
                    从节点的输出端口拖拽到输入端口创建连接
                </div>
            </div>
        </div>

        <!-- 连接金额输入弹窗 -->
        <div v-if="showAmountModal" class="modal-overlay" @click.self="closeAmountModal">
            <div class="modal connect-modal">
                <div class="modal-header">
                    <h3>{{ pendingConnection.isEdit ? '编辑连接金额' : '设置连接金额' }}</h3>
                    <button class="btn-close" @click="closeAmountModal">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="connection-info">
                        从 <strong>{{ getNodeName(pendingConnection.fromNodeId) }}</strong>
                        连接到 <strong>{{ getNodeName(pendingConnection.toNodeId) }}</strong>
                    </div>
                    <div class="form-group">
                        <label>分配金额</label>
                        <input
                            v-model.number="pendingConnection.amount"
                            type="number"
                            class="form-input"
                            min="0"
                            placeholder="请输入分配金额"
                            ref="amountInputRef"
                        />
                    </div>
                    <div class="form-hint">
                        <div>输出方可用金额: {{ formatAmount(availableConnectAmount) }}</div>
                        <div v-if="targetAvailableAmount !== Infinity">
                            接收方可用容量: {{ formatAmount(targetAvailableAmount) }}
                        </div>
                        <div v-else>接收方(出链节点)可接收任意金额</div>
                        <div v-if="targetNodeNoAmount" class="warning-text">
                            ⚠️ 目标节点尚未设置金额，请在连接后设置
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" @click="closeAmountModal">取消</button>
                    <button
                        class="btn-primary"
                        @click="confirmConnection"
                        :disabled="pendingConnection.amount <= 0 || pendingConnection.amount > availableConnectAmount"
                    >
                        确认连接
                    </button>
                </div>
            </div>
        </div>

        <!-- 企业选择弹窗 -->
        <div v-if="showEnterpriseModal" class="modal-overlay" @click.self="closeEnterpriseModal">
            <div class="modal enterprise-modal">
                <div class="modal-header">
                    <h3>选择企业</h3>
                    <button class="btn-close" @click="closeEnterpriseModal">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="enterprise-list">
                        <div
                            v-for="ent in availableEnterprises"
                            :key="ent.id"
                            class="enterprise-item"
                            :class="{ selected: selectedEnterprise?.id === ent.id }"
                            @click="selectedEnterprise = ent"
                        >
                            <div class="ent-name">{{ ent.name }}</div>
                            <div class="ent-code">{{ ent.code }}</div>
                        </div>
                        <div v-if="availableEnterprises.length === 0" class="no-enterprise">
                            暂无企业，请先添加企业
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" @click="closeEnterpriseModal">取消</button>
                    <button
                        class="btn-primary"
                        @click="confirmAddNode"
                        :disabled="!selectedEnterprise"
                    >
                        确认添加
                    </button>
                </div>
            </div>
        </div>

        <!-- 导出弹窗 -->
        <div v-if="showExportModal" class="modal-overlay" @click.self="showExportModal = false">
            <div class="modal export-modal">
                <div class="modal-header">
                    <h3>导出 JSON</h3>
                    <button class="btn-close" @click="showExportModal = false">&times;</button>
                </div>
                <div class="modal-body">
                    <textarea class="json-output" readonly :value="exportedJson"></textarea>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" @click="copyJson">复制</button>
                    <button class="btn-primary" @click="downloadJson">下载文件</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useTransactionStore, useEnterpriseStore } from '../stores';
import NodePanel from '../components/baklava/nodes/NodePanel.vue';
import type { AnyNodeData, InputNodeData, OutputNodeData, NormalNodeData, Connection, PortConnection, Enterprise } from '../types/node';

const router = useRouter();
const store = useTransactionStore();
const enterpriseStore = useEnterpriseStore();

// 企业选择弹窗
const showEnterpriseModal = ref(false);
const selectedEnterprise = ref<Enterprise | null>(null);
const editingEnterpriseNodeId = ref<string | null>(null); // 正在编辑企业的节点ID

// 画布引用
const canvasRef = ref<HTMLElement | null>(null);
const amountInputRef = ref<HTMLInputElement | null>(null);

// 节点搜索过滤
const nodeSearchQuery = ref('');

// 新建节点时的临时数据
const pendingNewNodePosition = ref<{ x: number; y: number } | null>(null);
const pendingNewNodeSourceId = ref<string | null>(null);

// 导出相关
const showExportModal = ref(false);
const exportedJson = ref('');

// 节点拖拽状态
const draggingNodeId = ref<string | null>(null);
const dragOffset = ref({ x: 0, y: 0 });

// 连线拖拽状态
const isDraggingConnection = ref(false);
const dragStartNodeId = ref('');
const dragStartPos = ref({ x: 0, y: 0 });
const dragCurrentPos = ref({ x: 0, y: 0 });

// 连接金额弹窗
const showAmountModal = ref(false);
const pendingConnection = ref({
    fromNodeId: '',
    toNodeId: '',
    amount: 0,
    isEdit: false,  // 是否编辑模式
    connectionId: '',  // 编辑时的连接ID
});

// 选中的连接（用于显示操作菜单）
const selectedConnection = ref<Connection & { path: string } | null>(null);

// 从 store 获取数据
const inputNodeData = computed(() => store.inputNode);
const outputNodeData = computed(() => store.outputNode);
const normalNodes = computed(() => store.normalNodes);
const connections = computed(() => store.connections);

// 过滤后的普通节点列表
const filteredNormalNodes = computed(() => {
    const query = nodeSearchQuery.value.trim().toLowerCase();
    if (!query) return normalNodes.value;
    return normalNodes.value.filter(node =>
        (node.enterpriseName || '').toLowerCase().includes(query)
    );
});

// 可选企业列表（过滤掉已选择的）
const availableEnterprises = computed(() => {
    // 获取当前画布上已选择的企业ID
    const selectedIds = new Set<string>();

    // 入链节点
    if (inputNodeData.value?.enterpriseId) {
        selectedIds.add(inputNodeData.value.enterpriseId);
    }
    // 出链节点
    if (outputNodeData.value?.enterpriseId) {
        selectedIds.add(outputNodeData.value.enterpriseId);
    }
    // 普通节点
    normalNodes.value.forEach(node => {
        if ((node as any).enterpriseId) {
            selectedIds.add((node as any).enterpriseId);
        }
    });

    // 过滤掉已选择的
    return enterpriseStore.activeEnterprises.filter(ent => !selectedIds.has(ent.id));
});

// 节点是否有输入端口
function hasInputPort(node: AnyNodeData | null): boolean {
    if (!node) return false;
    return node.type === 'output' || node.type === 'normal';
}

// 节点是否有输出端口
function hasOutputPort(node: AnyNodeData | null): boolean {
    if (!node) return false;
    return node.type === 'input' || node.type === 'normal';
}

// 获取节点样式（包含位置）
function getNodeStyle(node: AnyNodeData | null): Record<string, string> {
    if (!node) return { left: '0px', top: '0px' };

    // 默认位置
    let defaultPos = { left: '50px', top: '100px' };

    if (node.type === 'input') {
        defaultPos = { left: '50px', top: '100px' };
    } else if (node.type === 'output') {
        // 出链节点默认放在右侧固定位置
        defaultPos = { left: '500px', top: '100px' };
    } else if (node.type === 'normal') {
        const idx = normalNodes.value.findIndex(n => n.id === node.id);
        defaultPos = {
            left: `calc(50% - 60px + ${(idx - (normalNodes.value.length - 1) / 2) * 180}px)`,
            top: '350px',
        };
    }

    // 如果有保存的位置，使用保存的位置
    if ((node as any).x !== undefined && (node as any).y !== undefined) {
        return {
            left: `${(node as any).x}px`,
            top: `${(node as any).y}px`,
        };
    }

    return defaultPos;
}

// 获取节点名称
function getNodeName(nodeId: string): string {
    if (nodeId === 'input-node') return inputNodeData.value?.enterpriseName || '';
    if (nodeId === 'output-node') return outputNodeData.value?.enterpriseName || '';
    const node = normalNodes.value.find(n => n.id === nodeId);
    return node?.enterpriseName || '';
}

// 获取节点对象
function getNodeById(id: string): AnyNodeData | null {
    if (id === 'input-node') return inputNodeData.value;
    if (id === 'output-node') return outputNodeData.value;
    return normalNodes.value.find(n => n.id === id) || null;
}

// 渲染的连接线（带路径）
const renderedConnections = computed(() => {
    const result: Array<Connection & { path: string }> = [];

    // 从 inputs/outputs 构建连接线
    const buildConnections = (fromNode: AnyNodeData | null, fromNodeId: string) => {
        if (!fromNode) return;

        const outputs = (fromNode as any).outputs || [];
        outputs.forEach((port: PortConnection) => {
            const toNode = getNodeById(port.nodeId);
            if (toNode) {
                const fromPos = getNodePortPosition(fromNodeId, 'output');
                const toPos = getNodePortPosition(port.nodeId, 'input');

                if (fromPos && toPos) {
                    result.push({
                        id: port.id || `conn-${fromNodeId}-${port.nodeId}`,
                        fromNodeId,
                        fromNodeName: fromNode.enterpriseName || '',
                        toNodeId: port.nodeId,
                        toNodeName: toNode.enterpriseName || '',
                        amount: port.amount,
                        path: generateConnectionPath(fromPos, toPos),
                    });
                }
            }
        });
    };

    // 遍历所有节点收集连接
    if (inputNodeData.value) {
        buildConnections(inputNodeData.value, 'input-node');
    }
    normalNodes.value.forEach(node => {
        buildConnections(node, node.id);
    });

    return result;
});

// 临时连接线路径
const tempConnectionPath = computed(() => {
    if (!isDraggingConnection.value) return '';

    const fromPos = getNodePortPosition(dragStartNodeId.value, 'output');
    if (fromPos && dragCurrentPos.value) {
        return generateConnectionPath(fromPos, dragCurrentPos.value);
    }
    return '';
});

// 节点宽度和高度（用于计算端口位置）
const NODE_WIDTH = 140;
const NODE_HEIGHT = 120;

// 获取节点端口位置
function getNodePortPosition(nodeId: string, portType: 'input' | 'output'): { x: number; y: number } | null {
    // 直接从节点数据获取坐标，而不是通过 DOM 查询
    const node = getNodeById(nodeId);
    if (!node) return null;

    const x = (node as any).x || 0;
    const y = (node as any).y || 0;

    if (portType === 'input') {
        return { x, y: y + NODE_HEIGHT / 2 };
    } else {
        return { x: x + NODE_WIDTH, y: y + NODE_HEIGHT / 2 };
    }
}

// 生成贝塞尔曲线连接路径
function generateConnectionPath(from: { x: number; y: number }, to: { x: number; y: number }): string {
    const dx = Math.abs(to.x - from.x);
    const controlOffset = Math.max(dx * 0.5, 50);

    return `M ${from.x} ${from.y} C ${from.x + controlOffset} ${from.y}, ${to.x - controlOffset} ${to.y}, ${to.x} ${to.y}`;
}

// 获取连接线标签位置（贝塞尔曲线中点）
function getConnectionLabelPosition(path: string): { x: number; y: number } {
    // 解析路径获取起点、控制点和终点
    const match = path.match(/M (\d+\.?\d*) (\d+\.?\d*) C (\d+\.?\d*) (\d+\.?\d*), (\d+\.?\d*) (\d+\.?\d*), (\d+\.?\d*) (\d+\.?\d*)/);
    if (!match) return { x: 0, y: 0 };

    const [, x1, y1, x2, y2, x3, y3, x4, y4] = match.map(parseFloat);

    // 贝塞尔曲线中点公式 (t=0.5)
    // B(t) = (1-t)³P0 + 3(1-t)²tP1 + 3(1-t)t²P2 + t³P3
    const t = 0.5;
    const x = Math.pow(1-t, 3) * x1 + 3 * Math.pow(1-t, 2) * t * x2 + 3 * (1-t) * Math.pow(t, 2) * x3 + Math.pow(t, 3) * x4;
    const y = Math.pow(1-t, 3) * y1 + 3 * Math.pow(1-t, 2) * t * y2 + 3 * (1-t) * Math.pow(t, 2) * y3 + Math.pow(t, 3) * y4;

    return { x, y };
}

// 获取连接操作菜单位置
function getConnectionMenuStyle(conn: Connection & { path: string }): Record<string, string> {
    const pos = getConnectionLabelPosition(conn.path);
    return {
        left: `${pos.x - 60}px`,
        top: `${pos.y + 20}px`,
    };
}

// 可用连接金额
const availableConnectAmount = computed(() => {
    const sourceNode = getNodeById(pendingConnection.value.fromNodeId);
    const targetNode = getNodeById(pendingConnection.value.toNodeId);
    if (!sourceNode) return 0;

    let sourceAvailable = 0;
    let targetAvailable = Infinity;

    // 计算源节点可用金额
    if (sourceNode.type === 'input') {
        const node = sourceNode as InputNodeData;
        const usedAmount = node.outputs.reduce((sum, o) => sum + o.amount, 0);
        sourceAvailable = node.amount - node.retainedAmount - usedAmount;
    } else if (sourceNode.type === 'normal') {
        const node = sourceNode as NormalNodeData;
        const usedAmount = node.outputs.reduce((sum, o) => sum + o.amount, 0);
        sourceAvailable = node.amount - node.retainedAmount - usedAmount;
    }

    // 计算目标节点可用接收金额
    if (targetNode) {
        if (targetNode.type === 'output') {
            // 出链节点可以接收任意金额
            targetAvailable = Infinity;
        } else if (targetNode.type === 'normal') {
            const node = targetNode as NormalNodeData;
            const totalInput = node.inputs.reduce((sum, i) => sum + i.amount, 0);
            // 普通节点的可用接收金额 = 总金额 - 已接收 - 保留金额
            // 如果目标节点还没有设置金额(amount=0)，则不受容量限制
            if (node.amount === 0) {
                targetAvailable = Infinity; // 允许连接到未设置金额的节点
            } else {
                targetAvailable = Math.max(0, node.amount - totalInput - node.retainedAmount);
            }
        }
    }

    return Math.min(sourceAvailable, targetAvailable);
});

// 目标节点是否未设置金额
const targetNodeNoAmount = computed(() => {
    const targetNode = getNodeById(pendingConnection.value.toNodeId);
    if (!targetNode) return false;
    if (targetNode.type === 'normal') {
        return (targetNode as NormalNodeData).amount === 0;
    }
    return false;
});

// 目标节点可用接收金额
const targetAvailableAmount = computed(() => {
    const targetNode = getNodeById(pendingConnection.value.toNodeId);
    if (!targetNode) return 0;

    if (targetNode.type === 'output') {
        return Infinity;
    } else if (targetNode.type === 'normal') {
        const node = targetNode as NormalNodeData;
        const totalInput = node.inputs.reduce((sum, i) => sum + i.amount, 0);
        return Math.max(0, node.amount - totalInput - node.retainedAmount);
    }
    return 0;
});

// 节点拖拽开始
function onNodeMouseDown(e: MouseEvent, nodeId: string) {
    if ((e.target as HTMLElement).closest('.port')) return; // 不处理端口点击

    draggingNodeId.value = nodeId;
    const canvas = canvasRef.value;
    if (!canvas) return;

    const canvasRect = canvas.getBoundingClientRect();
    // 计算鼠标在画布中的位置（包含滚动偏移）
    const mouseXInCanvas = e.clientX - canvasRect.left + canvas.scrollLeft;
    const mouseYInCanvas = e.clientY - canvasRect.top + canvas.scrollTop;

    // 直接从 store 获取节点的当前坐标
    let nodeX = 0;
    let nodeY = 0;

    if (nodeId === 'input-node') {
        nodeX = (inputNodeData.value as any)?.x || 0;
        nodeY = (inputNodeData.value as any)?.y || 0;
    } else if (nodeId === 'output-node') {
        nodeX = (outputNodeData.value as any)?.x || 0;
        nodeY = (outputNodeData.value as any)?.y || 0;
    } else {
        const node = normalNodes.value.find(n => n.id === nodeId);
        nodeX = (node as any)?.x || 0;
        nodeY = (node as any)?.y || 0;
    }

    // 计算鼠标相对于节点左上角的偏移（使用画布内部坐标）
    dragOffset.value = {
        x: mouseXInCanvas - nodeX,
        y: mouseYInCanvas - nodeY,
    };
}

// 画布鼠标移动
function onCanvasMouseMove(e: MouseEvent) {
    const canvas = canvasRef.value;
    if (!canvas) return;

    const canvasRect = canvas.getBoundingClientRect();
    const x = e.clientX - canvasRect.left + canvas.scrollLeft;
    const y = e.clientY - canvasRect.top + canvas.scrollTop;

    // 处理节点拖拽
    if (draggingNodeId.value) {
        const newX = x - dragOffset.value.x;
        const newY = y - dragOffset.value.y;

        // 限制在画布范围内
        const boundedX = Math.max(0, newX);
        const boundedY = Math.max(0, newY);

        // 更新节点位置
        if (draggingNodeId.value === 'input-node') {
            store.updateInputNodePosition(boundedX, boundedY);
        } else if (draggingNodeId.value === 'output-node') {
            store.updateOutputNodePosition(boundedX, boundedY);
        } else {
            store.updateNormalNodePosition(draggingNodeId.value, boundedX, boundedY);
        }
    }

    // 处理连线拖拽
    if (isDraggingConnection.value) {
        dragCurrentPos.value = { x, y };
    }
}

// 画布鼠标释放
function onCanvasMouseUp() {
    draggingNodeId.value = null;

    // 如果没有成功创建连接，重置连线拖拽状态
    if (isDraggingConnection.value && !showAmountModal.value) {
        isDraggingConnection.value = false;
        dragStartNodeId.value = '';
    }
}

// 输出端口鼠标按下开始拖拽
function onOutputPortMouseDown(e: MouseEvent, nodeId: string) {
    isDraggingConnection.value = true;
    dragStartNodeId.value = nodeId;

    const canvas = canvasRef.value;
    if (!canvas) return;

    const canvasRect = canvas.getBoundingClientRect();
    dragStartPos.value = {
        x: e.clientX - canvasRect.left + canvas.scrollLeft,
        y: e.clientY - canvasRect.top + canvas.scrollTop,
    };
    dragCurrentPos.value = { ...dragStartPos.value };
}

// 输入端口鼠标释放，创建连接
function onInputPortMouseUp(_e: MouseEvent, targetNodeId: string) {
    if (!isDraggingConnection.value) return;

    const sourceNodeId = dragStartNodeId.value;

    // 不能自己连接自己
    if (sourceNodeId === targetNodeId) {
        isDraggingConnection.value = false;
        dragStartNodeId.value = '';
        return;
    }

    // 检查是否已存在连接
    const sourceNode = getNodeById(sourceNodeId);
    if (sourceNode) {
        const outputs = (sourceNode as any).outputs || [];
        const alreadyConnected = outputs.some((o: PortConnection) => o.nodeId === targetNodeId);
        if (alreadyConnected) {
            alert('已存在连接');
            isDraggingConnection.value = false;
            dragStartNodeId.value = '';
            return;
        }
    }

    // 显示金额输入弹窗
    pendingConnection.value = {
        fromNodeId: sourceNodeId,
        toNodeId: targetNodeId,
        amount: 0,
        isEdit: false,
        connectionId: '',
    };
    showAmountModal.value = true;
    isDraggingConnection.value = false;
    dragStartNodeId.value = '';

    nextTick(() => {
        amountInputRef.value?.focus();
    });
}

// 输出端口鼠标释放（用于未拖拽到输入端口的情况）
function onOutputPortMouseUp() {
    // 如果没有拖拽到输入端口，不做任何事
    if (!isDraggingConnection.value) return;

    // 如果有可用的企业，在鼠标释放位置创建新节点
    if (availableEnterprises.value.length > 0) {
        // 获取鼠标释放位置
        const createNewNodeAtPosition = () => {
            const canvas = canvasRef.value;
            if (!canvas) return null;

            // 使用当前拖拽位置作为新节点位置
            return {
                x: dragCurrentPos.value.x,
                y: dragCurrentPos.value.y,
            };
        };

        const pos = createNewNodeAtPosition();
        if (pos) {
            // 保存创建节点的位置信息，用于之后创建连接
            pendingNewNodePosition.value = pos;
            pendingNewNodeSourceId.value = dragStartNodeId.value;

            // 打开企业选择弹窗
            selectedEnterprise.value = null;
            showEnterpriseModal.value = true;
        }
    }

    isDraggingConnection.value = false;
    dragStartNodeId.value = '';
}

// 确认连接
function confirmConnection() {
    const { fromNodeId, toNodeId, amount, isEdit, connectionId } = pendingConnection.value;
    if (!fromNodeId || !toNodeId || amount <= 0) return;

    const sourceNode = getNodeById(fromNodeId);
    const targetNode = getNodeById(toNodeId);
    if (!sourceNode || !targetNode) return;

    // 编辑模式
    if (isEdit && connectionId) {
        // 获取旧金额
        const oldConn = store.connections.find(c => c.id === connectionId);
        const oldAmount = oldConn?.amount || 0;
        const amountDiff = amount - oldAmount;

        // 更新 store 中的连接
        store.updateConnection(connectionId, amount);

        // 更新源节点 - 直接从数据源获取
        if (fromNodeId === 'input-node' && inputNodeData.value) {
            const outputs = (inputNodeData.value as any).outputs || [];
            const output = outputs.find((o: any) => o.nodeId === toNodeId);
            if (output) {
                output.amount = amount;
            }
            store.setInputNode({ ...inputNodeData.value });
        } else if (toNodeId === 'output-node' && outputNodeData.value) {
            // 不需要更新源节点
        } else {
            // 普通节点作为源节点
            const sourceNormalNode = normalNodes.value.find(n => n.id === fromNodeId);
            if (sourceNormalNode) {
                const outputs = (sourceNormalNode as any).outputs || [];
                const output = outputs.find((o: any) => o.nodeId === toNodeId);
                if (output) {
                    output.amount = amount;
                }
                store.updateNormalNode(fromNodeId, sourceNormalNode as any);
            }
        }

        // 更新目标节点 - 直接从数据源获取
        if (toNodeId === 'output-node' && outputNodeData.value) {
            const inputs = (outputNodeData.value as any).inputs || [];
            const input = inputs.find((i: any) => i.nodeId === fromNodeId);
            if (input) {
                input.amount = amount;
            }
            store.setOutputNode({ ...outputNodeData.value });
        } else if (fromNodeId === 'input-node' && inputNodeData.value) {
            // 不需要更新目标节点
        } else {
            // 普通节点作为目标节点
            const targetNormalNode = normalNodes.value.find(n => n.id === toNodeId);
            if (targetNormalNode) {
                const inputs = (targetNormalNode as any).inputs || [];
                const input = inputs.find((i: any) => i.nodeId === fromNodeId);
                if (input) {
                    input.amount = amount;
                }
                // 更新目标节点金额（加上差额）
                const currentAmount = (targetNormalNode as any).amount || 0;
                (targetNormalNode as any).amount = currentAmount + amountDiff;
                store.updateNormalNode(toNodeId, targetNormalNode as any);
            }
        }

        closeAmountModal();
        return;
    }

    // 创建新连接
    const conn: Connection = {
        id: `conn-${Date.now()}`,
        fromNodeId,
        fromNodeName: sourceNode.enterpriseName || '',
        toNodeId,
        toNodeName: targetNode.enterpriseName || '',
        amount,
    };
    store.addConnection(conn);

    // 更新源节点的输出
    if (sourceNode.type === 'input') {
        // 直接修改原始节点的 outputs 数组
        if (inputNodeData.value) {
            (inputNodeData.value as any).outputs.push({
                id: `port-${Date.now()}`,
                nodeId: toNodeId,
                nodeName: targetNode.enterpriseName || '',
                amount,
            });
            store.setInputNode({ ...inputNodeData.value });
        }
    } else if (sourceNode.type === 'normal') {
        // 直接修改原始节点的 outputs 数组
        const sourceNormalNode = normalNodes.value.find(n => n.id === fromNodeId);
        if (sourceNormalNode) {
            (sourceNormalNode as any).outputs.push({
                id: `port-${Date.now()}`,
                nodeId: toNodeId,
                nodeName: targetNode.enterpriseName || '',
                amount,
            });
            store.updateNormalNode(fromNodeId, sourceNormalNode as any);
        }
    }

    // 更新目标节点的输入
    if (targetNode.type === 'output') {
        // 直接修改原始节点的 inputs 数组
        if (outputNodeData.value) {
            (outputNodeData.value as any).inputs.push({
                id: `port-${Date.now()}`,
                nodeId: fromNodeId,
                nodeName: sourceNode.enterpriseName || '',
                amount,
            });
            store.setOutputNode({ ...outputNodeData.value });
        }
    } else if (targetNode.type === 'normal') {
        // 直接修改原始节点的 inputs 数组
        const targetNormalNode = normalNodes.value.find(n => n.id === toNodeId);
        if (targetNormalNode) {
            (targetNormalNode as any).inputs.push({
                id: `port-${Date.now()}`,
                nodeId: fromNodeId,
                nodeName: sourceNode.enterpriseName || '',
                amount,
            });
            // 自动累加节点的金额（接收的金额 = 原有金额 + 新输入金额）
            const currentAmount = (targetNormalNode as any).amount || 0;
            (targetNormalNode as any).amount = currentAmount + amount;
            // 强制触发更新
            store.updateNormalNode(toNodeId, targetNormalNode as any);
        }
    }

    closeAmountModal();
}

// 关闭金额弹窗
function closeAmountModal() {
    showAmountModal.value = false;
    pendingConnection.value = { fromNodeId: '', toNodeId: '', amount: 0, isEdit: false, connectionId: '' };
}

// 选择连接（用于显示操作菜单）
function selectConnection(conn: Connection & { path: string }) {
    selectedConnection.value = conn;
}

// 关闭连接操作菜单
function closeConnectionMenu() {
    selectedConnection.value = null;
}

// 编辑连接金额
function editConnection() {
    if (!selectedConnection.value) return;

    pendingConnection.value = {
        fromNodeId: selectedConnection.value.fromNodeId,
        toNodeId: selectedConnection.value.toNodeId,
        amount: selectedConnection.value.amount,
        isEdit: true,
        connectionId: selectedConnection.value.id,
    };
    showAmountModal.value = true;
    selectedConnection.value = null;
}

// 删除连接
function deleteConnection() {
    if (!selectedConnection.value) return;

    const connId = selectedConnection.value.id;
    const fromNodeId = selectedConnection.value.fromNodeId;
    const toNodeId = selectedConnection.value.toNodeId;
    const connAmount = selectedConnection.value.amount;

    // 从 store 中删除连接
    store.removeConnection(connId);

    // 更新源节点的 outputs - 直接根据节点ID判断
    if (fromNodeId === 'input-node' && inputNodeData.value) {
        const outputs = (inputNodeData.value as any).outputs || [];
        (inputNodeData.value as any).outputs = outputs.filter((o: any) => o.nodeId !== toNodeId);
        store.setInputNode({ ...inputNodeData.value });
    } else if (fromNodeId !== 'input-node' && fromNodeId !== 'output-node') {
        // 普通节点作为源节点
        const sourceNormalNode = normalNodes.value.find(n => n.id === fromNodeId);
        if (sourceNormalNode) {
            const outputs = (sourceNormalNode as any).outputs || [];
            (sourceNormalNode as any).outputs = outputs.filter((o: any) => o.nodeId !== toNodeId);
            store.updateNormalNode(fromNodeId, sourceNormalNode as any);
        }
    }

    // 更新目标节点的 inputs - 直接根据节点ID判断
    if (toNodeId === 'output-node' && outputNodeData.value) {
        const inputs = (outputNodeData.value as any).inputs || [];
        (outputNodeData.value as any).inputs = inputs.filter((i: any) => i.nodeId !== fromNodeId);
        store.setOutputNode({ ...outputNodeData.value });
    } else if (toNodeId !== 'input-node' && toNodeId !== 'output-node') {
        // 普通节点作为目标节点
        const targetNormalNode = normalNodes.value.find(n => n.id === toNodeId);
        if (targetNormalNode) {
            const inputs = (targetNormalNode as any).inputs || [];
            (targetNormalNode as any).inputs = inputs.filter((i: any) => i.nodeId !== fromNodeId);
            // 减去金额
            const currentAmount = (targetNormalNode as any).amount || 0;
            (targetNormalNode as any).amount = Math.max(0, currentAmount - connAmount);
            store.updateNormalNode(toNodeId, targetNormalNode as any);
        }
    }

    selectedConnection.value = null;
}

onMounted(async () => {
    // 加载企业列表
    await enterpriseStore.loadEnterprises();

    if (!store.currentForm.inputEnterprise) {
        router.push('/');
        return;
    }
    initNodes();
});

// 监听企业列表变化，确保动态添加后能及时更新
watch(() => enterpriseStore.enterprises, () => {
    // 企业列表变化时，不需要特殊处理，computed会自动更新
}, { deep: true });

function initNodes() {
    const form = store.currentForm;

    const inputNode: InputNodeData = {
        type: 'input',
        id: 'input-node',
        enterpriseId: form.inputEnterprise!.id,
        enterpriseName: form.inputEnterprise!.name,
        amount: form.inputAmount,
        retainedAmount: 0,
        outputs: [],
        x: 50,
        y: 100,
    };
    store.setInputNode(inputNode);

    // 只有当出链企业存在时才创建出链节点
    if (form.outputEnterprise) {
        const outputNode: OutputNodeData = {
            type: 'output',
            id: 'output-node',
            enterpriseId: form.outputEnterprise.id,
            enterpriseName: form.outputEnterprise.name,
            amount: form.outputAmount,
            inputs: [],
            x: 500,
            y: 100,
        };
        store.setOutputNode(outputNode);
    }
}

function addNormalNode() {
    // 打开企业选择弹窗
    selectedEnterprise.value = null;
    showEnterpriseModal.value = true;
}

function confirmAddNode() {
    if (!selectedEnterprise.value) {
        alert('请选择企业');
        return;
    }

    const id = `normal-${Date.now()}`;

    // 确定节点位置
    let nodeX = window.innerWidth / 2 - 70;
    let nodeY = 300 + normalNodes.value.length * 50;

    // 如果是从连线拖拽创建，使用保存的位置
    if (pendingNewNodePosition.value) {
        nodeX = pendingNewNodePosition.value.x;
        nodeY = pendingNewNodePosition.value.y;
    }

    const node: NormalNodeData = {
        type: 'normal',
        id,
        enterpriseId: selectedEnterprise.value.id,
        enterpriseName: selectedEnterprise.value.name,
        amount: 0,
        retainedAmount: 0,
        inputs: [],
        outputs: [],
        x: nodeX,
        y: nodeY,
    };
    store.addNormalNode(node);

    // 如果是从连线拖拽创建，设置待分配的金额并弹出对话框
    if (pendingNewNodePosition.value && pendingNewNodeSourceId.value) {
        pendingConnection.value = {
            fromNodeId: pendingNewNodeSourceId.value,
            toNodeId: id,
            amount: 0,
            isEdit: false,
            connectionId: '',
        };
        // 显示金额输入弹窗
        showAmountModal.value = true;
        // 清除临时数据
        pendingNewNodePosition.value = null;
        pendingNewNodeSourceId.value = null;
    }

    showEnterpriseModal.value = false;
    selectedEnterprise.value = null;
}

function closeEnterpriseModal() {
    // 如果是编辑现有节点的企业
    if (editingEnterpriseNodeId.value && selectedEnterprise.value) {
        // 应用选择的企业
        const nodeId = editingEnterpriseNodeId.value;
        if (nodeId === 'input-node' && inputNodeData.value) {
            store.setInputNode({
                ...inputNodeData.value,
                enterpriseId: selectedEnterprise.value.id,
                enterpriseName: selectedEnterprise.value.name,
            } as any);
        } else if (nodeId === 'output-node' && outputNodeData.value) {
            store.setOutputNode({
                ...outputNodeData.value,
                enterpriseId: selectedEnterprise.value.id,
                enterpriseName: selectedEnterprise.value.name,
            } as any);
        } else {
            store.updateNormalNode(nodeId, {
                enterpriseId: selectedEnterprise.value.id,
                enterpriseName: selectedEnterprise.value.name,
            } as any);
        }
        editingEnterpriseNodeId.value = null;
    }

    showEnterpriseModal.value = false;
    selectedEnterprise.value = null;
}

// 打开企业选择器编辑节点的企业
function editNodeEnterprise(nodeId: string) {
    editingEnterpriseNodeId.value = nodeId;
    selectedEnterprise.value = null;
    showEnterpriseModal.value = true;
}

function updateInputNode(data: Partial<AnyNodeData>) {
    if (inputNodeData.value) {
        store.setInputNode({ ...inputNodeData.value, ...data } as any);
    }
}

function updateInputNodeRetained(amount: number) {
    if (inputNodeData.value) {
        store.setInputNode({ ...inputNodeData.value, retainedAmount: amount } as any);
    }
}

function updateOutputNode(data: Partial<AnyNodeData>) {
    if (outputNodeData.value) {
        store.setOutputNode({ ...outputNodeData.value, ...data } as any);
    }
}

function updateNormalNode(id: string, data: Partial<AnyNodeData>) {
    store.updateNormalNode(id, data);
}

function updateNormalNodeRetained(id: string, amount: number) {
    store.updateNormalNode(id, { retainedAmount: amount } as any);
}

function removeNode(id: string) {
    // 清理关联的连接
    const node = getNodeById(id);
    if (node) {
        // 清理输出连接
        const outputs = (node as any).outputs || [];
        outputs.forEach((port: PortConnection) => {
            const targetNode = getNodeById(port.nodeId);
            if (targetNode && targetNode.type === 'output') {
                const outputNode = { ...outputNodeData.value } as any;
                const idx = outputNode.inputs.findIndex((i: PortConnection) => i.nodeId === id);
                if (idx !== -1) {
                    outputNode.inputs.splice(idx, 1);
                    store.setOutputNode(outputNode);
                }
            } else if (targetNode && targetNode.type === 'normal') {
                const normalNode = { ...normalNodes.value.find(n => n.id === port.nodeId) } as any;
                const idx = normalNode.inputs.findIndex((i: PortConnection) => i.nodeId === id);
                if (idx !== -1) {
                    normalNode.inputs.splice(idx, 1);
                    store.updateNormalNode(port.nodeId, normalNode);
                }
            }
        });

        // 清理输入连接
        const inputs = (node as any).inputs || [];
        inputs.forEach((port: PortConnection) => {
            const sourceNode = getNodeById(port.nodeId);
            if (sourceNode && sourceNode.type === 'input') {
                const inputNode = { ...inputNodeData.value } as any;
                const idx = inputNode.outputs.findIndex((o: PortConnection) => o.nodeId === id);
                if (idx !== -1) {
                    inputNode.outputs.splice(idx, 1);
                    store.setInputNode(inputNode);
                }
            } else if (sourceNode && sourceNode.type === 'normal') {
                const normalNode = { ...normalNodes.value.find(n => n.id === port.nodeId) } as any;
                const idx = normalNode.outputs.findIndex((o: PortConnection) => o.nodeId === id);
                if (idx !== -1) {
                    normalNode.outputs.splice(idx, 1);
                    store.updateNormalNode(port.nodeId, normalNode);
                }
            }
        });
    }

    store.removeNormalNode(id);
}

// 定位节点到画布中心
function locateNode(nodeId: string) {
    const node = getNodeById(nodeId);
    if (!node || !canvasRef.value) return;

    const nodeX = (node as any).x || 0;
    const nodeY = (node as any).y || 0;

    // 使用scrollIntoView实现定位
    canvasRef.value.scrollTo({
        left: nodeX - canvasRef.value.clientWidth / 2 + 70,
        top: nodeY - canvasRef.value.clientHeight / 2 + 60,
        behavior: 'smooth'
    });
}

function formatAmount(val: number) {
    return new Intl.NumberFormat('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
    }).format(val);
}

function exportJson() {
    const data = {
        version: '1.0',
        createdAt: new Date().toISOString(),
        inputNode: inputNodeData.value,
        outputNode: outputNodeData.value,
        normalNodes: normalNodes.value,
        connections: connections.value,
        validation: validateAll(),
    };

    exportedJson.value = JSON.stringify(data, null, 2);
    showExportModal.value = true;
}

function validateAll() {
    const errors: string[] = [];

    if (inputNodeData.value) {
        const node = inputNodeData.value as any;
        const outputs = node.outputs || [];
        const totalOutput = outputs.reduce((sum: number, p: any) => sum + p.amount, 0);
        const retained = node.retainedAmount || 0;
        if (retained + totalOutput !== node.amount) {
            errors.push(`入链节点金额不匹配: 保留${retained} + 输出${totalOutput} ≠ 总金额${node.amount}`);
        }
    }

    if (outputNodeData.value) {
        const node = outputNodeData.value as any;
        const inputs = node.inputs || [];
        const totalInput = inputs.reduce((sum: number, p: any) => sum + p.amount, 0);
        if (totalInput !== node.amount) {
            errors.push(`出链节点金额不匹配: 输入${totalInput} ≠ 金额${node.amount}`);
        }
    }

    normalNodes.value.forEach(node => {
        const n = node as any;
        const outputs = n.outputs || [];
        const totalOutput = outputs.reduce((sum: number, p: any) => sum + p.amount, 0);
        const retained = n.retainedAmount || 0;
        if (retained + totalOutput !== n.amount) {
            errors.push(`普通节点"${n.enterpriseName}"金额不匹配`);
        }
    });

    return {
        isValid: errors.length === 0,
        errors,
    };
}

function copyJson() {
    navigator.clipboard.writeText(exportedJson.value);
    alert('已复制到剪贴板');
}

function downloadJson() {
    const blob = new Blob([exportedJson.value], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `交易排量_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
}
</script>

<style scoped>
.editor-page {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: #1a1a1a;
}

.toolbar {
    display: flex;
    align-items: center;
    padding: 12px 24px;
    background: #252525;
    border-bottom: 1px solid #333;
}

.toolbar h3 {
    margin: 0 0 0 20px;
    color: #fff;
    flex: 1;
}

.btn-back {
    background: none;
    border: 1px solid #555;
    color: #aaa;
    padding: 8px 16px;
    border-radius: 6px;
    cursor: pointer;
}

.btn-back:hover {
    border-color: #4caf50;
    color: #4caf50;
}

.toolbar-actions {
    display: flex;
    gap: 12px;
}

.btn-add {
    background: #2196f3;
    border: none;
    color: #fff;
    padding: 8px 16px;
    border-radius: 6px;
    cursor: pointer;
}

.btn-export {
    background: #4caf50;
    border: none;
    color: #fff;
    padding: 8px 16px;
    border-radius: 6px;
    cursor: pointer;
}

.editor-layout {
    flex: 1;
    display: flex;
    overflow: hidden;
}

.nodes-panel {
    width: 320px;
    background: #252525;
    border-right: 1px solid #333;
    padding: 16px;
    overflow-y: auto;
}

.panel-section {
    margin-bottom: 24px;
}

.panel-section h4 {
    margin: 0 0 12px 0;
    color: #888;
    font-size: 12px;
    text-transform: uppercase;
}

/* 节点搜索 */
.node-search {
    position: relative;
    margin-bottom: 12px;
}

.search-input {
    width: 100%;
    padding: 8px 30px 8px 10px;
    background: #333;
    border: 1px solid #444;
    border-radius: 6px;
    color: #fff;
    font-size: 12px;
    box-sizing: border-box;
}

.search-input:focus {
    outline: none;
    border-color: #4caf50;
}

.search-input::placeholder {
    color: #666;
}

.btn-clear-search {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: #888;
    cursor: pointer;
    font-size: 16px;
    padding: 0;
    line-height: 1;
}

.btn-clear-search:hover {
    color: #fff;
}

.normal-node-wrapper {
    position: relative;
    margin-bottom: 12px;
}

.node-panel-wrapper {
    position: relative;
}

.node-panel-wrapper .btn-locate-node {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 10;
}

.node-actions {
    position: absolute;
    top: -8px;
    right: -8px;
    display: flex;
    gap: 4px;
    z-index: 10;
}

.btn-locate-node {
    width: 24px;
    height: 24px;
    background: #2196f3;
    border: none;
    border-radius: 4px;
    color: #fff;
    cursor: pointer;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
}

.btn-locate-node:hover {
    background: #1976d2;
}

.btn-remove-node {
    position: absolute;
    top: -8px;
    right: -8px;
    width: 24px;
    height: 24px;
    background: #f44336;
    border: none;
    border-radius: 50%;
    color: #fff;
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
}

.canvas-area {
    flex: 1;
    position: relative;
    background: #1e1e1e;
    background-image:
        linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
    background-size: 20px 20px;
    overflow: auto;
    cursor: default;
}

.connections-svg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
}

.connection-path {
    fill: none;
    stroke: #4caf50;
    stroke-width: 2;
    pointer-events: stroke;
    cursor: pointer;
}

.connection-path:hover {
    stroke: #66bb6a;
    stroke-width: 3;
}

.connection-path.temp {
    stroke: #888;
    stroke-dasharray: 5, 5;
    opacity: 0.7;
}

/* 连接操作菜单 */
.connection-menu {
    position: absolute;
    background: #2a2a2a;
    border: 1px solid #4caf50;
    border-radius: 8px;
    padding: 8px;
    z-index: 100;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    min-width: 120px;
}

.connection-menu-info {
    text-align: center;
    color: #4caf50;
    font-weight: bold;
    margin-bottom: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #444;
}

.connection-menu-actions {
    display: flex;
    gap: 8px;
    justify-content: center;
}

.connection-menu-actions button {
    padding: 4px 8px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
}

.connection-menu-actions .btn-edit {
    background: #2196f3;
    color: white;
}

.connection-menu-actions .btn-edit:hover {
    background: #1976d2;
}

.connection-menu-actions .btn-delete {
    background: #f44336;
    color: white;
}

.connection-menu-actions .btn-delete:hover {
    background: #d32f2f;
}

.btn-close-menu {
    position: absolute;
    top: -8px;
    right: -8px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #666;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
}

.btn-close-menu:hover {
    background: #888;
}

.canvas-node {
    position: absolute;
    width: 140px;
    background: #2a2a2a;
    border-radius: 12px;
    padding: 16px;
    color: #fff;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    z-index: 10;
    cursor: move;
    user-select: none;
}

.canvas-node.input {
    border: 2px solid #4caf50;
}

.canvas-node.output {
    border: 2px solid #ff9800;
}

.canvas-node.normal {
    border: 2px solid #2196f3;
}

.node-content {
    text-align: center;
}

.node-icon {
    font-size: 24px;
    text-align: center;
    margin-bottom: 8px;
}

.node-info {
    text-align: center;
}

.node-type {
    font-size: 11px;
    color: #888;
    text-transform: uppercase;
}

.node-name {
    font-size: 14px;
    font-weight: 500;
    margin: 4px 0;
    cursor: pointer;
    padding: 2px 4px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
}

.node-name:hover {
    background: #333;
}

.btn-edit-enterprise {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 12px;
    opacity: 0.6;
    padding: 2px;
}

.btn-edit-enterprise:hover {
    opacity: 1;
}

.node-amount {
    font-size: 16px;
    color: #4caf50;
    font-weight: bold;
    cursor: pointer;
    padding: 2px 4px;
    border-radius: 4px;
}

.node-amount:hover {
    background: #333;
}

.output-node .node-amount {
    color: #ff9800;
}

/* 可编辑输入框 */
.edit-input {
    width: 100%;
    background: #333;
    border: 1px solid #4caf50;
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 14px;
    text-align: center;
}

.edit-input.amount-input {
    color: #4caf50;
    font-weight: bold;
}

/* 端口 */
.port {
    position: absolute;
    display: flex;
    align-items: center;
    cursor: pointer;
    z-index: 20;
}

.port.input-port {
    left: -60px;
    top: 50%;
    transform: translateY(-50%);
}

.port.output-port {
    right: -60px;
    top: 50%;
    transform: translateY(-50%);
}

.port-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #4caf50;
    border: 2px solid #fff;
    transition: all 0.2s;
}

.port.output-port .port-dot {
    background: #2196f3;
}

.port:hover .port-dot {
    transform: scale(1.3);
    box-shadow: 0 0 8px rgba(76, 175, 80, 0.6);
}

.port-label {
    font-size: 10px;
    color: #888;
    margin: 0 4px;
}

/* 连接点列表 */
.output-ports-list {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: #252525;
    border-radius: 8px;
    padding: 8px;
    margin-top: 8px;
    z-index: 15;
}

.output-ports-list {
    right: auto;
    left: 100%;
    margin-left: 8px;
    top: 50%;
    transform: translateY(-50%);
}

.port-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px;
    background: #333;
    border-radius: 4px;
    margin-bottom: 4px;
    font-size: 11px;
}

.port-item:last-child {
    margin-bottom: 0;
}

.port-name {
    color: #aaa;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.port-amount {
    color: #4caf50;
    margin-left: 8px;
}

.btn-remove-port {
    width: 16px;
    height: 16px;
    background: #f44336;
    border: none;
    border-radius: 50%;
    color: #fff;
    cursor: pointer;
    font-size: 12px;
    line-height: 1;
    margin-left: 4px;
    opacity: 0;
    transition: opacity 0.2s;
}

.port-item:hover .btn-remove-port {
    opacity: 1;
}

.canvas-hint {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: #555;
    font-size: 14px;
    text-align: center;
    line-height: 1.8;
}

/* Modal */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal {
    background: #2a2a2a;
    border-radius: 12px;
    width: 90%;
    max-width: 600px;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid #444;
}

.modal-header h3 {
    margin: 0;
    color: #fff;
}

.btn-close {
    background: none;
    border: none;
    font-size: 24px;
    color: #888;
    cursor: pointer;
}

.modal-body {
    padding: 20px;
    flex: 1;
    overflow: auto;
}

.json-output {
    width: 100%;
    height: 300px;
    background: #1a1a1a;
    border: 1px solid #444;
    color: #aaa;
    padding: 12px;
    border-radius: 6px;
    font-family: monospace;
    font-size: 12px;
    resize: none;
}

.modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid #444;
}

.btn-secondary {
    padding: 10px 20px;
    background: #444;
    color: #fff;
    border: none;
    border-radius: 6px;
    cursor: pointer;
}

.btn-secondary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.btn-primary {
    padding: 10px 20px;
    background: #4caf50;
    color: #fff;
    border: none;
    border-radius: 6px;
    cursor: pointer;
}

.btn-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.connect-modal {
    width: 400px;
}

.enterprise-modal {
    width: 450px;
}

.enterprise-list {
    max-height: 300px;
    overflow-y: auto;
}

.enterprise-item {
    padding: 12px;
    border: 1px solid #444;
    border-radius: 8px;
    margin-bottom: 8px;
    cursor: pointer;
    transition: all 0.2s;
}

.enterprise-item:hover {
    background: #333;
    border-color: #4caf50;
}

.enterprise-item.selected {
    background: #2e4a3a;
    border-color: #4caf50;
}

.enterprise-item .ent-name {
    font-weight: 500;
    color: #fff;
    margin-bottom: 4px;
}

.enterprise-item .ent-code {
    font-size: 12px;
    color: #888;
}

.no-enterprise {
    text-align: center;
    color: #888;
    padding: 20px;
}

.connection-info {
    background: #333;
    padding: 12px;
    border-radius: 8px;
    margin-bottom: 16px;
    color: #aaa;
}

.connection-info strong {
    color: #4caf50;
}

.form-group {
    margin-bottom: 16px;
}

.form-group label {
    display: block;
    margin-bottom: 8px;
    color: #aaa;
    font-size: 13px;
}

.form-input {
    width: 100%;
    padding: 10px 12px;
    background: #333;
    border: 1px solid #444;
    color: #fff;
    border-radius: 6px;
    font-size: 14px;
}

.form-input:focus {
    outline: none;
    border-color: #4caf50;
}

.form-hint {
    font-size: 12px;
    color: #888;
    margin-top: 8px;
}

.warning-text {
    color: #ff9800;
    margin-top: 8px;
    font-weight: 500;
}
</style>
