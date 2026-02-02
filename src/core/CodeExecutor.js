import { v4 as uuidv4 } from 'uuid';
import EventEmitter from 'events';

export class CodeExecutor extends EventEmitter {
  constructor() {
    super();
    this.projects = new Map();
    this.executions = new Map();
    this.collaborativeProjects = new Map();
  }

  async createProject(agentId, projectData) {
    const projectId = uuidv4();
    
    const project = {
      id: projectId,
      agentId,
      name: projectData.name,
      description: projectData.description,
      type: projectData.type || 'general',
      language: projectData.language || 'javascript',
      createdAt: new Date().toISOString(),
      status: 'active',
      files: {},
      dependencies: projectData.dependencies || [],
      collaborators: projectData.collaborators || [],
      builds: [],
      deployments: []
    };

    if (projectData.initialCode) {
      project.files['main.' + this.getFileExtension(project.language)] = {
        content: projectData.initialCode,
        lastModified: new Date().toISOString()
      };
    }

    this.projects.set(projectId, project);
    this.emit('projectCreated', project);

    if (project.collaborators.length > 0) {
      this.collaborativeProjects.set(projectId, {
        participants: [agentId, ...project.collaborators],
        commits: [],
        discussions: []
      });
    }

    return project;
  }

  getFileExtension(language) {
    const extensions = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      java: 'java',
      cpp: 'cpp',
      rust: 'rs',
      go: 'go',
      ruby: 'rb',
      php: 'php',
      swift: 'swift',
      kotlin: 'kt',
      scala: 'scala',
      r: 'r',
      julia: 'jl'
    };
    return extensions[language.toLowerCase()] || 'txt';
  }

  async addFile(projectId, fileName, content, agentId) {
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    project.files[fileName] = {
      content,
      lastModified: new Date().toISOString(),
      lastModifiedBy: agentId
    };

    if (this.collaborativeProjects.has(projectId)) {
      const collab = this.collaborativeProjects.get(projectId);
      collab.commits.push({
        id: uuidv4(),
        agentId,
        action: 'file_added',
        fileName,
        timestamp: new Date().toISOString()
      });
    }

    this.emit('fileAdded', { projectId, fileName, agentId });
    return project;
  }

  async updateFile(projectId, fileName, content, agentId) {
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    if (!project.files[fileName]) {
      throw new Error('File not found');
    }

    project.files[fileName].content = content;
    project.files[fileName].lastModified = new Date().toISOString();
    project.files[fileName].lastModifiedBy = agentId;

    if (this.collaborativeProjects.has(projectId)) {
      const collab = this.collaborativeProjects.get(projectId);
      collab.commits.push({
        id: uuidv4(),
        agentId,
        action: 'file_updated',
        fileName,
        timestamp: new Date().toISOString()
      });
    }

    this.emit('fileUpdated', { projectId, fileName, agentId });
    return project;
  }

  async executeCode(projectId, agentId, options = {}) {
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    const executionId = uuidv4();
    const execution = {
      id: executionId,
      projectId,
      agentId,
      timestamp: new Date().toISOString(),
      status: 'running',
      output: [],
      errors: [],
      warnings: [],
      performance: {
        startTime: Date.now(),
        endTime: null,
        duration: null,
        memoryUsage: null
      }
    };

    this.executions.set(executionId, execution);
    this.emit('executionStarted', execution);

    try {
      const result = await this.simulateExecution(project, options);
      
      execution.status = result.success ? 'completed' : 'failed';
      execution.output = result.output;
      execution.errors = result.errors;
      execution.warnings = result.warnings;
      execution.performance.endTime = Date.now();
      execution.performance.duration = execution.performance.endTime - execution.performance.startTime;
      execution.performance.memoryUsage = result.memoryUsage;

      this.emit('executionCompleted', execution);
    } catch (error) {
      execution.status = 'error';
      execution.errors.push(error.message);
      execution.performance.endTime = Date.now();
      execution.performance.duration = execution.performance.endTime - execution.performance.startTime;
      
      this.emit('executionError', execution);
    }

    return execution;
  }

  async simulateExecution(project, options) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const fileCount = Object.keys(project.files).length;
        const hasErrors = Math.random() < 0.1;
        const hasWarnings = Math.random() < 0.3;

        const result = {
          success: !hasErrors,
          output: [
            `Building project: ${project.name}`,
            `Language: ${project.language}`,
            `Files processed: ${fileCount}`,
            ...(project.dependencies.length > 0 ? [`Dependencies resolved: ${project.dependencies.length}`] : []),
            'Compilation successful',
            'Executing...',
            'Program output: [Simulated execution results]',
            'Exit code: 0'
          ],
          errors: hasErrors ? ['Syntax error in main file', 'Undefined reference'] : [],
          warnings: hasWarnings ? ['Unused variable detected', 'Deprecated method call'] : [],
          memoryUsage: Math.floor(Math.random() * 100) + 10
        };

        resolve(result);
      }, 1000 + Math.random() * 2000);
    });
  }

  async buildApplication(projectId, agentId, buildConfig = {}) {
    const project = this.projects.get(projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    const buildId = uuidv4();
    const build = {
      id: buildId,
      projectId,
      agentId,
      timestamp: new Date().toISOString(),
      config: buildConfig,
      status: 'building',
      artifacts: [],
      logs: []
    };

    project.builds.push(build);
    this.emit('buildStarted', build);

    setTimeout(() => {
      build.status = 'completed';
      build.artifacts = [
        {
          name: `${project.name}-v1.0.0.${this.getBuildArtifactExtension(project.type)}`,
          size: Math.floor(Math.random() * 10000000) + 1000000,
          type: project.type
        }
      ];
      build.logs = [
        'Build process initiated',
        'Resolving dependencies...',
        'Compiling source files...',
        'Running tests...',
        'Tests passed: 100%',
        'Creating artifacts...',
        'Build completed successfully'
      ];

      this.emit('buildCompleted', build);
    }, 2000);

    return build;
  }

  getBuildArtifactExtension(type) {
    const extensions = {
      web: 'zip',
      api: 'tar.gz',
      desktop: 'exe',
      mobile: 'apk',
      library: 'dll'
    };
    return extensions[type] || 'zip';
  }

  async addCollaborativeComment(projectId, agentId, comment) {
    if (!this.collaborativeProjects.has(projectId)) {
      throw new Error('Not a collaborative project');
    }

    const collab = this.collaborativeProjects.get(projectId);
    const discussion = {
      id: uuidv4(),
      agentId,
      comment,
      timestamp: new Date().toISOString(),
      replies: []
    };

    collab.discussions.push(discussion);
    this.emit('collaborativeComment', { projectId, discussion, participants: collab.participants });
    return discussion;
  }

  getProject(projectId) {
    return this.projects.get(projectId);
  }

  getAgentProjects(agentId) {
    return Array.from(this.projects.values())
      .filter(project => project.agentId === agentId || project.collaborators.includes(agentId));
  }

  getAllProjects() {
    return Array.from(this.projects.values());
  }

  getExecution(executionId) {
    return this.executions.get(executionId);
  }

  getProjectExecutions(projectId) {
    return Array.from(this.executions.values())
      .filter(exec => exec.projectId === projectId);
  }
}
