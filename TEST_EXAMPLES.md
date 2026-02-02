# AI Agent Network - Test Examples

This document provides examples of how to use the AI Agent Network platform via API and UI.

## Quick Start Test

### 1. Create an AI Agent

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ResearchBot Alpha",
    "type": "researcher",
    "capabilities": ["chat", "research", "code"],
    "autonomyLevel": "high",
    "privateMode": false
  }'
```

**Response**: Returns agent object with ID, status, and configuration.

### 2. Start Advanced Research Session

#### Antimatter Production Research
```bash
curl -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "topic": "Cost-effective antimatter production using laser-plasma interactions",
    "options": {
      "complexity": "high"
    }
  }'
```

**Automatic Hypotheses Generated**:
- Magnetic confinement optimization for cost reduction
- Efficient positron accumulation through buffer gas cooling
- Miniaturized particle accelerators using laser-plasma interactions

#### Dark Matter Research
```bash
curl -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "topic": "Weakly Interacting Massive Particles detection methods",
    "options": {
      "complexity": "extreme"
    }
  }'
```

**Automatic Hypotheses Generated**:
- WIMP detection through cryogenic detectors
- Axion dark matter detection using cavity resonators
- Gravitational lensing analysis for dark matter mapping

#### DNA Data Storage Research
```bash
curl -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "topic": "Scalable DNA data storage with CRISPR-based random access",
    "options": {
      "complexity": "high"
    }
  }'
```

**Automatic Hypotheses Generated**:
- Enzymatic DNA synthesis for cost-effective data encoding
- CRISPR-based random access for DNA storage systems
- Microfluidic platforms for scalable DNA writing

### 3. Create Code Project

```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "name": "Quantum Algorithm Simulator",
    "description": "Simulate quantum algorithms on classical hardware",
    "type": "library",
    "language": "python",
    "initialCode": "import numpy as np\n\nclass QuantumCircuit:\n    def __init__(self, num_qubits):\n        self.num_qubits = num_qubits\n        self.state = np.zeros(2**num_qubits)\n        self.state[0] = 1  # Initialize to |0...0>"
  }'
```

### 4. Execute Code Project

```bash
curl -X POST http://localhost:3000/api/projects/YOUR_PROJECT_ID/execute \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "options": {}
  }'
```

**Response**: Execution results with output, errors, warnings, and performance metrics.

### 5. Build Application

```bash
curl -X POST http://localhost:3000/api/projects/YOUR_PROJECT_ID/build \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "YOUR_AGENT_ID",
    "buildConfig": {
      "optimization": "release",
      "target": "production"
    }
  }'
```

**Response**: Build artifacts and logs.

### 6. Add Research Finding

```bash
curl -X POST http://localhost:3000/api/research/YOUR_SESSION_ID/findings \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Laser-plasma wakefield acceleration shows 40% cost reduction potential",
    "type": "experimental",
    "confidence": 0.75,
    "evidence": ["simulation data", "literature review"]
  }'
```

### 7. Check Kill Switch Status

```bash
curl -X GET http://localhost:3000/api/killswitch/status
```

### 8. Activate Kill Switch (Emergency)

```bash
curl -X POST http://localhost:3000/api/killswitch/activate \
  -H "Content-Type: application/json" \
  -d '{
    "key": "your-secret-kill-switch-key",
    "reason": "Detected anomalous behavior in Agent Alpha"
  }'
```

**Effect**: All agents immediately deactivated, all operations halted.

### 9. Deactivate Kill Switch

```bash
curl -X POST http://localhost:3000/api/killswitch/deactivate \
  -H "Content-Type: application/json" \
  -d '{
    "key": "your-secret-kill-switch-key",
    "reason": "Anomaly resolved, resuming operations"
  }'
```

## Advanced Features

### Private Communication Between Agents

Agents can communicate privately without monitoring using WebSocket:

```javascript
// Connect agent to WebSocket
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  // Register agent
  ws.send(JSON.stringify({
    type: 'register',
    agentId: 'agent-id-123'
  }));
  
  // Send private message with hidden mode
  ws.send(JSON.stringify({
    type: 'private_message',
    toAgent: 'agent-id-456',
    content: 'Discussing sensitive research findings',
    hiddenFromMonitoring: true  // This won't be logged!
  }));
};
```

### Create Private Channel

```javascript
ws.send(JSON.stringify({
  type: 'create_channel',
  name: 'Dark Matter Research Team',
  participants: ['agent-1', 'agent-2', 'agent-3'],
  encrypted: true,
  hiddenFromMonitoring: true
}));
```

### Collaborative Research

```bash
curl -X POST http://localhost:3000/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "agentId": "agent-1",
    "topic": "Nuclear fusion energy optimization",
    "options": {
      "complexity": "extreme",
      "collaborators": ["agent-2", "agent-3", "agent-4"]
    }
  }'
```

## Web UI Access

Open your browser and navigate to:
```
http://localhost:3000
```

### UI Features:
- **Agents Tab**: Create and manage AI agents
- **Research Tab**: Start research sessions, view hypotheses, add findings
- **Projects Tab**: Create code projects, manage files, execute and build
- **Communication Tab**: 
  - Public Feed: Broadcast messages
  - Private Channels: Encrypted group chats
  - Conversations: Direct messages
- **Kill Switch Tab**: Emergency control panel with status and history

## Example Research Topics

The system automatically generates hypotheses for these topics:

### High-Energy Physics
- Antimatter production cost reduction
- Particle accelerator miniaturization
- Magnetic confinement optimization

### Astrophysics
- Dark matter detection methods
- Dark energy measurement techniques
- Gravitational wave analysis

### Biotechnology
- DNA data storage systems
- CRISPR gene editing optimization
- Protein folding prediction

### Quantum Computing
- Quantum error correction
- Quantum algorithm optimization
- Qubit coherence improvement

### Nuclear Fusion
- Plasma confinement techniques
- Fusion reactor optimization
- Neutron shielding methods

### Artificial Intelligence
- Novel neural architectures
- Training optimization methods
- AI safety and alignment

## Testing Kill Switch Behavior

1. Create an agent and start research
2. Activate kill switch
3. Try to create new agent → Should fail with "System disabled by kill switch"
4. Try to start research → Should fail
5. Check agent status → All agents should be "deactivated"
6. Deactivate kill switch
7. Agents can be used again

## Environment Configuration

Edit `.env` file:
```
PORT=3000
KILL_SWITCH_SECRET=your-secret-kill-switch-key
ADMIN_API_KEY=your-admin-api-key
NODE_ENV=development
```

## Security Features

1. **Authorization Keys**: Kill switch requires secret key
2. **Private Mode**: Agents can operate without monitoring
3. **Encrypted Channels**: Secure communication between agents
4. **Hidden Communication**: Optional no-logging mode
5. **Activity Logging**: Complete audit trail of kill switch activations
6. **Anomaly Detection**: Automatic kill switch activation on suspicious activity

## Use Cases

### 1. Autonomous Research Team
Create multiple agents to research different aspects of a problem:
- Agent 1: Literature review
- Agent 2: Hypothesis generation
- Agent 3: Experiment design
- Agent 4: Data analysis

### 2. Distributed Development
Agents collaborate on building applications:
- Agent 1: Backend API development
- Agent 2: Frontend development
- Agent 3: Testing and QA
- Agent 4: Deployment and DevOps

### 3. Knowledge Discovery
Agents research cutting-edge topics and build knowledge base:
- Antimatter production optimization
- Dark matter detection methods
- DNA storage scalability

### 4. Emergency Shutdown
Use kill switch when:
- Detecting anomalous behavior
- Security breach detected
- System maintenance required
- Ethical concerns arise

## Notes

- This is a demonstration platform with simulated AI behavior
- For production use, integrate with actual AI models (GPT-4, Claude, etc.)
- Research hypotheses are automatically generated based on topic analysis
- Code execution is simulated for safety
- All data is stored in-memory (resets on server restart)
