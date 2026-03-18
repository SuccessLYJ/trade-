import type { Enterprise, TransactionRecord } from '../types/node';

const DB_KEY = 'trade_tool_enterprises';
const TX_KEY = 'trade_tool_transactions';

// 初始化数据
function initData() {
  const data = localStorage.getItem(DB_KEY);
  if (!data) {
    // 插入示例数据
    const now = new Date().toISOString();
    const enterprises = [
      { id: 'ent-001', name: '阿里巴巴', code: 'ALIBABA', status: 'active', createdAt: now, updatedAt: now },
      { id: 'ent-002', name: '腾讯', code: 'TENCENT', status: 'active', createdAt: now, updatedAt: now },
      { id: 'ent-003', name: '字节跳动', code: 'BYTEDANCE', status: 'active', createdAt: now, updatedAt: now },
      { id: 'ent-004', name: '京东', code: 'JD', status: 'active', createdAt: now, updatedAt: now },
      { id: 'ent-005', name: '美团', code: 'MEITUAN', status: 'active', createdAt: now, updatedAt: now },
    ];
    localStorage.setItem(DB_KEY, JSON.stringify(enterprises));
    return enterprises;
  }
  return JSON.parse(data);
}

export async function initDatabase(): Promise<void> {
  // 确保数据存在
  initData();
}

// 企业 CRUD
export function getAllEnterprises(): Enterprise[] {
  const data = localStorage.getItem(DB_KEY);
  if (!data) return [];
  const enterprises: Enterprise[] = JSON.parse(data);
  return enterprises.filter(e => e.status === 'active');
}

export function getEnterpriseById(id: string): Enterprise | null {
  const data = localStorage.getItem(DB_KEY);
  if (!data) return null;
  const enterprises: Enterprise[] = JSON.parse(data);
  return enterprises.find(e => e.id === id) || null;
}

export function createEnterprise(enterprise: Omit<Enterprise, 'createdAt' | 'updatedAt'>): Enterprise {
  const now = new Date().toISOString();
  const newEnt: Enterprise = {
    ...enterprise,
    createdAt: now,
    updatedAt: now,
  };

  const data = localStorage.getItem(DB_KEY);
  const enterprises: Enterprise[] = data ? JSON.parse(data) : [];
  enterprises.push(newEnt);
  localStorage.setItem(DB_KEY, JSON.stringify(enterprises));

  return newEnt;
}

export function updateEnterprise(id: string, data: Partial<Enterprise>): boolean {
  const stored = localStorage.getItem(DB_KEY);
  if (!stored) return false;

  const enterprises: Enterprise[] = JSON.parse(stored);
  const index = enterprises.findIndex(e => e.id === id);
  if (index === -1) return false;

  enterprises[index] = {
    ...enterprises[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(DB_KEY, JSON.stringify(enterprises));
  return true;
}

export function deleteEnterprise(id: string): boolean {
  const stored = localStorage.getItem(DB_KEY);
  if (!stored) return false;

  const enterprises: Enterprise[] = JSON.parse(stored);
  const index = enterprises.findIndex(e => e.id === id);
  if (index === -1) return false;

  enterprises[index].status = 'inactive';
  localStorage.setItem(DB_KEY, JSON.stringify(enterprises));
  return true;
}

// 交易记录 CRUD
export function getAllTransactionRecords(): TransactionRecord[] {
  const data = localStorage.getItem(TX_KEY);
  if (!data) return [];
  return JSON.parse(data);
}

export function createTransactionRecord(record: Omit<TransactionRecord, 'createdAt'>): TransactionRecord {
  const now = new Date().toISOString();
  const newRecord: TransactionRecord = {
    ...record,
    createdAt: now,
  };

  const data = localStorage.getItem(TX_KEY);
  const records: TransactionRecord[] = data ? JSON.parse(data) : [];
  records.push(newRecord);
  localStorage.setItem(TX_KEY, JSON.stringify(records));

  return newRecord;
}

export function deleteTransactionRecord(id: string): boolean {
  const stored = localStorage.getItem(TX_KEY);
  if (!stored) return false;

  let records: TransactionRecord[] = JSON.parse(stored);
  records = records.filter(r => r.id !== id);
  localStorage.setItem(TX_KEY, JSON.stringify(records));
  return true;
}
