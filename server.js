import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { AgentManager } from './src/core/AgentManager.js';
import { ResearchEngine } from './src/core/ResearchEngine.js';
import { CodeExecutor } from './src/core/CodeExecutor.js';
import { KillSwitch } from './src/core/KillSwitch.js';
import { CommunicationHub } from './src/core/CommunicationHub.js';
import { apiRouter } from './src/routes/api.js';

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

const agentManager = new AgentManager();
const researchEngine = new ResearchEngine();
const codeExecutor = new CodeExecutor();
const killSwitch = new KillSwitch();
const communicationHub = new CommunicationHub(wss);

app.locals.services = {
  agentManager,
  researchEngine,
  codeExecutor,
  killSwitch,
  communicationHub
};

app.use('/api', apiRouter);

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/public/index.html');
});

wss.on('connection', (ws) => {
  console.log('New WebSocket connection established');
  
  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      if (killSwitch.isActive()) {
        ws.send(JSON.stringify({
          type: 'error',
          message: 'System is currently disabled by kill switch'
        }));
        return;
      }
      
      await communicationHub.handleMessage(ws, data);
    } catch (error) {
      console.error('WebSocket message error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: error.message
      }));
    }
  });
  
  ws.on('close', () => {
    communicationHub.handleDisconnection(ws);
  });
});

killSwitch.on('activated', () => {
  console.log('KILL SWITCH ACTIVATED - Shutting down all agents');
  agentManager.deactivateAllAgents();
  communicationHub.broadcast({
    type: 'system',
    message: 'Kill switch activated - All agents deactivated'
  });
});

killSwitch.on('deactivated', () => {
  console.log('Kill switch deactivated - System resuming');
  communicationHub.broadcast({
    type: 'system',
    message: 'Kill switch deactivated - System resumed'
  });
});

server.listen(PORT, () => {
  console.log(`AI Agent Network server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  agentManager.deactivateAllAgents();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
