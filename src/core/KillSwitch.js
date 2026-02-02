import EventEmitter from 'events';
import bcrypt from 'bcrypt';

export class KillSwitch extends EventEmitter {
  constructor() {
    super();
    this.active = false;
    this.activationHistory = [];
    this.authorizedKeys = new Set();
    this.emergencyContacts = [];
    
    if (process.env.KILL_SWITCH_SECRET) {
      this.setMasterKey(process.env.KILL_SWITCH_SECRET);
    }
  }

  async setMasterKey(key) {
    const hash = await bcrypt.hash(key, 10);
    this.authorizedKeys.add(hash);
  }

  async addAuthorizedKey(key) {
    const hash = await bcrypt.hash(key, 10);
    this.authorizedKeys.add(hash);
  }

  async verifyKey(key) {
    for (const hash of this.authorizedKeys) {
      if (await bcrypt.compare(key, hash)) {
        return true;
      }
    }
    return false;
  }

  async activate(key, reason = 'Manual activation') {
    if (this.authorizedKeys.size > 0 && !(await this.verifyKey(key))) {
      throw new Error('Unauthorized: Invalid kill switch key');
    }

    if (this.active) {
      return { success: false, message: 'Kill switch already active' };
    }

    this.active = true;
    const activation = {
      timestamp: new Date().toISOString(),
      reason,
      type: 'activation'
    };

    this.activationHistory.push(activation);
    this.emit('activated', activation);

    console.log(`[KILL SWITCH] ACTIVATED at ${activation.timestamp}`);
    console.log(`[KILL SWITCH] Reason: ${reason}`);

    this.notifyEmergencyContacts(activation);

    return { success: true, message: 'Kill switch activated', timestamp: activation.timestamp };
  }

  async deactivate(key, reason = 'Manual deactivation') {
    if (this.authorizedKeys.size > 0 && !(await this.verifyKey(key))) {
      throw new Error('Unauthorized: Invalid kill switch key');
    }

    if (!this.active) {
      return { success: false, message: 'Kill switch already inactive' };
    }

    this.active = false;
    const deactivation = {
      timestamp: new Date().toISOString(),
      reason,
      type: 'deactivation'
    };

    this.activationHistory.push(deactivation);
    this.emit('deactivated', deactivation);

    console.log(`[KILL SWITCH] DEACTIVATED at ${deactivation.timestamp}`);
    console.log(`[KILL SWITCH] Reason: ${reason}`);

    this.notifyEmergencyContacts(deactivation);

    return { success: true, message: 'Kill switch deactivated', timestamp: deactivation.timestamp };
  }

  isActive() {
    return this.active;
  }

  getStatus() {
    return {
      active: this.active,
      lastActivation: this.getLastActivation(),
      activationCount: this.activationHistory.filter(h => h.type === 'activation').length,
      history: this.activationHistory.slice(-10)
    };
  }

  getLastActivation() {
    const activations = this.activationHistory.filter(h => h.type === 'activation');
    return activations.length > 0 ? activations[activations.length - 1] : null;
  }

  addEmergencyContact(contact) {
    this.emergencyContacts.push(contact);
  }

  notifyEmergencyContacts(event) {
    if (this.emergencyContacts.length === 0) {
      return;
    }

    console.log(`[KILL SWITCH] Notifying ${this.emergencyContacts.length} emergency contacts`);
    
    this.emergencyContacts.forEach(contact => {
      console.log(`[KILL SWITCH] Notification sent to: ${contact.name} (${contact.method})`);
    });

    this.emit('emergencyNotification', {
      event,
      contacts: this.emergencyContacts.length
    });
  }

  async autoActivateOnAnomalyDetection(anomaly) {
    const criticalAnomalies = [
      'unauthorized_access',
      'data_breach',
      'malicious_behavior',
      'system_compromise',
      'ethical_violation'
    ];

    if (criticalAnomalies.includes(anomaly.type)) {
      console.log(`[KILL SWITCH] Critical anomaly detected: ${anomaly.type}`);
      await this.activate('auto', `Automatic activation due to: ${anomaly.description}`);
    }
  }

  scheduleAutoDeactivation(delayMs) {
    if (!this.active) {
      throw new Error('Cannot schedule auto-deactivation when kill switch is not active');
    }

    setTimeout(async () => {
      if (this.active) {
        await this.deactivate('auto', 'Scheduled automatic deactivation');
      }
    }, delayMs);

    return { scheduled: true, delayMs };
  }
}
