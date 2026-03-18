// 节点类型定义

export type NodeType = 'input' | 'output' | 'normal';

export interface Enterprise {
  id: string;
  name: string;
  code: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRecord {
  id: string;
  enterpriseId: string;
  enterpriseName: string;
  amount: number;
  type: 'input' | 'output';
  createdAt: string;
}

// 节点端口
export interface PortConnection {
  id: string;
  nodeId: string;
  nodeName: string;
  amount: number;
}

// 节点数据
export interface InputNodeData {
  type: 'input';
  id: string;
  enterpriseId: string;
  enterpriseName: string;
  amount: number;
  retainedAmount: number;
  outputs: PortConnection[];
  // 坐标位置
  x?: number;
  y?: number;
}

export interface OutputNodeData {
  type: 'output';
  id: string;
  enterpriseId: string;
  enterpriseName: string;
  amount: number;
  inputs: PortConnection[];
  // 坐标位置
  x?: number;
  y?: number;
}

export interface NormalNodeData {
  type: 'normal';
  id: string;
  enterpriseId?: string;
  enterpriseName?: string;
  amount: number;
  retainedAmount: number;
  inputs: PortConnection[];
  outputs: PortConnection[];
  // 坐标位置
  x?: number;
  y?: number;
}

export type AnyNodeData = InputNodeData | OutputNodeData | NormalNodeData;

// 连接关系
export interface Connection {
  id: string;
  fromNodeId: string;
  fromNodeName: string;
  toNodeId: string;
  toNodeName: string;
  amount: number;
  // 渲染坐标（可选）
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

// 交易图数据
export interface TransactionGraph {
  version: string;
  createdAt: string;
  inputNode: InputNodeData;
  outputNode: OutputNodeData;
  normalNodes: NormalNodeData[];
  connections: Connection[];
  validation: {
    isValid: boolean;
    errors: string[];
  };
}

// 表单数据
export interface TransactionFormData {
  inputEnterprise: Enterprise | null;
  inputAmount: number;
  outputEnterprise: Enterprise | null;
  outputAmount: number;
}
