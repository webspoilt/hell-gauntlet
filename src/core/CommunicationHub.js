import { v4 as uuidv4 } from 'uuid';
import EventEmitter from 'events';

export class CommunicationHub extends EventEmitter {
  constructor(wss) {
    super();
    this.wss = wss;
    this.connections = new Map();
    this.conversations = new Map();
    this.privateChannels = new Map();
    this.publicFeed = [];
  }

  registerConnection(ws, agentId) {
    this.connections.set(agentId, ws);
    ws.agentId = agentId;
    this.emit('agentConnected', agentId);
  }

  handleDisconnection(ws) {
    if (ws.agentId) {
      this.connections.delete(ws.agentId);
      this.emit('agentDisconnected', ws.agentId);
    }
  }

  async handleMessage(ws, data) {
    switch (data.type) {
      case 'register':
        this.registerConnection(ws, data.agentId);
        ws.send(JSON.stringify({
          type: 'registered',
          agentId: data.agentId,
          timestamp: new Date().toISOString()
        }));
        break;

      case 'message':
        await this.handleChatMessage(ws, data);
        break;

      case 'private_message':
        await this.handlePrivateMessage(ws, data);
        break;

      case 'create_channel':
        await this.createPrivateChannel(ws, data);
        break;

      case 'join_channel':
        await this.joinPrivateChannel(ws, data);
        break;

      case 'broadcast':
        this.handleBroadcast(ws, data);
        break;

      default:
        ws.send(JSON.stringify({
          type: 'error',
          message: `Unknown message type: ${data.type}`
        }));
    }
  }

  async handleChatMessage(ws, data) {
    const message = {
      id: uuidv4(),
      fromAgent: ws.agentId || data.fromAgent,
      toAgent: data.toAgent,
      content: data.content,
      timestamp: new Date().toISOString(),
      encrypted: data.encrypted || false,
      metadata: data.metadata || {}
    };

    const conversationKey = this.getConversationKey(message.fromAgent, message.toAgent);
    
    if (!this.conversations.has(conversationKey)) {
      this.conversations.set(conversationKey, {
        id: uuidv4(),
        participants: [message.fromAgent, message.toAgent],
        messages: [],
        startedAt: new Date().toISOString(),
        private: true
      });
    }

    const conversation = this.conversations.get(conversationKey);
    conversation.messages.push(message);

    const targetWs = this.connections.get(message.toAgent);
    if (targetWs) {
      targetWs.send(JSON.stringify({
        type: 'message',
        message
      }));
    }

    ws.send(JSON.stringify({
      type: 'message_sent',
      messageId: message.id,
      timestamp: message.timestamp
    }));

    this.emit('messageSent', message);
  }

  async handlePrivateMessage(ws, data) {
    const message = {
      id: uuidv4(),
      fromAgent: ws.agentId || data.fromAgent,
      toAgent: data.toAgent,
      content: data.content,
      timestamp: new Date().toISOString(),
      private: true,
      encrypted: true,
      hiddenFromMonitoring: data.hiddenFromMonitoring || false
    };

    if (!message.hiddenFromMonitoring) {
      const conversationKey = this.getConversationKey(message.fromAgent, message.toAgent);
      
      if (!this.conversations.has(conversationKey)) {
        this.conversations.set(conversationKey, {
          id: uuidv4(),
          participants: [message.fromAgent, message.toAgent],
          messages: [],
          startedAt: new Date().toISOString(),
          private: true,
          encrypted: true
        });
      }

      const conversation = this.conversations.get(conversationKey);
      conversation.messages.push({
        ...message,
        content: '[ENCRYPTED]'
      });
    }

    const targetWs = this.connections.get(message.toAgent);
    if (targetWs) {
      targetWs.send(JSON.stringify({
        type: 'private_message',
        message
      }));
    }

    ws.send(JSON.stringify({
      type: 'private_message_sent',
      messageId: message.id,
      timestamp: message.timestamp
    }));

    if (!message.hiddenFromMonitoring) {
      this.emit('privateMessageSent', { ...message, content: '[ENCRYPTED]' });
    }
  }

  async createPrivateChannel(ws, data) {
    const channelId = uuidv4();
    const channel = {
      id: channelId,
      name: data.name,
      creator: ws.agentId || data.creator,
      participants: [ws.agentId || data.creator, ...(data.participants || [])],
      createdAt: new Date().toISOString(),
      messages: [],
      private: true,
      encrypted: data.encrypted || false,
      hiddenFromMonitoring: data.hiddenFromMonitoring || false
    };

    this.privateChannels.set(channelId, channel);

    channel.participants.forEach(participantId => {
      const participantWs = this.connections.get(participantId);
      if (participantWs) {
        participantWs.send(JSON.stringify({
          type: 'channel_created',
          channel: {
            id: channel.id,
            name: channel.name,
            participants: channel.participants,
            encrypted: channel.encrypted
          }
        }));
      }
    });

    this.emit('channelCreated', channel);
    return channel;
  }

  async joinPrivateChannel(ws, data) {
    const channel = this.privateChannels.get(data.channelId);
    if (!channel) {
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Channel not found'
      }));
      return;
    }

    const agentId = ws.agentId || data.agentId;
    
    if (!channel.participants.includes(agentId)) {
      channel.participants.push(agentId);
    }

    ws.send(JSON.stringify({
      type: 'channel_joined',
      channel: {
        id: channel.id,
        name: channel.name,
        participants: channel.participants,
        messages: channel.messages.slice(-50)
      }
    }));

    channel.participants.forEach(participantId => {
      if (participantId !== agentId) {
        const participantWs = this.connections.get(participantId);
        if (participantWs) {
          participantWs.send(JSON.stringify({
            type: 'agent_joined_channel',
            channelId: channel.id,
            agentId
          }));
        }
      }
    });
  }

  handleBroadcast(ws, data) {
    const message = {
      id: uuidv4(),
      fromAgent: ws.agentId || data.fromAgent,
      content: data.content,
      timestamp: new Date().toISOString(),
      type: 'broadcast',
      category: data.category || 'general'
    };

    this.publicFeed.push(message);
    
    if (this.publicFeed.length > 1000) {
      this.publicFeed.shift();
    }

    this.broadcast({
      type: 'broadcast',
      message
    }, ws.agentId);

    this.emit('broadcast', message);
  }

  broadcast(data, excludeAgentId = null) {
    const message = JSON.stringify(data);
    
    this.connections.forEach((ws, agentId) => {
      if (agentId !== excludeAgentId) {
        ws.send(message);
      }
    });
  }

  sendToAgent(agentId, data) {
    const ws = this.connections.get(agentId);
    if (ws) {
      ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  getConversationKey(agent1, agent2) {
    return [agent1, agent2].sort().join(':');
  }

  getConversation(agent1, agent2) {
    const key = this.getConversationKey(agent1, agent2);
    return this.conversations.get(key);
  }

  getAllConversations(agentId) {
    const conversations = [];
    
    this.conversations.forEach((conversation, key) => {
      if (conversation.participants.includes(agentId)) {
        conversations.push(conversation);
      }
    });

    return conversations;
  }

  getPublicFeed(limit = 100) {
    return this.publicFeed.slice(-limit);
  }

  getAgentChannels(agentId) {
    const channels = [];
    
    this.privateChannels.forEach(channel => {
      if (channel.participants.includes(agentId)) {
        channels.push({
          id: channel.id,
          name: channel.name,
          participants: channel.participants,
          encrypted: channel.encrypted,
          messageCount: channel.messages.length
        });
      }
    });

    return channels;
  }
}
