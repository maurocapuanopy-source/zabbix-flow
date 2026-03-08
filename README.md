# Zabbix Flow Orchestrator

A modern, visual flow orchestrator for Zabbix, built with Vite and ready for Vercel.

## Features

- **Visual Canvas**: Drag-and-drop interface for designing Zabbix monitoring flows.
- **AI-Powered**: Integrated AI assistant for node configuration and flow generation.
- **Modular Design**: Separated concerns (HTML/CSS/JS) for better maintainability.
- **Vercel Ready**: Includes serverless functions for secure AI API interaction.
- **Monitoring Tools**: Built-in logs, real-time metrics, and live simulation mode.

## Tech Stack

- **Frontend**: Vanilla JavaScript, CSS3, HTML5
- **Build Tool**: Vite
- **Backend**: Vercel Serverless Functions (Node.js)
- **AI**: Anthropic Claude 3.5 Sonnet (via proxy)

## Getting Started

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd zabbix-flow
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file or set the following in Vercel:
   `ANTHROPIC_API_KEY=your_api_key_here`

4. **Run development server**:
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

## Project Structure

- `index.html`: Main application entry point.
- `src/main.js`: Core application logic and state management.
- `src/style.css`: Application styling.
- `api/generate-flow.js`: Vercel serverless function for AI requests.
- `package.json`: Project dependencies and scripts.

## Deployment

Simply connect your repository to Vercel. Ensure the `ANTHROPIC_API_KEY` environment variable is set in your Vercel project settings.
