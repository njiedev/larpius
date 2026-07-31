"use client";

import type { CanvasNodeData } from "@larpius/contracts";
import { addEdge, Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, type Connection, type NodeTypes } from "@xyflow/react";
import { useCallback, useMemo, useState } from "react";
import { getNodeOutputType } from "@/features/canvas/canvas-constants";
import { resolveNodeInputs } from "@/features/canvas/context-resolver";
import { createFakeVersion } from "@/features/canvas/fake-generation";
import { isConnectionValid } from "@/features/canvas/connection-rules";
import { INITIAL_EDGES, INITIAL_NODES } from "@/features/canvas/seed-canvas";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { CanvasShell } from "./canvas-shell";
import { CanvasToolbar, type CanvasAddKind } from "./canvas-toolbar";
import { NodeInspector } from "./node-inspector";
import { DataFlowEdge } from "./edges/data-flow-edge";
import { FileNode } from "./nodes/file-node";
import { GroupNode } from "./nodes/group-node";
import { ImageNode } from "./nodes/image-node";
import { TextNode } from "./nodes/text-node";
import "./creative-canvas.css";

const nodeTypes: NodeTypes = { file: FileNode, text: TextNode, image: ImageNode, group: GroupNode };
const edgeTypes = { dataFlow: DataFlowEdge };
const createCanvasId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function CanvasWorkspace() {
  const [nodes, setNodes, onNodesChange] = useNodesState<CreativeNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CreativeEdge>(INITIAL_EDGES);
  const [message, setMessage] = useState("Add nodes, then drag an output into a named input");
  const [selectedNodeId, setSelectedNodeId] = useState<string>();
  const validate = useCallback((connection: Connection | CreativeEdge) => isConnectionValid(connection, nodes, edges), [nodes, edges]);
  const onConnect = useCallback((connection: Connection) => {
    if (!isConnectionValid(connection, nodes, edges)) { setMessage("That connection would be incompatible, duplicated, or cyclic"); return; }
    const source = nodes.find((node) => node.id === connection.source);
    const dataType = source ? getNodeOutputType(source.data) : undefined;
    setEdges((current) => addEdge({ ...connection, id: createCanvasId(), type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: dataType ?? "text", inputName: connection.targetHandle ?? "input" } }, current));
    setMessage("Connection added");
  }, [edges, nodes, setEdges]);

  const addNode = useCallback((kind: CanvasAddKind) => {
    const isGeneration = kind.endsWith("generation");
    const nodeType = kind.startsWith("text") ? "text" : "image";
    const generationKind = isGeneration ? nodeType : undefined;
    const count = nodes.filter((node) => node.data.role === (isGeneration ? "generation" : "asset") && node.data.nodeType === nodeType).length + 1;
    const columnCount = nodes.filter((node) => node.data.role === (isGeneration ? "generation" : "asset")).length;
    const id = createCanvasId();
    const title = isGeneration ? `${nodeType === "text" ? "Text" : "Image"} generation ${count}` : nodeType === "text" ? `Creative brief ${count}` : `Image asset ${count}`;
    const node: CreativeNode = {
      id,
      type: nodeType,
      position: { x: isGeneration ? 520 : 100, y: 130 + columnCount * 260 },
      initialWidth: 250,
      initialHeight: isGeneration ? (nodeType === "image" ? 235 : 190) : (nodeType === "image" ? 189 : 141),
      data: {
        nodeType,
        role: isGeneration ? "generation" : "asset",
        generationKind,
        title,
        status: "idle",
        text: !isGeneration && nodeType === "text" ? "Write your creative brief here." : undefined,
        prompt: isGeneration ? (nodeType === "text" ? "Analyze the connected creative brief." : "Create an image from the connected prompt and reference.") : nodeType === "image" ? "Select this node to upload an image." : undefined,
        model: isGeneration ? (nodeType === "text" ? "demo-text-1" : "demo-image-1") : undefined,
        versions: isGeneration ? [] : undefined,
      },
    };
    setNodes((current) => [...current, node]);
    setSelectedNodeId(id);
    setMessage(`${title} added — select it to edit`);
  }, [nodes, setNodes]);

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const resolvedInputs = selectedNode ? resolveNodeInputs(selectedNode.id, nodes, edges) : [];
  const updateSelectedNode = useCallback((patch: Partial<CanvasNodeData>) => {
    if (!selectedNodeId) return;
    setNodes((current) => current.map((node) => node.id === selectedNodeId ? { ...node, data: { ...node.data, ...patch } } : node));
  }, [selectedNodeId, setNodes]);
  const runSelectedNode = useCallback(() => {
    if (!selectedNode?.data.generationKind) return;
    const version = createFakeVersion(selectedNode.data.generationKind, selectedNode.data.prompt ?? "", resolveNodeInputs(selectedNode.id, nodes, edges), new Date().toISOString());
    setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, status: "finished", versions: [...(node.data.versions ?? []), version], activeVersionId: version.id } } : node));
    setMessage(`${selectedNode.data.title} created ${version.id}`);
  }, [edges, nodes, selectedNode, setNodes]);
  const selectVersion = useCallback((versionId: string) => updateSelectedNode({ activeVersionId: versionId }), [updateSelectedNode]);

  const minimapColor = useMemo(() => (node: CreativeNode) => ({ file: "#d9a63b", text: "#5e80bd", image: "#df765e", group: "#d9d2c3" })[node.data.nodeType], []);

  return <CanvasShell>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onConnectStart={(_, params) => setMessage(params.handleType === "source" ? "Now drag to a compatible named input" : "Now drag to an upstream output")} onConnectEnd={() => setMessage("Drag between an output and a compatible named input")} onNodeClick={(_, node) => setSelectedNodeId(node.id)} onPaneClick={() => setSelectedNodeId(undefined)} isValidConnection={validate} connectionRadius={48} fitView fitViewOptions={{ padding: 0.16 }} minZoom={0.35} maxZoom={1.8} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background variant={BackgroundVariant.Dots} gap={23} size={1.25} color="#b9b1a2" />
      <Controls position="bottom-left" showInteractive={false} />
      <MiniMap position="bottom-right" pannable zoomable nodeColor={minimapColor} maskColor="rgba(244,240,231,.72)" />
    </ReactFlow>
    <CanvasToolbar onAdd={addNode} />
    <NodeInspector node={selectedNode} inputs={resolvedInputs} onChange={updateSelectedNode} onRun={runSelectedNode} onSelectVersion={selectVersion} />
    <div className="canvas-note" role="status"><span>✦</span>{message}</div>
  </CanvasShell>;
}

export function CreativeCanvas() {
  return <ReactFlowProvider><CanvasWorkspace /></ReactFlowProvider>;
}
