import express from 'express';

export const apiRouter = express.Router();

apiRouter.post('/agents', async (req, res) => {
  try {
    const { agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const agent = agentManager.createAgent(req.body);
    res.status(201).json(agent);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/agents', async (req, res) => {
  try {
    const { agentManager } = req.app.locals.services;
    const agents = agentManager.getAllAgents();
    res.json(agents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/agents/:id', async (req, res) => {
  try {
    const { agentManager } = req.app.locals.services;
    const agent = agentManager.getAgent(req.params.id);
    
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    
    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.put('/agents/:id', async (req, res) => {
  try {
    const { agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const agent = agentManager.updateAgent(req.params.id, req.body);
    res.json(agent);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.delete('/agents/:id', async (req, res) => {
  try {
    const { agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    agentManager.deleteAgent(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/agents/:id/activities', async (req, res) => {
  try {
    const { agentManager } = req.app.locals.services;
    const limit = parseInt(req.query.limit) || 50;
    const activities = agentManager.getActivities(req.params.id, limit);
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/research', async (req, res) => {
  try {
    const { researchEngine, agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { agentId, topic, options } = req.body;
    const session = await researchEngine.startResearch(agentId, topic, options);
    
    agentManager.addActivity(agentId, {
      type: 'research_started',
      topic,
      sessionId: session.id
    });

    res.status(201).json(session);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/research/:sessionId', async (req, res) => {
  try {
    const { researchEngine } = req.app.locals.services;
    const session = researchEngine.getResearchSession(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Research session not found' });
    }
    
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/research/:sessionId/findings', async (req, res) => {
  try {
    const { researchEngine, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const finding = await researchEngine.addFinding(req.params.sessionId, req.body);
    res.status(201).json(finding);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.post('/research/:sessionId/experiments', async (req, res) => {
  try {
    const { researchEngine, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const experiment = await researchEngine.addExperiment(req.params.sessionId, req.body);
    res.status(201).json(experiment);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.post('/research/:sessionId/conclude', async (req, res) => {
  try {
    const { researchEngine, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const session = await researchEngine.concludeResearch(req.params.sessionId, req.body.conclusion);
    res.json(session);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/research/agent/:agentId', async (req, res) => {
  try {
    const { researchEngine } = req.app.locals.services;
    const research = researchEngine.getAgentResearch(req.params.agentId);
    res.json(research);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/knowledge', async (req, res) => {
  try {
    const { researchEngine } = req.app.locals.services;
    const query = req.query.q || '';
    const results = researchEngine.searchKnowledgeBase(query);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/projects', async (req, res) => {
  try {
    const { codeExecutor, agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { agentId, ...projectData } = req.body;
    const project = await codeExecutor.createProject(agentId, projectData);
    
    agentManager.addActivity(agentId, {
      type: 'project_created',
      projectId: project.id,
      projectName: project.name
    });

    res.status(201).json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/projects', async (req, res) => {
  try {
    const { codeExecutor } = req.app.locals.services;
    const projects = codeExecutor.getAllProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/projects/:id', async (req, res) => {
  try {
    const { codeExecutor } = req.app.locals.services;
    const project = codeExecutor.getProject(req.params.id);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/projects/:id/files', async (req, res) => {
  try {
    const { codeExecutor, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { fileName, content, agentId } = req.body;
    const project = await codeExecutor.addFile(req.params.id, fileName, content, agentId);
    res.json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.put('/projects/:id/files/:fileName', async (req, res) => {
  try {
    const { codeExecutor, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { content, agentId } = req.body;
    const project = await codeExecutor.updateFile(req.params.id, req.params.fileName, content, agentId);
    res.json(project);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.post('/projects/:id/execute', async (req, res) => {
  try {
    const { codeExecutor, agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { agentId, options } = req.body;
    const execution = await codeExecutor.executeCode(req.params.id, agentId, options);
    
    agentManager.addActivity(agentId, {
      type: 'code_executed',
      projectId: req.params.id,
      executionId: execution.id,
      status: execution.status
    });

    res.json(execution);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.post('/projects/:id/build', async (req, res) => {
  try {
    const { codeExecutor, agentManager, killSwitch } = req.app.locals.services;
    
    if (killSwitch.isActive()) {
      return res.status(503).json({ error: 'System disabled by kill switch' });
    }

    const { agentId, buildConfig } = req.body;
    const build = await codeExecutor.buildApplication(req.params.id, agentId, buildConfig);
    
    agentManager.addActivity(agentId, {
      type: 'application_built',
      projectId: req.params.id,
      buildId: build.id
    });

    res.json(build);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

apiRouter.get('/projects/agent/:agentId', async (req, res) => {
  try {
    const { codeExecutor } = req.app.locals.services;
    const projects = codeExecutor.getAgentProjects(req.params.agentId);
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/killswitch/activate', async (req, res) => {
  try {
    const { killSwitch } = req.app.locals.services;
    const { key, reason } = req.body;
    
    const result = await killSwitch.activate(key, reason);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

apiRouter.post('/killswitch/deactivate', async (req, res) => {
  try {
    const { killSwitch } = req.app.locals.services;
    const { key, reason } = req.body;
    
    const result = await killSwitch.deactivate(key, reason);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

apiRouter.get('/killswitch/status', async (req, res) => {
  try {
    const { killSwitch } = req.app.locals.services;
    const status = killSwitch.getStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/feed', async (req, res) => {
  try {
    const { communicationHub } = req.app.locals.services;
    const limit = parseInt(req.query.limit) || 100;
    const feed = communicationHub.getPublicFeed(limit);
    res.json(feed);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/conversations/:agentId', async (req, res) => {
  try {
    const { communicationHub } = req.app.locals.services;
    const conversations = communicationHub.getAllConversations(req.params.agentId);
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/channels/:agentId', async (req, res) => {
  try {
    const { communicationHub } = req.app.locals.services;
    const channels = communicationHub.getAgentChannels(req.params.agentId);
    res.json(channels);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
