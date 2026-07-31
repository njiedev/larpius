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
import { CanvasActionsContext } from "./canvas-actions";
import { CanvasChat, type ChatBrief } from "./canvas-chat";
import { CanvasToolbar, type CanvasAddKind } from "./canvas-toolbar";
import { DataFlowEdge } from "./edges/data-flow-edge";
import { FileNode } from "./nodes/file-node";
import { GroupNode } from "./nodes/group-node";
import { ImageNode } from "./nodes/image-node";
import { TextNode } from "./nodes/text-node";
import { VideoNode } from "./nodes/video-node";
import { AudioNode } from "./nodes/audio-node";
import "./creative-canvas.css";

const nodeTypes: NodeTypes = { file: FileNode, text: TextNode, image: ImageNode, video: VideoNode, audio: AudioNode, group: GroupNode };
const edgeTypes = { dataFlow: DataFlowEdge };
const createCanvasId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function CanvasWorkspace() {
  const [nodes, setNodes, onNodesChange] = useNodesState<CreativeNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CreativeEdge>(INITIAL_EDGES);
  const [started, setStarted] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [message, setMessage] = useState("Add nodes, then drag an output into a named input");
  const validate = useCallback((connection: Connection | CreativeEdge) => isConnectionValid(connection, nodes, edges), [nodes, edges]);
  const onConnect = useCallback((connection: Connection) => {
    if (!isConnectionValid(connection, nodes, edges)) { setMessage("That connection would be incompatible, duplicated, or cyclic"); return; }
    const source = nodes.find((node) => node.id === connection.source);
    const dataType = source ? getNodeOutputType(source.data, connection.sourceHandle) : undefined;
    setEdges((current) => addEdge({ ...connection, id: createCanvasId(), type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: dataType ?? "text", inputName: connection.targetHandle ?? "input" } }, current));
    setMessage("Connection added");
  }, [edges, nodes, setEdges]);

  const addNode = useCallback((kind: CanvasAddKind) => {
    const nodeType = kind;
    const count = nodes.filter((node) => node.data.nodeType === nodeType).length + 1;
    const id = createCanvasId();
    const title = `${nodeType[0]?.toUpperCase()}${nodeType.slice(1)} object ${count}`;
    const node: CreativeNode = {
      id,
      type: nodeType,
      position: { x: 360 + nodes.length * 50, y: 140 + nodes.length * 80 },
      initialWidth: 310,
      initialHeight: nodeType === "video" ? 480 : nodeType === "image" ? 430 : 360,
      data: {
        nodeType,
        role: "generation",
        generationKind: nodeType,
        title,
        status: "idle",
        prompt: `Create ${nodeType} using the connected context.`,
        model: `demo-${nodeType}-1`,
        versions: [],
      },
    };
    setNodes((current) => [...current, node]);
    setMessage(`${title} added`);
  }, [nodes, setNodes]);

  const inputsFor = useCallback((nodeId: string) => resolveNodeInputs(nodeId, nodes, edges), [edges, nodes]);
  const updateNode = useCallback((nodeId: string, patch: Partial<CanvasNodeData>) => {
    setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node));
  }, [setNodes]);
  const runNode = useCallback((nodeId: string) => {
    const selectedNode = nodes.find((node) => node.id === nodeId);
    if (!selectedNode?.data.generationKind) return;
    const version = createFakeVersion(selectedNode.data.generationKind, selectedNode.data.prompt ?? "", resolveNodeInputs(nodeId, nodes, edges), new Date().toISOString());
    setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, status: "finished", versions: [...(node.data.versions ?? []), version], activeVersionId: version.id } } : node));
    setMessage(`${selectedNode.data.title} generated a new output`);
  }, [edges, nodes, setNodes]);

  const planWorkflow = useCallback((brief: ChatBrief) => {
    const wantsVideo = /\b(video|motion|animate|film)\b/i.test(brief.prompt);
    const wantsAudio = /\b(audio|voice|music|sound|spoken)\b/i.test(brief.prompt);
    const textId = createCanvasId();
    const imageId = createCanvasId();
    const videoId = wantsVideo ? createCanvasId() : undefined;
    const audioId = wantsAudio ? createCanvasId() : undefined;
    const attachmentId = brief.image ? createCanvasId() : undefined;
    const plannedNodes: CreativeNode[] = [
      { id: textId, type: "text", position: { x: 360, y: 160 }, initialWidth: 310, initialHeight: 360, data: { nodeType: "text", role: "generation", generationKind: "text", title: "Creative direction", status: "idle", prompt: `Turn this request into a focused creative direction: ${brief.prompt}`, model: "demo-text-1", versions: [] } },
      { id: imageId, type: "image", position: { x: 720, y: 160 }, initialWidth: 310, initialHeight: 430, data: { nodeType: "image", role: "generation", generationKind: "image", title: wantsVideo ? "Key frame" : "Final image", status: "idle", prompt: `Create the requested image: ${brief.prompt}`, model: "demo-image-1", versions: [] } },
    ];
    if (videoId) plannedNodes.push({ id: videoId, type: "video", position: { x: 720, y: 650 }, initialWidth: 310, initialHeight: 480, data: { nodeType: "video", role: "generation", generationKind: "video", title: "Final video", status: "idle", prompt: `Create the requested video: ${brief.prompt}`, model: "demo-video-1", versions: [] } });
    if (audioId) plannedNodes.push({ id: audioId, type: "audio", position: { x: 360, y: 650 }, initialWidth: 310, initialHeight: 360, data: { nodeType: "audio", role: "generation", generationKind: "audio", title: "Audio track", status: "idle", prompt: `Create supporting audio: ${brief.prompt}`, model: "demo-audio-1", versions: [] } });
    if (brief.image && attachmentId) plannedNodes.unshift({ id: attachmentId, type: "image", position: { x: 1080, y: 160 }, initialWidth: 310, initialHeight: 430, data: { nodeType: "image", role: "generation", generationKind: "image", title: "Product reference", status: "finished", prompt: "Create a variation of this uploaded reference image.", model: "demo-image-1", previewUrl: brief.image.dataUrl, filename: brief.image.name, versions: [] } });
    const plannedEdges: CreativeEdge[] = [
      { id: createCanvasId(), source: textId, sourceHandle: "text", target: imageId, targetHandle: "text", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "text", inputName: "text" } },
    ];
    if (attachmentId) plannedEdges.push({ id: createCanvasId(), source: attachmentId, sourceHandle: "image", target: imageId, targetHandle: "image", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "image", inputName: "image" } });
    if (audioId) plannedEdges.push({ id: createCanvasId(), source: textId, sourceHandle: "text", target: audioId, targetHandle: "text", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "text", inputName: "text" } });
    if (videoId) {
      plannedEdges.push(
        { id: createCanvasId(), source: textId, sourceHandle: "text", target: videoId, targetHandle: "text", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "text", inputName: "text" } },
        { id: createCanvasId(), source: imageId, sourceHandle: "image", target: videoId, targetHandle: "starting-frame", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "image", inputName: "starting-frame" } },
      );
      if (audioId) plannedEdges.push({ id: createCanvasId(), source: audioId, sourceHandle: "audio", target: videoId, targetHandle: "audio", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "audio", inputName: "audio" } });
      if (attachmentId) plannedEdges.push({ id: createCanvasId(), source: attachmentId, sourceHandle: "image", target: videoId, targetHandle: "reference-image", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "image", inputName: "reference-image" } });
    }
    setNodes(plannedNodes);
    setEdges(plannedEdges);
    setNotes(["I’ll first turn your request into a focused creative direction.", wantsVideo ? "I’ll create a key frame, then use it to generate the final video." : "Then I’ll use that direction to create the final image.", ...(wantsAudio ? ["I’ll create a supporting audio track from the same direction."] : []), ...(brief.image ? ["I’ll keep your uploaded image connected as visual reference."] : [])]);
    setStarted(true);
    setMessage("Plan ready — review each prompt, then generate the cards in order");
  }, [setEdges, setNodes]);

  const minimapColor = useMemo(() => (node: CreativeNode) => ({ file: "#d9a63b", text: "#22c7c9", image: "#f28b39", video: "#8b6de9", audio: "#ec3f92", group: "#d9d2c3" })[node.data.nodeType], []);

  if (!started) return <CanvasChat onSubmit={planWorkflow} />;

  return <CanvasShell>
    <CanvasActionsContext.Provider value={{ inputsFor, updateNode, runNode }}>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onConnectStart={(_, params) => setMessage(params.handleType === "source" ? "Now drag to a compatible named input" : "Now drag to an upstream output")} onConnectEnd={() => setMessage("Drag between an output and a compatible named input")} isValidConnection={validate} connectionRadius={48} defaultViewport={{ x: 40, y: 0, zoom: 0.85 }} minZoom={0.3} maxZoom={1.8} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background variant={BackgroundVariant.Dots} gap={23} size={1.25} color="#b9b1a2" />
      <Controls position="bottom-left" showInteractive={false} />
      <MiniMap position="bottom-right" pannable zoomable nodeColor={minimapColor} maskColor="rgba(244,240,231,.72)" />
    </ReactFlow>
    </CanvasActionsContext.Provider>
    <CanvasToolbar onAdd={addNode} />
    <CanvasChat compact notes={notes} onSubmit={planWorkflow} />
    <div className="canvas-note" role="status"><span>✦</span>{message}</div>
  </CanvasShell>;
}

export function CreativeCanvas() {
  return <ReactFlowProvider><CanvasWorkspace /></ReactFlowProvider>;
}
