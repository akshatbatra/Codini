# Codini

**Cloud-Native Gemini Agent Swarm for Software Development**

Codini dispatches containerized Gemini CLI agents powered by Gemini 3.1 with GitHub MCP and deep, agent-generated context. Built for PMs and engineers who want results—not terminal setup.

## 🚀 Overview

Codini is a cloud-native platform that spins up an agent swarm of containerized Gemini CLI instances, each running the Gemini 3.1 model. Agents connect to your GitHub repositories via the Model Context Protocol (MCP), browse and document your codebase, and execute spec-driven tasks—all without any local setup.

### Key Features

- **🤖 Gemini 3.1 Agent Swarm**: Four specialized agents, each running Gemini 3.1 in isolated containers
  - **Designer**: Architecture and system design
  - **Implementor**: Code implementation and feature development
  - **Reviewer**: Code review and quality assurance
  - **Debugger**: Issue identification and debugging

- **📚 Agent-Generated Deep Context**: Gemini CLI agents browse your repository and produce intelligent, browsable documentation automatically
- **☁️ Containerized Cloud Execution**: Each agent runs in its own Docker container with full Gemini CLI integration
- **🔗 GitHub MCP**: Model Context Protocol gives agents native access to repos, PRs, issues, and commits
- **🔄 Spec-Driven Development**: Transform specifications into working code
- **🎯 Context-Aware**: Agents start with full project understanding—no wasted tokens on codebase comprehension

## 🏗️ Architecture

The platform consists of two main components:

### Frontend (Astro + React)
- Modern web interface built with Astro and React
- Styled with Tailwind CSS and DaisyUI
- Interactive workspace for managing agents and viewing documentation

### Backend (Agent Service)
- Node.js/Express API orchestrating Gemini CLI containers
- Each agent task spins up an isolated Docker container running Gemini CLI with the Gemini 3.1 model
- GitHub MCP integration for repository operations (PRs, commits, issues)
- Agent-generated documentation pipeline

![Codini Architecture](public/architecture.svg)

## 📋 Prerequisites

- Node.js >= 22.12.0
- npm or yarn
- Docker (for Agent Service deployment)
- Gemini API key (for Gemini 3.1 model access)

## 🛠️ Installation

### Frontend Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Agent Service Setup

```bash
# Navigate to agentcloud directory
cd agentcloud

# Install dependencies
npm install

# Start the service
npm start
```

### Docker Deployment

```bash
# Build and run Agent Service container
cd agentcloud
docker build -t agentcloud .
docker run -p 3000:3000 agentcloud
```

## 📁 Project Structure

```
workspace/
├── src/
│   ├── components/          # React components
│   │   ├── AgentsSection.tsx
│   │   ├── Codini.tsx
│   │   ├── ContextPanel.tsx
│   │   └── Hero.tsx
│   ├── pages/              # Astro pages and API routes
│   │   ├── api/            # API endpoints
│   │   │   ├── agent-prompts.ts
│   │   │   ├── agent-tasks.ts
│   │   │   ├── commit-test.ts
│   │   │   ├── generate-docs.ts
│   │   │   └── context-docs.ts
│   │   ├── app.astro       # Main application page
│   │   └── index.astro     # Landing page
│   ├── lib/                # Utility libraries
│   │   ├── agentTaskJobs.ts
│   │   ├── docGenerationJobs.ts
│   │   └── githubDocsStore.ts
│   └── styles/             # Global styles
├── agentcloud/               # Cloud service backend
│   ├── server.js           # Express server
│   ├── GeminiCliExecutor.js # Gemini CLI integration
│   ├── Dockerfile          # Container configuration
│   └── scripts/            # Deployment scripts
└── public/                 # Static assets
    └── *.svg               # Agent and architecture diagrams
```

## 🎯 Usage

### Launching the Platform

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser to `http://localhost:4321`

3. Click "Launch Platform" to access the main workspace

### Working with Agents

1. **Connect Repository**: Link your GitHub repository to the platform
2. **Generate Documentation**: Gemini 3.1 CLI spins up in a container and analyzes your codebase, producing browsable documentation
3. **Dispatch Agents**: Select a specialized agent and provide task specifications
4. **Monitor Progress**: Track agent execution in real-time
5. **Review Results**: Examine generated code, reviews, or debugging insights

### API Endpoints

- `POST /api/agent-tasks` - Create and dispatch agent tasks
- `GET /api/agent-tasks/status` - Check task status
- `POST /api/generate-docs` - Generate project documentation
- `GET /api/generate-docs/status` - Check documentation generation status
- `POST /api/commit-test` - Test commit operations
- `GET /api/context-docs` - Retrieve context documentation

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory for the frontend:

```env
AGENT_SERVICE_BASE_URL=http://localhost:3000
```

Create a `.env` file in the `agentcloud/` directory for the backend:

```env
GEMINI_API_KEY=your_api_key
GEMINI_CLI_TRUST_WORKSPACE=true
PORT=3000
```

### Agent Service Configuration

Configure MCP settings in `agentcloud/mcp_settings.json`. Set Gemini authentication through `GEMINI_API_KEY`. The agent service uses the Gemini 3.1 model for all CLI agent executions.

## 🧪 Development

### Available Commands

| Command | Action |
|---------|--------|
| `npm run dev` | Start local dev server at `localhost:4321` |
| `npm run build` | Build production site to `./dist/` |
| `npm run preview` | Preview production build locally |
| `npm run astro ...` | Run Astro CLI commands |

### Tech Stack

- **Frontend**: Astro, React 19, TypeScript
- **Styling**: Tailwind CSS 4, DaisyUI
- **Backend**: Node.js, Express
- **AI Model**: Gemini 3.1 via Gemini CLI
- **Documentation**: Astro Starlight, Marked
- **Containerization**: Docker

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🔗 Links

- [Astro Documentation](https://docs.astro.build)
- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)

## 💡 Support

For questions and support, please open an issue in the repository.

---

Built with ❤️ using Astro, React, and Gemini 3.1
