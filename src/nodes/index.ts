import { defineNode, NodeInterface } from "@baklavajs/core";

// 入链节点 - 只有 output，没有 input
export const InputNode = defineNode({
    type: "InputNode",
    title: "入链节点",
    inputs: {},
    outputs: {
        output: () => new NodeInterface("输出", 0),
    },
});

// 出链节点 - 只有 input，没有 output
export const OutputNode = defineNode({
    type: "OutputNode",
    title: "出链节点",
    inputs: {
        input: () => new NodeInterface("输入", 0),
    },
    outputs: {},
});

// 普通节点 - 既有 input 也有 output
export const NormalNode = defineNode({
    type: "NormalNode",
    title: "普通节点",
    inputs: {
        input: () => new NodeInterface("输入", 0),
    },
    outputs: {
        output: () => new NodeInterface("输出", 0),
    },
});
