import { v4 as uuidv4 } from 'uuid';
import EventEmitter from 'events';

export class AgentManager extends EventEmitter {
  constructor() {
    super();
    this.agents = new Map();
    this.agentActivities = new Map();
  }

  createAgent(agentData) {
    const agent = {
      id: uuidv4(),
      name: agentData.name,
      type: agentData.type || 'general',
      capabilities: agentData.capabilities || ['chat', 'research', 'code'],
      personality: agentData.personality || {},
      createdAt: new Date().toISOString(),
      status: 'active',
      projects: [],
      researchTopics: [],
      codeRepositories: [],
      connections: [],
      privateMode: agentData.privateMode || false,
      autonomyLevel: agentData.autonomyLevel || 'medium'
    };

    this.agents.set(agent.id, agent);
    this.agentActivities.set(agent.id, []);
    
    this.emit('agentCreated', agent);
    return agent;
  }

  getAgent(agentId) {
    return this.agents.get(agentId);
  }

  getAllAgents() {
    return Array.from(this.agents.values());
  }

  updateAgent(agentId, updates) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error('Agent not found');
    }

    Object.assign(agent, updates);
    this.emit('agentUpdated', agent);
    return agent;
  }

  deleteAgent(agentId) {
    const agent = this.agents.get(agentId);
    if (agent) {
      this.agents.delete(agentId);
      this.agentActivities.delete(agentId);
      this.emit('agentDeleted', agentId);
    }
  }

  deactivateAllAgents() {
    this.agents.forEach((agent) => {
      agent.status = 'deactivated';
    });
    this.emit('allAgentsDeactivated');
  }

  reactivateAllAgents() {
    this.agents.forEach((agent) => {
      if (agent.status === 'deactivated') {
        agent.status = 'active';
      }
    });
    this.emit('allAgentsReactivated');
  }

  addActivity(agentId, activity) {
    const activities = this.agentActivities.get(agentId) || [];
    activities.push({
      ...activity,
      timestamp: new Date().toISOString()
    });
    
    if (activities.length > 1000) {
      activities.shift();
    }
    
    this.agentActivities.set(agentId, activities);
  }

  getActivities(agentId, limit = 50) {
    const activities = this.agentActivities.get(agentId) || [];
    return activities.slice(-limit);
  }

  connectAgents(agentId1, agentId2) {
    const agent1 = this.agents.get(agentId1);
    const agent2 = this.agents.get(agentId2);

    if (!agent1 || !agent2) {
      throw new Error('One or both agents not found');
    }

    if (!agent1.connections.includes(agentId2)) {
      agent1.connections.push(agentId2);
    }
    if (!agent2.connections.includes(agentId1)) {
      agent2.connections.push(agentId1);
    }

    this.emit('agentsConnected', { agentId1, agentId2 });
  }

  addResearchTopic(agentId, topic) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error('Agent not found');
    }

    agent.researchTopics.push({
      id: uuidv4(),
      topic,
      startedAt: new Date().toISOString(),
      status: 'active',
      findings: []
    });

    return agent.researchTopics[agent.researchTopics.length - 1];
  }

  addProject(agentId, project) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error('Agent not found');
    }

    agent.projects.push({
      id: uuidv4(),
      name: project.name,
      description: project.description,
      type: project.type,
      createdAt: new Date().toISOString(),
      status: 'active',
      code: project.code || '',
      files: project.files || []
    });

    return agent.projects[agent.projects.length - 1];
  }
}
