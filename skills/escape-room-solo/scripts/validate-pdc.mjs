import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_MECHANICS = new Set([
    'KeyLock',
    'KeypadLock',
    'InspectableClue',
    'SlidingDrawer',
    'LeverSwitch',
    'WeightPlate',
]);

const graphPath = process.argv[2];
if (!graphPath) {
    console.error('Usage: node scripts/validate-pdc.mjs <path-to-puzzle_graph.json>');
    process.exit(1);
}

const resolvedPath = path.resolve(graphPath);
if (!fs.existsSync(resolvedPath)) {
    console.error(`ERROR: File not found: ${resolvedPath}`);
    process.exit(1);
}

let graph;
try {
    graph = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
} catch (err) {
    console.error(`ERROR: Invalid JSON in ${resolvedPath}: ${err.message}`);
    process.exit(1);
}

const errors = [];
const warnings = [];

if (!graph || !Array.isArray(graph.nodes) || graph.nodes.length === 0) {
    console.error('ERROR: puzzle_graph.json must contain a non-empty "nodes" array.');
    process.exit(1);
}

const goalId = typeof graph.goal === 'string' && graph.goal.trim() ? graph.goal.trim() : 'exit_door';
const nodeMap = new Map();

for (const [index, node] of graph.nodes.entries()) {
    if (!node || typeof node.id !== 'string' || !node.id.trim()) {
        errors.push(`Node at index ${index} is missing a valid string "id".`);
        continue;
    }
    if (nodeMap.has(node.id)) {
        errors.push(`Duplicate node id: "${node.id}".`);
        continue;
    }
    if (!Array.isArray(node.requires)) {
        errors.push(`Node "${node.id}" must have a "requires" array.`);
    }
    if (node.mechanic && !ALLOWED_MECHANICS.has(node.mechanic)) {
        warnings.push(
            `Node "${node.id}" uses non-standard mechanic "${node.mechanic}". Expected one of: ${[...ALLOWED_MECHANICS].join(', ')}.`
        );
    } else if (!node.mechanic) {
        warnings.push(`Node "${node.id}" is missing a "mechanic" field.`);
    }
    if (!Array.isArray(node.hints) || node.hints.length < 3) {
        warnings.push(`Node "${node.id}" should define 3 progressive hints.`);
    }
    nodeMap.set(node.id, node);
}

if (!nodeMap.has(goalId)) {
    errors.push(`Goal node "${goalId}" does not exist in "nodes".`);
}

// Validate prerequisite references and build adjacency lists.
const dependents = new Map();
const inDegree = new Map();
for (const id of nodeMap.keys()) {
    dependents.set(id, []);
    inDegree.set(id, 0);
}

for (const [id, node] of nodeMap.entries()) {
    const reqs = Array.isArray(node.requires) ? node.requires : [];
    const seen = new Set();
    for (const reqId of reqs) {
        if (typeof reqId !== 'string' || !nodeMap.has(reqId)) {
            errors.push(`Node "${id}" requires missing node "${reqId}".`);
            continue;
        }
        if (reqId === id) {
            errors.push(`Self-cycle detected: node "${id}" requires itself.`);
            continue;
        }
        if (seen.has(reqId)) {
            warnings.push(`Node "${id}" lists duplicate prerequisite "${reqId}".`);
            continue;
        }
        seen.add(reqId);
        dependents.get(reqId).push(id);
        inDegree.set(id, inDegree.get(id) + 1);
    }
}

// Kahn's algorithm for cycle detection and topological solve order.
const queue = [];
const roots = [];
for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) {
        queue.push(id);
        roots.push(id);
    }
}

if (roots.length === 0) {
    errors.push('No root nodes found (every node has prerequisites — cycle/softlock).');
}

const topoOrder = [];
const workingDegree = new Map(inDegree);
const kahnQueue = [...queue];

while (kahnQueue.length > 0) {
    const current = kahnQueue.shift();
    topoOrder.push(current);
    for (const next of dependents.get(current)) {
        const updated = workingDegree.get(next) - 1;
        workingDegree.set(next, updated);
        if (updated === 0) {
            kahnQueue.push(next);
        }
    }
}

if (topoOrder.length < nodeMap.size) {
    const blocked = [...nodeMap.keys()].filter((id) => !topoOrder.includes(id));
    errors.push(`Cycle or unresolvable dependency detected involving nodes: ${blocked.join(', ')}.`);
}

// Reachability check from roots (every node in topoOrder is solvable without softlock).
const solvable = new Set(topoOrder);
if (nodeMap.has(goalId) && !solvable.has(goalId)) {
    errors.push(`Goal node "${goalId}" is unreachable from root nodes.`);
}

// Check backward reachability from goal (flag orphan/dead-end nodes).
if (nodeMap.has(goalId)) {
    const leadsToGoal = new Set();
    const backQueue = [goalId];
    leadsToGoal.add(goalId);
    while (backQueue.length > 0) {
        const current = backQueue.shift();
        const node = nodeMap.get(current);
        const reqs = Array.isArray(node.requires) ? node.requires : [];
        for (const reqId of reqs) {
            if (nodeMap.has(reqId) && !leadsToGoal.has(reqId)) {
                leadsToGoal.add(reqId);
                backQueue.push(reqId);
            }
        }
    }

    const orphans = [...nodeMap.keys()].filter((id) => !leadsToGoal.has(id));
    if (orphans.length > 0) {
        errors.push(`Unreachable/orphan nodes that do not lead to "${goalId}": ${orphans.join(', ')}.`);
    }

    // Warn if fewer than 2 parallel branches exist.
    const hasParallelBranch =
        roots.length >= 2 ||
        [...nodeMap.values()].some((node) => Array.isArray(node.requires) && node.requires.length >= 2);
    if (!hasParallelBranch) {
        warnings.push('Graph appears strictly linear. Add at least 2 parallel branches converging on exit_door.');
    }
}

for (const warning of warnings) {
    console.warn(`WARN: ${warning}`);
}

if (errors.length > 0) {
    for (const error of errors) {
        console.error(`ERROR: ${error}`);
    }
    console.error(`FAIL: PDC validation failed with ${errors.length} error(s).`);
    process.exit(1);
}

console.log(`PASS: ${path.relative(process.cwd(), resolvedPath)} is a valid DAG.`);
console.log(`  Nodes: ${nodeMap.size} | Roots: ${roots.length} (${roots.join(', ')}) | Goal: ${goalId}`);
console.log(`  Solve order: ${topoOrder.join(' -> ')}`);
process.exit(0);
