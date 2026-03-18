import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Enterprise, TransactionRecord, TransactionFormData, AnyNodeData, Connection } from '../types/node';
import * as db from '../db/database';

export const useEnterpriseStore = defineStore('enterprise', () => {
  const enterprises = ref<Enterprise[]>([]);
  const loading = ref(false);
  const initialized = ref(false);

  const activeEnterprises = computed(() =>
    enterprises.value.filter(e => e.status === 'active')
  );

  async function initDB() {
    if (initialized.value) return;
    await db.initDatabase();
    initialized.value = true;
  }

  async function loadEnterprises() {
    loading.value = true;
    try {
      await initDB();
      enterprises.value = db.getAllEnterprises();
    } finally {
      loading.value = false;
    }
  }

  async function addEnterprise(data: { name: string; code: string }) {
    await initDB();
    const id = `ent-${Date.now()}`;
    const enterprise = db.createEnterprise({
      id,
      name: data.name,
      code: data.code,
      status: 'active',
    });
    enterprises.value.push(enterprise);
    return enterprise;
  }

  async function updateEnterprise(id: string, data: Partial<Enterprise>) {
    await initDB();
    db.updateEnterprise(id, data);
    const index = enterprises.value.findIndex(e => e.id === id);
    if (index !== -1) {
      enterprises.value[index] = { ...enterprises.value[index], ...data };
    }
  }

  async function removeEnterprise(id: string) {
    await initDB();
    db.deleteEnterprise(id);
    const index = enterprises.value.findIndex(e => e.id === id);
    if (index !== -1) {
      enterprises.value[index].status = 'inactive';
    }
  }

  function getEnterpriseById(id: string) {
    return enterprises.value.find(e => e.id === id);
  }

  return {
    enterprises,
    activeEnterprises,
    loading,
    loadEnterprises,
    addEnterprise,
    updateEnterprise,
    removeEnterprise,
    getEnterpriseById,
  };
});

export const useTransactionStore = defineStore('transaction', () => {
  const records = ref<TransactionRecord[]>([]);
  const currentForm = ref<TransactionFormData>({
    inputEnterprise: null,
    inputAmount: 0,
    outputEnterprise: null,
    outputAmount: 0,
  });

  // 节点数据
  const inputNode = ref<AnyNodeData | null>(null);
  const outputNode = ref<AnyNodeData | null>(null);
  const normalNodes = ref<AnyNodeData[]>([]);
  const connections = ref<Connection[]>([]);
  const initialized = ref(false);

  async function initDB() {
    if (initialized.value) return;
    await db.initDatabase();
    initialized.value = true;
  }

  async function loadRecords() {
    await initDB();
    records.value = db.getAllTransactionRecords();
  }

  async function createRecord(data: TransactionFormData) {
    await initDB();
    if (!data.inputEnterprise || !data.outputEnterprise) return;

    const inputRecord = db.createTransactionRecord({
      id: `tx-${Date.now()}-input`,
      enterpriseId: data.inputEnterprise.id,
      enterpriseName: data.inputEnterprise.name,
      amount: data.inputAmount,
      type: 'input',
    });

    const outputRecord = db.createTransactionRecord({
      id: `tx-${Date.now()}-output`,
      enterpriseId: data.outputEnterprise.id,
      enterpriseName: data.outputEnterprise.name,
      amount: data.outputAmount,
      type: 'output',
    });

    records.value.unshift(inputRecord, outputRecord);

    // 设置当前表单数据
    currentForm.value = data;

    return { inputRecord, outputRecord };
  }

  async function deleteRecord(id: string) {
    await initDB();
    db.deleteTransactionRecord(id);
    records.value = records.value.filter(r => r.id !== id);
  }

  function setInputNode(node: AnyNodeData) {
    inputNode.value = node;
  }

  function updateInputNodePosition(x: number, y: number) {
    if (inputNode.value) {
      (inputNode.value as any).x = x;
      (inputNode.value as any).y = y;
    }
  }

  function setOutputNode(node: AnyNodeData) {
    outputNode.value = node;
  }

  function updateOutputNodePosition(x: number, y: number) {
    if (outputNode.value) {
      (outputNode.value as any).x = x;
      (outputNode.value as any).y = y;
    }
  }

  function addNormalNode(node: AnyNodeData) {
    normalNodes.value.push(node);
  }

  function updateNormalNodePosition(id: string, x: number, y: number) {
    const index = normalNodes.value.findIndex(n => n.id === id);
    if (index !== -1) {
      (normalNodes.value[index] as any).x = x;
      (normalNodes.value[index] as any).y = y;
    }
  }

  function updateNormalNode(id: string, data: Partial<AnyNodeData>) {
    const index = normalNodes.value.findIndex(n => n.id === id);
    if (index !== -1) {
      normalNodes.value[index] = { ...normalNodes.value[index], ...data } as AnyNodeData;
    }
  }

  function removeNormalNode(id: string) {
    normalNodes.value = normalNodes.value.filter(n => n.id !== id);
  }

  function addConnection(conn: Connection) {
    connections.value.push(conn);
  }

  function updateConnection(id: string, amount: number) {
    const conn = connections.value.find(c => c.id === id);
    if (conn) {
      conn.amount = amount;
    }
  }

  function removeConnection(id: string) {
    connections.value = connections.value.filter(c => c.id !== id);
  }

  function getAllNodes() {
    const nodes: AnyNodeData[] = [];
    if (inputNode.value) nodes.push(inputNode.value);
    if (outputNode.value) nodes.push(outputNode.value);
    nodes.push(...normalNodes.value);
    return nodes;
  }

  function clearAll() {
    inputNode.value = null;
    outputNode.value = null;
    normalNodes.value = [];
    connections.value = [];
    currentForm.value = {
      inputEnterprise: null,
      inputAmount: 0,
      outputEnterprise: null,
      outputAmount: 0,
    };
  }

  return {
    records,
    currentForm,
    inputNode,
    outputNode,
    normalNodes,
    connections,
    loadRecords,
    createRecord,
    deleteRecord,
    setInputNode,
    setOutputNode,
    updateInputNodePosition,
    updateOutputNodePosition,
    addNormalNode,
    updateNormalNode,
    updateNormalNodePosition,
    removeNormalNode,
    addConnection,
    updateConnection,
    removeConnection,
    getAllNodes,
    clearAll,
  };
});
