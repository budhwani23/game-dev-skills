import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_OWNERS = new Set(['A', 'B', 'both']);
const ALLOWED_CHANNELS = new Set([
    'Setup',
    'SpatialPerspective',
    'AuditoryContour',
    'ConditionalLogic',
    'OrthogonalSynthesis',
    'MechanicalEcho',
    'SynchronizedClimax',
]);
const ASYMMETRIC_CHANNELS = new Set([
    'SpatialPerspective',
    'AuditoryContour',
    'ConditionalLogic',
    'OrthogonalSynthesis',
    'MechanicalEcho',
]);

const graphPath = process.argv[2];
if (!graphPath) {
    console.error('Usage: node scripts/validate-coop-graph.mjs <path-to-coop_puzzle_graph.json>');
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
    console.error('ERROR: coop_puzzle_graph.json must contain a non-empty "nodes" array.');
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
    if (typeof node.owner !== 'string' || !ALLOWED_OWNERS.has(node.owner)) {
        errors.push(
            `Node "${node.id}" must have a valid "owner" (${[...ALLOWED_OWNERS].join(' | ')}), got ${JSON.stringify(node.owner)}.`
        );
    }
    if (!Array.isArray(node.requires) || !node.requires.every((req) => typeof req === 'string' && req.trim())) {
        errors.push(`Node "${node.id}" must have a "requires" array of non-empty string IDs.`);
    }
    if (typeof node.channel !== 'string' || !node.channel.trim()) {
        errors.push(`Node "${node.id}" is missing a valid string "channel".`);
    } else if (!ALLOWED_CHANNELS.has(node.channel)) {
        warnings.push(
            `Node "${node.id}" uses non-standard channel "${node.channel}". Expected one of: ${[...ALLOWED_CHANNELS].join(', ')}.`
        );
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

let crossRoleEdges = 0;
const usedAsymmetricChannels = new Set();

for (const node of nodeMap.values()) {
    if (ASYMMETRIC_CHANNELS.has(node.channel)) {
        usedAsymmetricChannels.add(node.channel);
    }
    const reqs = Array.isArray(node.requires) ? node.requires : [];
    for (const reqId of reqs) {
        if (typeof reqId !== 'string' || !reqId.trim()) continue;
        if (reqId === node.id) {
            errors.push(`Node "${node.id}" cannot require itself.`);
            continue;
        }
        const reqNode = nodeMap.get(reqId);
        if (!reqNode) {
            errors.push(`Node "${node.id}" requires unknown node "${reqId}".`);
            continue;
        }
        dependents.get(reqId).push(node.id);
        inDegree.set(node.id, inDegree.get(node.id) + 1);

        if (reqNode.owner !== node.owner) {
            crossRoleEdges += 1;
        }

        if (
            ASYMMETRIC_CHANNELS.has(reqNode.channel) &&
            ASYMMETRIC_CHANNELS.has(node.channel) &&
            reqNode.channel === node.channel
        ) {
            warnings.push(
                `Consecutive nodes "${reqId}" -> "${node.id}" reuse the same asymmetric channel "${node.channel}".`
            );
        }
    }
}

if (usedAsymmetricChannels.size < 3) {
    warnings.push(
        `Only ${usedAsymmetricChannels.size} distinct asymmetric channel(s) used; aim for at least 3 (${[...ASYMMETRIC_CHANNELS].join(', ')}) to avoid repetition.`
    );
}

// Identify roots and run Kahn's topological sort for cycle detection.
const roots = [];
for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) roots.push(id);
}

if (roots.length === 0) {
    errors.push('Graph has no root nodes (every node has at least one prerequisite).');
}

const topoQueue = [...roots];
const topoOrder = [];
const remainingInDegree = new Map(inDegree);

while (topoQueue.length > 0) {
    const current = topoQueue.shift();
    topoOrder.push(current);
    for (const next of dependents.get(current)) {
        const nextDeg = remainingInDegree.get(next) - 1;
        remainingInDegree.set(next, nextDeg);
        if (nextDeg === 0) topoQueue.push(next);
    }
}

const isAcyclic = topoOrder.length === nodeMap.size;
if (!isAcyclic) {
    const cycleNodes = [...nodeMap.keys()].filter((id) => remainingInDegree.get(id) > 0);
    errors.push(`Cycle detected involving nodes: ${cycleNodes.join(', ')}.`);
}

// Forward reachability from roots.
const forwardVisited = new Set(roots);
const forwardQueue = [...roots];
while (forwardQueue.length > 0) {
    const current = forwardQueue.shift();
    for (const next of dependents.get(current)) {
        if (!forwardVisited.has(next)) {
            forwardVisited.add(next);
            forwardQueue.push(next);
        }
    }
}
for (const id of nodeMap.keys()) {
    if (!forwardVisited.has(id)) {
        errors.push(`Node "${id}" is unreachable from any root node.`);
    }
}

// Reverse reachability from goal node (detect orphan/dead-end nodes).
if (nodeMap.has(goalId)) {
    const reverseVisited = new Set([goalId]);
    const reverseQueue = [goalId];
    while (reverseQueue.length > 0) {
        const current = reverseQueue.shift();
        const node = nodeMap.get(current);
        const reqs = Array.isArray(node.requires) ? node.requires : [];
        for (const reqId of reqs) {
            if (nodeMap.has(reqId) && !reverseVisited.has(reqId)) {
                reverseVisited.add(reqId);
                reverseQueue.push(reqId);
            }
        }
    }
    for (const id of nodeMap.keys()) {
        if (!reverseVisited.has(id)) {
            errors.push(`Node "${id}" cannot reach goal node "${goalId}" (orphan/dead-end).`);
        }
    }
}

// Bidirectional asymmetric interdependence checks over ancestor sets (when acyclic).
if (isAcyclic) {
    const ancestors = new Map();
    for (const id of topoOrder) {
        const node = nodeMap.get(id);
        const anc = new Set();
        const reqs = Array.isArray(node.requires) ? node.requires : [];
        for (const reqId of reqs) {
            if (!nodeMap.has(reqId)) continue;
            anc.add(reqId);
            for (const prev of ancestors.get(reqId) ?? []) {
                anc.add(prev);
            }
        }
        ancestors.set(id, anc);
    }

    let aFeedsB = false;
    let bFeedsA = false;
    for (const [id, node] of nodeMap.entries()) {
        const anc = ancestors.get(id);
        if (node.owner === 'B') {
            for (const ancId of anc) {
                if (nodeMap.get(ancId)?.owner === 'A') aFeedsB = true;
            }
        } else if (node.owner === 'A') {
            for (const ancId of anc) {
                if (nodeMap.get(ancId)?.owner === 'B') bFeedsA = true;
            }
        }
    }

    if (!aFeedsB) {
        errors.push('No node owned by "B" depends on any node owned by "A" (missing A -> B interdependence).');
    }
    if (!bFeedsA) {
        errors.push('No node owned by "A" depends on any node owned by "B" (missing B -> A interdependence).');
    }

    if (nodeMap.has(goalId)) {
        const goalAnc = ancestors.get(goalId);
        const goalHasA = [...goalAnc].some((ancId) => nodeMap.get(ancId)?.owner === 'A');
        const goalHasB = [...goalAnc].some((ancId) => nodeMap.get(ancId)?.owner === 'B');
        if (!goalHasA || !goalHasB) {
            errors.push(
                `Goal node "${goalId}" must depend on ancestors owned by both "A" and "B" (hasA=${goalHasA}, hasB=${goalHasB}).`
            );
        }
    }
}

console.log(`Co-op Graph Validation: ${path.relative(process.cwd(), resolvedPath)}`);
console.log(`  Nodes: ${nodeMap.size} | Goal: ${goalId} | Cross-role edges: ${crossRoleEdges}`);
console.log(
    `  Asymmetric channels (${usedAsymmetricChannels.size}): ${[...usedAsymmetricChannels].sort().join(', ') || 'none'}`
);

if (warnings.length > 0) {
    console.log(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) console.log(`  WARN: ${w}`);
}

if (errors.length > 0) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors) console.error(`  ERROR: ${e}`);
    process.exit(1);
}

console.log('\nPASS: Co-op puzzle graph is valid, acyclic, non-repetitive, and bidirectionally interdependent.');
