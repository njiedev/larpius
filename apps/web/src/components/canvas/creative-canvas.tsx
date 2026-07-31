"use client";

import type { CanvasNodeData, CanvasNodeType } from "@larpius/contracts";
import { addEdge, Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useReactFlow, type Connection, type NodeTypes } from "@xyflow/react";
import { useCallback, useMemo, useState } from "react";
import { getNodeOutputType } from "@/features/canvas/canvas-constants";
import { resolveNodeInputs } from "@/features/canvas/context-resolver";
import { createFakeVersion } from "@/features/canvas/fake-generation";
import { isConnectionValid } from "@/features/canvas/connection-rules";
import { INITIAL_EDGES, INITIAL_NODES } from "@/features/canvas/seed-canvas";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { CanvasShell } from "./canvas-shell";
import { CanvasToolbar } from "./canvas-toolbar";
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
  const { fitView } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<CreativeNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CreativeEdge>(INITIAL_EDGES);
  const [message, setMessage] = useState("Drag a connection between compatible handles");
  const [selectedNodeId, setSelectedNodeId] = useState<string>();
  const validate = useCallback((connection: Connection | CreativeEdge) => isConnectionValid(connection, nodes, edges), [nodes, edges]);
  const onConnect = useCallback((connection: Connection) => {
    if (!isConnectionValid(connection, nodes, edges)) { setMessage("That connection would be incompatible, duplicated, or cyclic"); return; }
    const source = nodes.find((node) => node.id === connection.source);
    const dataType = source ? getNodeOutputType(source.data) : undefined;
    setEdges((current) => addEdge({ ...connection, id: createCanvasId(), type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: dataType ?? "text", inputName: connection.targetHandle ?? "input" } }, current));
    setMessage("Connection added");
  }, [edges, nodes, setEdges]);

  const addNode = useCallback((nodeType: CanvasNodeType) => {
    const count = nodes.filter((node) => node.data.nodeType === nodeType).length + 1;
    const id = createCanvasId();
    const node: CreativeNode = { id, type: nodeType, position: { x: 280 + count * 28, y: 150 + count * 34 }, initialWidth: nodeType === "group" ? 340 : 250, initialHeight: nodeType === "group" ? 260 : nodeType === "image" ? 172 : 135, data: { nodeType, role: nodeType === "group" ? "group" : "asset", title: `New ${nodeType} ${count}`, status: nodeType === "group" ? undefined : "idle", text: nodeType === "text" ? "Write the creative brief here." : undefined, prompt: nodeType === "image" ? "Select this node to upload an image." : undefined, filename: nodeType === "file" ? "File asset" : undefined }, ...(nodeType === "group" ? { style: { width: 340, height: 260 } } : {}) };
    setNodes((current) => [...current, node]);
    setMessage(`${nodeType} node added`);
  }, [nodes, setNodes]);

  const buildWorkflow = useCallback(() => {
    if (nodes.some((node) => node.id === "brief-analysis" || node.id === "hero-image")) { setMessage("The agent workflow is already on the canvas"); return; }
    const generatedNodes: CreativeNode[] = [
      { id: "brief-analysis", type: "text", position: { x: 410, y: 100 }, initialWidth: 250, initialHeight: 190, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Analyze creative direction", prompt: "Extract the audience, product promise, mood, and composition guidance.", model: "demo-text-1", status: "idle", versions: [] } },
      { id: "hero-image", type: "image", position: { x: 520, y: 350 }, initialWidth: 250, initialHeight: 235, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Generate hero image", prompt: "Create a polished editorial product photograph using the supplied direction and reference image.", model: "demo-image-1", status: "idle", versions: [] } },
    ];
    const generatedEdges: CreativeEdge[] = [
      { id: "brief-to-analysis", source: "creative-brief", sourceHandle: "output", target: "brief-analysis", targetHandle: "prompt", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "text", inputName: "prompt" } },
      { id: "analysis-to-image", source: "brief-analysis", sourceHandle: "output", target: "hero-image", targetHandle: "prompt", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "text", inputName: "prompt" } },
      { id: "product-to-image", source: "product-shot", sourceHandle: "output", target: "hero-image", targetHandle: "reference-image", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "image", inputName: "reference-image" } },
    ];
    setNodes((current) => [...current, ...generatedNodes]);
    setEdges((current) => [...current, ...generatedEdges]);
    setSelectedNodeId("brief-analysis");
    setMessage("Agent created and connected two generative steps");
    requestAnimationFrame(() => void fitView({ padding: 0.22, duration: 350 }));
  }, [fitView, nodes, setEdges, setNodes]);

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
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeClick={(_, node) => setSelectedNodeId(node.id)} onPaneClick={() => setSelectedNodeId(undefined)} isValidConnection={validate} fitView fitViewOptions={{ padding: 0.16 }} minZoom={0.35} maxZoom={1.8} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background variant={BackgroundVariant.Dots} gap={23} size={1.25} color="#b9b1a2" />
      <Controls position="bottom-left" showInteractive={false} />
      <MiniMap position="bottom-right" pannable zoomable nodeColor={minimapColor} maskColor="rgba(244,240,231,.72)" />
    </ReactFlow>
    <CanvasToolbar onAdd={addNode} onBuildWorkflow={buildWorkflow} />
    <NodeInspector node={selectedNode} inputs={resolvedInputs} onChange={updateSelectedNode} onRun={runSelectedNode} onSelectVersion={selectVersion} />
    <div className="canvas-note" role="status"><span>✦</span>{message}</div>
  </CanvasShell>;
}

export function CreativeCanvas() {
  return <ReactFlowProvider><CanvasWorkspace /></ReactFlowProvider>;
}
