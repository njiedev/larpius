"use client";

import type { CanvasNodeData, ClarificationRequest, WorkflowPlan, WorkflowRunSnapshot } from "@larpius/contracts";
import { addEdge, Background, BackgroundVariant, Controls, MarkerType, MiniMap, ReactFlow, ReactFlowProvider, useEdgesState, useNodesState, type Connection, type NodeTypes } from "@xyflow/react";
import { useCallback, useMemo, useRef, useState } from "react";
import { getNodeOutputType } from "@/features/canvas/canvas-constants";
import { resolveNodeInputs } from "@/features/canvas/context-resolver";
import { isConnectionValid } from "@/features/canvas/connection-rules";
import { parseClarificationRequest } from "@/features/planner/clarification";
import { parseWorkflowPlan } from "@/features/planner/workflow-plan";
import { applyWorkflowRevision, currentWorkflowPlan } from "@/features/planner/workflow-revision";
import { INITIAL_EDGES, INITIAL_NODES } from "@/features/canvas/seed-canvas";
import { createWorkflowGroupLayout } from "@/features/canvas/workflow-group-layout";
import { applyWorkflowRunSnapshot, cancelWorkflowRun, createNodeWorkflowRunRequest, createWorkflowRunRequest, getWorkflowRun, startWorkflowRun, uploadImageAsset } from "@/features/canvas/workflow-runs";
import type { CreativeEdge, CreativeNode } from "@/features/canvas/canvas-types";
import { CanvasShell } from "./canvas-shell";
import { CanvasActionsContext } from "./canvas-actions";
import { CanvasChat, type ChatBrief } from "./canvas-chat";
import { CanvasInspector, type RunInspection } from "./canvas-inspector";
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
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function CanvasWorkspace() {
  const [nodes, setNodes, onNodesChange] = useNodesState<CreativeNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CreativeEdge>(INITIAL_EDGES);
  const [started, setStarted] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [notes, setNotes] = useState<string[]>([]);
  const [message, setMessage] = useState("Add nodes, then drag an output into a named input");
  const [inspector, setInspector] = useState<{ mode: "versions"; nodeId: string } | { mode: "run" }>();
  const [latestRun, setLatestRun] = useState<RunInspection>();
  const runningGroups = useRef(new Set<string>());
  const groupRunIds = useRef(new Map<string, string>());
  const cancelledGroups = useRef(new Set<string>());
  const runningNodes = useRef(new Set<string>());
  const nodeRunIds = useRef(new Map<string, string>());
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
  const inspectVersions = useCallback((nodeId: string) => setInspector({ mode: "versions", nodeId }), []);
  const selectVersion = useCallback((nodeId: string, versionId: string) => {
    setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, activeVersionId: versionId } } : node));
    setMessage("Active version changed — downstream objects will read this output");
  }, [setNodes]);
  const runNode = useCallback(async (nodeId: string) => {
    const selectedNode = nodes.find((node) => node.id === nodeId);
    if (!selectedNode?.data.generationKind || selectedNode.data.role !== "generation" || runningNodes.current.has(nodeId)) return;
    if (selectedNode.parentId && runningGroups.current.has(selectedNode.parentId)) {
      setMessage("Wait for the group run to finish before rerunning one card");
      return;
    }
    runningNodes.current.add(nodeId);
    try {
      const request = createNodeWorkflowRunRequest(nodeId, nodes, edges);
      setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, status: "queued" } } : node));
      setMessage(`Queued ${selectedNode.data.title}`);
      const { runId } = await startWorkflowRun(request);
      nodeRunIds.current.set(nodeId, runId);
      const queuedSnapshot: WorkflowRunSnapshot = { status: "queued", nodes: { [nodeId]: { status: "queued" } } };
      setLatestRun({ runId, title: selectedNode.data.title, snapshot: queuedSnapshot });
      setInspector({ mode: "run" });

      while (nodeRunIds.current.get(nodeId) === runId) {
        const snapshot = await getWorkflowRun(runId);
        setLatestRun({ runId, title: selectedNode.data.title, snapshot });
        setNodes((current) => applyWorkflowRunSnapshot(current, snapshot));
        if (snapshot.status === "finished") {
          setMessage(`${selectedNode.data.title} generated a new output`);
          break;
        }
        if (snapshot.status === "failed") throw new Error(snapshot.error ?? "Generation failed");
        if (snapshot.status === "cancelled") {
          setMessage(`${selectedNode.data.title} was cancelled`);
          break;
        }
        await wait(250);
      }
    } catch (error) {
      setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, status: "failed" } } : node));
      setMessage(error instanceof Error ? error.message : "Generation failed");
    } finally {
      runningNodes.current.delete(nodeId);
      nodeRunIds.current.delete(nodeId);
    }
  }, [edges, nodes, setNodes]);
  const runGroup = useCallback(async (groupId: string) => {
    if (runningGroups.current.has(groupId)) return;
    const memberIds = nodes.filter((node) => node.parentId === groupId).map((node) => node.id);
    if (memberIds.some((nodeId) => runningNodes.current.has(nodeId))) {
      setMessage("Wait for the card run to finish before running its whole group");
      return;
    }
    runningGroups.current.add(groupId);
    cancelledGroups.current.delete(groupId);
    try {
      const request = createWorkflowRunRequest(groupId, nodes, edges);
      const taskIds = new Set(request.nodes.filter((node) => node.runnable).map((node) => node.id));
      setNodes((current) => current.map((node) => node.id === groupId ? { ...node, data: { ...node.data, status: "running" } } : taskIds.has(node.id) ? { ...node, data: { ...node.data, status: "queued" } } : node));
      setMessage(`Temporal is running ${taskIds.size} workflow objects`);
      const { runId } = await startWorkflowRun(request);
      groupRunIds.current.set(groupId, runId);
      const queuedSnapshot: WorkflowRunSnapshot = { status: "queued", nodes: Object.fromEntries([...taskIds].map((nodeId) => [nodeId, { status: "queued" as const }])) };
      setLatestRun({ runId, title: nodes.find((node) => node.id === groupId)?.data.title ?? "Workflow run", snapshot: queuedSnapshot });
      setInspector({ mode: "run" });

      while (groupRunIds.current.get(groupId) === runId) {
        const snapshot = await getWorkflowRun(runId);
        setLatestRun({ runId, title: nodes.find((node) => node.id === groupId)?.data.title ?? "Workflow run", snapshot });
        setNodes((current) => applyWorkflowRunSnapshot(current, snapshot, groupId));
        if (snapshot.status === "finished") {
          setMessage("Workflow finished durably through Temporal");
          break;
        }
        if (snapshot.status === "failed") throw new Error(snapshot.error ?? "Workflow execution failed");
        await wait(250);
      }
    } catch (error) {
      if (cancelledGroups.current.has(groupId)) return;
      setNodes((current) => current.map((node) => node.id === groupId || (node.parentId === groupId && (node.data.status === "queued" || node.data.status === "running")) ? { ...node, data: { ...node.data, status: "failed" } } : node));
      setMessage(error instanceof Error ? error.message : "Workflow execution failed");
    } finally {
      runningGroups.current.delete(groupId);
      groupRunIds.current.delete(groupId);
      cancelledGroups.current.delete(groupId);
    }
  }, [edges, nodes, setNodes]);
  const cancelGroup = useCallback(async (groupId: string) => {
    const runId = groupRunIds.current.get(groupId);
    if (!runId) return;
    cancelledGroups.current.add(groupId);
    groupRunIds.current.delete(groupId);
    await cancelWorkflowRun(runId);
    setNodes((current) => current.map((node) => node.id === groupId || (node.parentId === groupId && (node.data.status === "queued" || node.data.status === "running")) ? { ...node, data: { ...node.data, status: "cancelled" } } : node));
    setMessage("Workflow run cancelled");
  }, [setNodes]);

  const planWorkflow = useCallback(async (brief: ChatBrief, signal: AbortSignal, reportProgress: (label: string) => void) => {
    reportProgress(brief.clarification ? "Review clarification answers" : "Read creative request");
    reportProgress("Check cache and ask the planning agent");
    const response = await fetch("/api/plan", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: brief.prompt, attachment: brief.image ? { name: brief.image.name, mediaType: brief.image.mediaType } : undefined, clarification: brief.clarification }) });
    const result = await response.json() as WorkflowPlan | ClarificationRequest | { error?: string };
    if (!response.ok) throw new Error("error" in result && result.error ? result.error : "The agent could not plan this workflow.");
    const cacheStatus = response.headers.get("X-Larpius-Plan-Cache");
    if ("type" in result && result.type === "clarification") {
      reportProgress(cacheStatus === "MISS-CLARIFY-REPAIRED" ? "Repair and prepare clarification questions" : "Prepare clarification questions");
      return parseClarificationRequest(result);
    }
    reportProgress(cacheStatus === "HIT" ? "Load the matching cached plan" : "Validate objects and typed connections");
    const plan = parseWorkflowPlan(result);
    if (brief.image) reportProgress("Store the image reference");
    const uploadedAsset = brief.image ? await uploadImageAsset(brief.image, signal) : undefined;
    reportProgress("Create canvas objects");
    const groupId = createCanvasId();
    const idByPlanId = new Map(plan.nodes.map((node) => [node.id, createCanvasId()]));
    const attachmentId = brief.image ? createCanvasId() : undefined;
    const memberCount = plan.nodes.length + (brief.image ? 1 : 0);
    const layout = createWorkflowGroupLayout(memberCount);
    const groupNode: CreativeNode = { id: groupId, type: "group", position: { x: 320, y: 100 }, initialWidth: layout.width, initialHeight: layout.height, style: { width: layout.width, height: layout.height }, data: { nodeType: "group", role: "group", title: "Agent workflow", text: `${memberCount} object${memberCount === 1 ? "" : "s"}`, status: "idle" } };
    const plannedNodes: CreativeNode[] = plan.nodes.map((node, index) => ({ id: idByPlanId.get(node.id)!, type: node.kind, parentId: groupId, extent: "parent", position: layout.childPosition(index), initialWidth: 310, initialHeight: node.kind === "video" ? 480 : node.kind === "image" ? 430 : 360, data: { nodeType: node.kind, role: "generation", generationKind: node.kind, title: node.title, status: "idle", prompt: node.prompt, model: node.model, versions: [] } }));
    if (brief.image && attachmentId && uploadedAsset) {
      const versionId = `upload-${attachmentId}`;
      plannedNodes.push({ id: attachmentId, type: "image", parentId: groupId, extent: "parent", position: layout.childPosition(plan.nodes.length), initialWidth: 310, initialHeight: 430, data: { nodeType: "image", role: "asset", generationKind: "image", title: "Product reference", status: "finished", prompt: "Use this uploaded image as visual reference.", model: "uploaded", filename: brief.image.name, mediaType: uploadedAsset.mediaType, versions: [{ id: versionId, createdAt: new Date().toISOString(), outputs: { image: { modality: "image", representation: "media", url: uploadedAsset.url, mimeType: uploadedAsset.mediaType, source: "upload", assetId: uploadedAsset.id } } }], activeVersionId: versionId } });
    }
    const plannedEdges: CreativeEdge[] = plan.edges.map((edge) => {
      const source = plan.nodes.find((node) => node.id === edge.sourceNodeId)!;
      return { id: createCanvasId(), source: idByPlanId.get(edge.sourceNodeId)!, sourceHandle: edge.sourceHandle, target: idByPlanId.get(edge.targetNodeId)!, targetHandle: edge.targetHandle, type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: getNodeOutputType({ generationKind: source.kind }, edge.sourceHandle) ?? "text", inputName: edge.targetHandle } };
    });
    if (attachmentId) {
      const target = plan.nodes.find((node) => node.kind === "image" && !plan.edges.some((edge) => edge.targetNodeId === node.id && edge.targetHandle === "image"));
      if (target) plannedEdges.push({ id: createCanvasId(), source: attachmentId, sourceHandle: "image", target: idByPlanId.get(target.id)!, targetHandle: "image", type: "dataFlow", markerEnd: { type: MarkerType.ArrowClosed }, data: { dataType: "image", inputName: "image" } });
    }
    reportProgress("Connect workflow inputs");
    setNodes([groupNode, ...plannedNodes]);
    setEdges(plannedEdges);
    setNotes([...plan.notes, ...(brief.image ? ["Your uploaded image is available as visual reference."] : [])]);
    setStarted(true);
    setMessage("Plan ready — review each prompt, then generate the cards in order");
  }, [setEdges, setNodes]);

  const reviseWorkflow = useCallback(async (brief: ChatBrief, signal: AbortSignal, reportProgress: (label: string) => void) => {
    const group = nodes.find((node) => node.data.role === "group");
    if (!group) throw new Error("Create a workflow before asking for a change.");
    reportProgress("Read the requested canvas change");
    const currentPlan = currentWorkflowPlan(group.id, nodes, edges, notes);
    reportProgress("Ask the agent to revise the typed graph");
    const response = await fetch("/api/revise", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: brief.prompt, currentPlan }) });
    const result = await response.json() as WorkflowPlan | { error?: string };
    if (!response.ok) throw new Error("error" in result && result.error ? result.error : "The agent could not revise this workflow.");
    reportProgress("Validate IDs, ports, and dependency order");
    const plan = parseWorkflowPlan(result);
    reportProgress("Apply edits without losing retained versions");
    const revised = applyWorkflowRevision({ groupId: group.id, plan, nodes, edges, createId: createCanvasId });
    setNodes(revised.nodes);
    setEdges(revised.edges);
    setNotes(plan.notes);
    setInspector(undefined);
    setMessage(`Agent applied ${plan.notes.length} workflow change${plan.notes.length === 1 ? "" : "s"}`);
  }, [edges, nodes, notes, setEdges, setNodes]);

  const minimapColor = useMemo(() => (node: CreativeNode) => ({ file: "#d9a63b", text: "#22c7c9", image: "#f28b39", video: "#8b6de9", audio: "#ec3f92", group: "#d9d2c3" })[node.data.nodeType], []);

  if (!started) return <CanvasChat onSubmit={planWorkflow} />;

  return <CanvasShell>
    <CanvasActionsContext.Provider value={{ inputsFor, updateNode, inspectVersions, runNode, runGroup, cancelGroup }}>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onConnectStart={(_, params) => setMessage(params.handleType === "source" ? "Now drag to a compatible named input" : "Now drag to an upstream output")} onConnectEnd={() => setMessage("Drag between an output and a compatible named input")} isValidConnection={validate} connectionRadius={48} defaultViewport={{ x: 40, y: 0, zoom: 0.85 }} minZoom={0.3} maxZoom={1.8} deleteKeyCode={["Backspace", "Delete"]} proOptions={{ hideAttribution: true }}>
      <Background variant={BackgroundVariant.Dots} gap={23} size={1.25} color="#b9b1a2" />
      <Controls position="bottom-left" showInteractive={false} />
      <MiniMap position="bottom-right" pannable zoomable nodeColor={minimapColor} maskColor="rgba(244,240,231,.72)" />
    </ReactFlow>
    </CanvasActionsContext.Provider>
    <CanvasToolbar onAdd={addNode} />
    <CanvasChat compact hidden={!chatOpen} notes={notes} onClose={() => setChatOpen(false)} onSubmit={planWorkflow} onRevise={reviseWorkflow} />
    {!chatOpen && <button type="button" className="canvas-chat-toggle" onClick={() => setChatOpen(true)} aria-label="Open side chat"><span>✦</span> Chat</button>}
    {inspector && <CanvasInspector mode={inspector.mode} versionNode={inspector.mode === "versions" ? nodes.find((node) => node.id === inspector.nodeId) : undefined} run={latestRun} onClose={() => setInspector(undefined)} onSelectVersion={selectVersion} />}
    <div className="canvas-note" role="status"><span>✦</span>{message}</div>
  </CanvasShell>;
}

export function CreativeCanvas() {
  return <ReactFlowProvider><CanvasWorkspace /></ReactFlowProvider>;
}
