"use client";

import type { CanvasNodeType } from "@larpius/contracts";
import { addEdge, Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, useUpdateNodeInternals, type Connection, type NodeTypes } from "@xyflow/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { NODE_OUTPUT_TYPES } from "@/features/canvas/canvas-constants";
import { isConnectionValid } from "@/features/canvas/connection-rules";
import { INITIAL_EDGES, INITIAL_NODES } from "@/features/canvas/seed-canvas";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { CanvasShell } from "./canvas-shell";
import { CanvasToolbar } from "./canvas-toolbar";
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
  const [message, setMessage] = useState("Drag a connection between compatible handles");
  const updateNodeInternals = useUpdateNodeInternals();

  useEffect(() => {
    const frame = requestAnimationFrame(() => updateNodeInternals(INITIAL_NODES.map((node) => node.id)));
    return () => cancelAnimationFrame(frame);
  }, [updateNodeInternals]);

  const validate = useCallback((connection: Connection | CreativeEdge) => isConnectionValid(connection, nodes, edges), [nodes, edges]);
  const onConnect = useCallback((connection: Connection) => {
    if (!isConnectionValid(connection, nodes, edges)) { setMessage("That connection would be incompatible, duplicated, or cyclic"); return; }
    const source = nodes.find((node) => node.id === connection.source);
    const dataType = source ? NODE_OUTPUT_TYPES[source.data.nodeType] : undefined;
    setEdges((current) => addEdge({ ...connection, id: createCanvasId(), type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: dataType ?? "text" } }, current));
    setMessage("Connection added");
  }, [edges, nodes, setEdges]);

  const addNode = useCallback((nodeType: CanvasNodeType) => {
    const count = nodes.filter((node) => node.data.nodeType === nodeType).length + 1;
    const id = createCanvasId();
    const node: CreativeNode = { id, type: nodeType, position: { x: 280 + count * 28, y: 150 + count * 34 }, initialWidth: nodeType === "group" ? 340 : 250, initialHeight: nodeType === "group" ? 260 : nodeType === "image" ? 172 : 135, data: { nodeType, title: `New ${nodeType} ${count}`, status: nodeType === "group" ? undefined : "idle", text: nodeType === "text" ? "Double-click editing arrives in the next chunk." : undefined, prompt: nodeType === "image" ? "Ready for a creative prompt" : undefined, filename: nodeType === "file" ? "Drop a file here soon" : undefined }, ...(nodeType === "group" ? { style: { width: 340, height: 260 } } : {}) };
    setNodes((current) => [...current, node]);
    setMessage(`${nodeType} node added`);
  }, [nodes, setNodes]);

  const minimapColor = useMemo(() => (node: CreativeNode) => ({ file: "#d9a63b", text: "#5e80bd", image: "#df765e", group: "#d9d2c3" })[node.data.nodeType], []);

  return <CanvasShell>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} isValidConnection={validate} fitView fitViewOptions={{ padding: 0.16 }} minZoom={0.35} maxZoom={1.8} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background variant={BackgroundVariant.Dots} gap={23} size={1.25} color="#b9b1a2" />
      <Controls position="bottom-left" showInteractive={false} />
      <MiniMap position="bottom-right" pannable zoomable nodeColor={minimapColor} maskColor="rgba(244,240,231,.72)" />
    </ReactFlow>
    <CanvasToolbar onAdd={addNode} />
    <div className="canvas-note" role="status"><span>✦</span>{message}</div>
  </CanvasShell>;
}

export function CreativeCanvas() {
  return <ReactFlowProvider><CanvasWorkspace /></ReactFlowProvider>;
}
