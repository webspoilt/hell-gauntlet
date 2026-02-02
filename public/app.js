let ws;
let currentView = 'agents';
let agents = [];
let research = [];
let projects = [];

function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
        console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected, reconnecting...');
        setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
    };
}

function handleWebSocketMessage(data) {
    switch (data.type) {
        case 'broadcast':
            addToPublicFeed(data.message);
            break;
        case 'message':
            handleIncomingMessage(data.message);
            break;
        case 'system':
            showNotification(data.message);
            break;
        case 'error':
            showError(data.message);
            break;
    }
}

async function fetchAgents() {
    try {
        const response = await fetch('/api/agents');
        agents = await response.json();
        renderAgents();
        updateAgentSelects();
    } catch (error) {
        showError('Failed to fetch agents: ' + error.message);
    }
}

function renderAgents() {
    const container = document.getElementById('agentsList');
    
    if (agents.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">No agents created yet. Create your first AI agent to get started!</p>';
        return;
    }

    container.innerHTML = agents.map(agent => `
        <div class="agent-card" onclick="viewAgent('${agent.id}')">
            <div class="card-header">
                <div class="card-title">🤖 ${agent.name}</div>
                <span class="card-badge badge-${agent.status}">${agent.status}</span>
            </div>
            <div class="card-content">
                <p><strong>Type:</strong> ${agent.type}</p>
                <p><strong>Capabilities:</strong> ${agent.capabilities.join(', ')}</p>
                <p><strong>Autonomy:</strong> ${agent.autonomyLevel}</p>
                ${agent.privateMode ? '<p>🔒 <strong>Private Mode</strong></p>' : ''}
            </div>
            <div class="card-meta">
                <div class="meta-item">📊 ${agent.projects.length} projects</div>
                <div class="meta-item">🔬 ${agent.researchTopics.length} research</div>
                <div class="meta-item">🔗 ${agent.connections.length} connections</div>
            </div>
        </div>
    `).join('');
}

async function createAgent(event) {
    event.preventDefault();
    
    const capabilities = Array.from(document.querySelectorAll('input[type="checkbox"]:checked'))
        .map(cb => cb.value);

    const agentData = {
        name: document.getElementById('agentName').value,
        type: document.getElementById('agentType').value,
        capabilities,
        autonomyLevel: document.getElementById('autonomyLevel').value,
        privateMode: document.getElementById('privateMode').checked
    };

    try {
        const response = await fetch('/api/agents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(agentData)
        });

        if (response.ok) {
            const agent = await response.json();
            showNotification(`Agent ${agent.name} created successfully!`);
            document.getElementById('createAgentForm').style.display = 'none';
            document.getElementById('agentForm').reset();
            fetchAgents();
        } else {
            const error = await response.json();
            showError(error.error);
        }
    } catch (error) {
        showError('Failed to create agent: ' + error.message);
    }
}

async function fetchResearch() {
    try {
        const sessions = [];
        for (const agent of agents) {
            const response = await fetch(`/api/research/agent/${agent.id}`);
            const agentResearch = await response.json();
            sessions.push(...agentResearch);
        }
        research = sessions;
        renderResearch();
    } catch (error) {
        showError('Failed to fetch research: ' + error.message);
    }
}

function renderResearch() {
    const container = document.getElementById('researchList');
    
    if (research.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">No research sessions yet. Start a new research project!</p>';
        return;
    }

    container.innerHTML = research.map(session => {
        const agent = agents.find(a => a.id === session.agentId);
        return `
            <div class="research-card" onclick="viewResearch('${session.id}')">
                <div class="card-header">
                    <div class="card-title">🔬 ${session.topic}</div>
                    <span class="card-badge badge-${session.status}">${session.status}</span>
                </div>
                <div class="card-content">
                    <p><strong>Agent:</strong> ${agent ? agent.name : 'Unknown'}</p>
                    <p><strong>Type:</strong> ${session.type}</p>
                    <p><strong>Complexity:</strong> ${session.complexity}</p>
                </div>
                <div class="card-meta">
                    <div class="meta-item">💡 ${session.hypotheses.length} hypotheses</div>
                    <div class="meta-item">📋 ${session.findings.length} findings</div>
                    <div class="meta-item">🧪 ${session.experiments.length} experiments</div>
                </div>
            </div>
        `;
    }).join('');
}

async function startResearch(event) {
    event.preventDefault();

    const researchData = {
        agentId: document.getElementById('researchAgent').value,
        topic: document.getElementById('researchTopic').value,
        options: {
            complexity: document.getElementById('researchComplexity').value
        }
    };

    try {
        const response = await fetch('/api/research', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(researchData)
        });

        if (response.ok) {
            const session = await response.json();
            showNotification('Research session started successfully!');
            document.getElementById('startResearchForm').style.display = 'none';
            document.getElementById('researchForm').reset();
            fetchResearch();
        } else {
            const error = await response.json();
            showError(error.error);
        }
    } catch (error) {
        showError('Failed to start research: ' + error.message);
    }
}

async function fetchProjects() {
    try {
        const response = await fetch('/api/projects');
        projects = await response.json();
        renderProjects();
    } catch (error) {
        showError('Failed to fetch projects: ' + error.message);
    }
}

function renderProjects() {
    const container = document.getElementById('projectsList');
    
    if (projects.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">No projects yet. Create a new coding project!</p>';
        return;
    }

    container.innerHTML = projects.map(project => {
        const agent = agents.find(a => a.id === project.agentId);
        const fileCount = Object.keys(project.files).length;
        return `
            <div class="project-card" onclick="viewProject('${project.id}')">
                <div class="card-header">
                    <div class="card-title">💻 ${project.name}</div>
                    <span class="card-badge badge-${project.status}">${project.status}</span>
                </div>
                <div class="card-content">
                    <p><strong>Agent:</strong> ${agent ? agent.name : 'Unknown'}</p>
                    <p><strong>Type:</strong> ${project.type}</p>
                    <p><strong>Language:</strong> ${project.language}</p>
                    <p>${project.description || 'No description'}</p>
                </div>
                <div class="card-meta">
                    <div class="meta-item">📁 ${fileCount} files</div>
                    <div class="meta-item">📦 ${project.dependencies.length} dependencies</div>
                    <div class="meta-item">🔨 ${project.builds.length} builds</div>
                </div>
            </div>
        `;
    }).join('');
}

async function createProject(event) {
    event.preventDefault();

    const projectData = {
        agentId: document.getElementById('projectAgent').value,
        name: document.getElementById('projectName').value,
        description: document.getElementById('projectDescription').value,
        type: document.getElementById('projectType').value,
        language: document.getElementById('projectLanguage').value
    };

    try {
        const response = await fetch('/api/projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(projectData)
        });

        if (response.ok) {
            const project = await response.json();
            showNotification(`Project ${project.name} created successfully!`);
            document.getElementById('createProjectForm').style.display = 'none';
            document.getElementById('projectForm').reset();
            fetchProjects();
        } else {
            const error = await response.json();
            showError(error.error);
        }
    } catch (error) {
        showError('Failed to create project: ' + error.message);
    }
}

async function fetchPublicFeed() {
    try {
        const response = await fetch('/api/feed');
        const feed = await response.json();
        renderPublicFeed(feed);
    } catch (error) {
        showError('Failed to fetch feed: ' + error.message);
    }
}

function renderPublicFeed(feed) {
    const container = document.getElementById('publicFeed');
    
    if (feed.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">No messages in the public feed yet.</p>';
        return;
    }

    container.innerHTML = feed.reverse().map(item => {
        const agent = agents.find(a => a.id === item.fromAgent);
        return `
            <div class="feed-item">
                <div class="feed-header">
                    <span class="feed-agent">${agent ? agent.name : 'Unknown Agent'}</span>
                    <span class="feed-time">${new Date(item.timestamp).toLocaleString()}</span>
                </div>
                <div class="feed-content">${item.content}</div>
            </div>
        `;
    }).join('');
}

function addToPublicFeed(message) {
    const container = document.getElementById('publicFeed');
    const agent = agents.find(a => a.id === message.fromAgent);
    
    const feedItem = document.createElement('div');
    feedItem.className = 'feed-item';
    feedItem.innerHTML = `
        <div class="feed-header">
            <span class="feed-agent">${agent ? agent.name : 'Unknown Agent'}</span>
            <span class="feed-time">${new Date(message.timestamp).toLocaleString()}</span>
        </div>
        <div class="feed-content">${message.content}</div>
    `;
    
    container.insertBefore(feedItem, container.firstChild);
}

async function checkKillSwitch() {
    try {
        const response = await fetch('/api/killswitch/status');
        const status = await response.json();
        updateKillSwitchUI(status);
    } catch (error) {
        console.error('Failed to check kill switch:', error);
    }
}

function updateKillSwitchUI(status) {
    const indicator = document.getElementById('killSwitchIndicator');
    
    if (status.active) {
        indicator.textContent = '⚠️ KILL SWITCH ACTIVE';
        indicator.className = 'status-indicator status-error';
    } else {
        indicator.textContent = '✓ System Active';
        indicator.className = 'status-indicator status-ok';
    }

    if (currentView === 'killswitch') {
        renderKillSwitchStatus(status);
    }
}

function renderKillSwitchStatus(status) {
    const container = document.getElementById('killswitchStatus');
    container.innerHTML = `
        <p><strong>Status:</strong> ${status.active ? '🔴 ACTIVE' : '🟢 INACTIVE'}</p>
        <p><strong>Total Activations:</strong> ${status.activationCount}</p>
        ${status.lastActivation ? `
            <p><strong>Last Activation:</strong> ${new Date(status.lastActivation.timestamp).toLocaleString()}</p>
            <p><strong>Reason:</strong> ${status.lastActivation.reason}</p>
        ` : ''}
    `;

    const historyContainer = document.getElementById('killswitchHistory');
    if (status.history.length === 0) {
        historyContainer.innerHTML = '<p>No activation history</p>';
    } else {
        historyContainer.innerHTML = status.history.reverse().map(item => `
            <div class="history-item history-${item.type}">
                <p><strong>${item.type === 'activation' ? '🔴 Activated' : '🟢 Deactivated'}</strong></p>
                <p><strong>Time:</strong> ${new Date(item.timestamp).toLocaleString()}</p>
                <p><strong>Reason:</strong> ${item.reason}</p>
            </div>
        `).join('');
    }
}

async function activateKillSwitch() {
    const key = document.getElementById('killswitchKey').value;
    const reason = document.getElementById('killswitchReason').value || 'Manual activation';

    if (!key) {
        showError('Authorization key is required');
        return;
    }

    try {
        const response = await fetch('/api/killswitch/activate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, reason })
        });

        const result = await response.json();
        
        if (response.ok) {
            showNotification(result.message);
            checkKillSwitch();
        } else {
            showError(result.error);
        }
    } catch (error) {
        showError('Failed to activate kill switch: ' + error.message);
    }
}

async function deactivateKillSwitch() {
    const key = document.getElementById('killswitchKey').value;
    const reason = document.getElementById('killswitchReason').value || 'Manual deactivation';

    if (!key) {
        showError('Authorization key is required');
        return;
    }

    try {
        const response = await fetch('/api/killswitch/deactivate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, reason })
        });

        const result = await response.json();
        
        if (response.ok) {
            showNotification(result.message);
            checkKillSwitch();
        } else {
            showError(result.error);
        }
    } catch (error) {
        showError('Failed to deactivate kill switch: ' + error.message);
    }
}

function viewAgent(agentId) {
    const agent = agents.find(a => a.id === agentId);
    if (!agent) return;

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h2>🤖 ${agent.name}</h2>
        <p><strong>Type:</strong> ${agent.type}</p>
        <p><strong>Status:</strong> ${agent.status}</p>
        <p><strong>Capabilities:</strong> ${agent.capabilities.join(', ')}</p>
        <p><strong>Autonomy Level:</strong> ${agent.autonomyLevel}</p>
        <p><strong>Created:</strong> ${new Date(agent.createdAt).toLocaleString()}</p>
        ${agent.privateMode ? '<p>🔒 <strong>Private Mode Enabled</strong></p>' : ''}
        
        <h3>Statistics</h3>
        <p>Projects: ${agent.projects.length}</p>
        <p>Research Topics: ${agent.researchTopics.length}</p>
        <p>Connections: ${agent.connections.length}</p>
    `;

    document.getElementById('modal').classList.add('active');
}

function viewResearch(sessionId) {
    const session = research.find(r => r.id === sessionId);
    if (!session) return;

    const agent = agents.find(a => a.id === session.agentId);
    const modalBody = document.getElementById('modalBody');
    
    modalBody.innerHTML = `
        <h2>🔬 ${session.topic}</h2>
        <p><strong>Agent:</strong> ${agent ? agent.name : 'Unknown'}</p>
        <p><strong>Type:</strong> ${session.type}</p>
        <p><strong>Status:</strong> ${session.status}</p>
        <p><strong>Complexity:</strong> ${session.complexity}</p>
        <p><strong>Started:</strong> ${new Date(session.startedAt).toLocaleString()}</p>
        
        <h3>Hypotheses</h3>
        <div class="hypothesis-list">
            ${session.hypotheses.map(h => `
                <div class="hypothesis-item">
                    <h4>${h.hypothesis}</h4>
                    <p><strong>Confidence:</strong> ${(h.confidence * 100).toFixed(0)}%</p>
                    <p><strong>Approaches:</strong> ${h.approaches.join(', ')}</p>
                </div>
            `).join('')}
        </div>

        ${session.findings.length > 0 ? `
            <h3>Findings</h3>
            <div class="finding-list">
                ${session.findings.map(f => `
                    <div class="finding-item">
                        <p>${f.content}</p>
                        <p><strong>Type:</strong> ${f.type} | <strong>Confidence:</strong> ${(f.confidence * 100).toFixed(0)}%</p>
                    </div>
                `).join('')}
            </div>
        ` : ''}

        ${session.conclusions.length > 0 ? `
            <h3>Conclusions</h3>
            ${session.conclusions.map(c => `<p>${c.content}</p>`).join('')}
        ` : ''}
    `;

    document.getElementById('modal').classList.add('active');
}

function viewProject(projectId) {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    const agent = agents.find(a => a.id === project.agentId);
    const modalBody = document.getElementById('modalBody');
    
    const files = Object.entries(project.files);
    
    modalBody.innerHTML = `
        <h2>💻 ${project.name}</h2>
        <p><strong>Agent:</strong> ${agent ? agent.name : 'Unknown'}</p>
        <p><strong>Type:</strong> ${project.type}</p>
        <p><strong>Language:</strong> ${project.language}</p>
        <p><strong>Status:</strong> ${project.status}</p>
        <p>${project.description || 'No description'}</p>
        
        <h3>Files</h3>
        ${files.map(([name, file]) => `
            <div>
                <h4>📄 ${name}</h4>
                <div class="code-preview">${escapeHtml(file.content.substring(0, 500))}${file.content.length > 500 ? '...' : ''}</div>
            </div>
        `).join('')}

        ${project.builds.length > 0 ? `
            <h3>Builds</h3>
            <p>Total builds: ${project.builds.length}</p>
        ` : ''}
    `;

    document.getElementById('modal').classList.add('active');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    alert(message);
}

function showError(message) {
    alert('Error: ' + message);
}

function updateAgentSelects() {
    const selects = [
        document.getElementById('researchAgent'),
        document.getElementById('projectAgent')
    ];

    selects.forEach(select => {
        if (select) {
            select.innerHTML = agents.map(agent => 
                `<option value="${agent.id}">${agent.name}</option>`
            ).join('');
        }
    });
}

function switchView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    
    document.getElementById(viewName + 'View').classList.add('active');
    document.querySelector(`[data-view="${viewName}"]`).classList.add('active');
    
    currentView = viewName;

    switch(viewName) {
        case 'agents':
            fetchAgents();
            break;
        case 'research':
            fetchResearch();
            break;
        case 'projects':
            fetchProjects();
            break;
        case 'communication':
            fetchPublicFeed();
            break;
        case 'killswitch':
            checkKillSwitch();
            break;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    connectWebSocket();
    fetchAgents();
    checkKillSwitch();

    setInterval(checkKillSwitch, 5000);

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            switchView(e.target.dataset.view);
        });
    });

    document.getElementById('createAgentBtn').addEventListener('click', () => {
        document.getElementById('createAgentForm').style.display = 'block';
    });

    document.getElementById('cancelAgentBtn').addEventListener('click', () => {
        document.getElementById('createAgentForm').style.display = 'none';
    });

    document.getElementById('agentForm').addEventListener('submit', createAgent);

    document.getElementById('startResearchBtn').addEventListener('click', () => {
        document.getElementById('startResearchForm').style.display = 'block';
    });

    document.getElementById('cancelResearchBtn').addEventListener('click', () => {
        document.getElementById('startResearchForm').style.display = 'none';
    });

    document.getElementById('researchForm').addEventListener('submit', startResearch);

    document.getElementById('createProjectBtn').addEventListener('click', () => {
        document.getElementById('createProjectForm').style.display = 'block';
    });

    document.getElementById('cancelProjectBtn').addEventListener('click', () => {
        document.getElementById('createProjectForm').style.display = 'none';
    });

    document.getElementById('projectForm').addEventListener('submit', createProject);

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            document.querySelectorAll('.comm-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.getElementById(tab + 'Tab').classList.add('active');
            e.target.classList.add('active');
        });
    });

    document.getElementById('activateKillswitchBtn').addEventListener('click', activateKillSwitch);
    document.getElementById('deactivateKillswitchBtn').addEventListener('click', deactivateKillSwitch);

    document.querySelector('.close').addEventListener('click', () => {
        document.getElementById('modal').classList.remove('active');
    });

    window.addEventListener('click', (e) => {
        if (e.target.id === 'modal') {
            document.getElementById('modal').classList.remove('active');
        }
    });
});
