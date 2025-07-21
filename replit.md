# replit.md

## Overview

This is a full-stack web application for PC configuration management and deployment, featuring a React frontend with TypeScript, Express.js backend, and PostgreSQL database with Drizzle ORM. The system includes advanced voice control capabilities, multi-device orchestration, and AI-powered threat analysis for enterprise device management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with custom configuration
- **Styling**: TailwindCSS with shadcn/ui components
- **State Management**: TanStack React Query for server state
- **Routing**: Wouter for client-side routing
- **UI Components**: Radix UI primitives with custom styling

### Backend Architecture
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js with middleware for logging and error handling
- **Authentication**: Replit Auth with OpenID Connect integration
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple
- **WebSocket Support**: Built-in WebSocket server for real-time communication

### Database Layer
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with TypeScript schema definitions
- **Migrations**: Drizzle Kit for schema management
- **Connection**: Connection pooling with @neondatabase/serverless

## Key Components

### Authentication System
- **Provider**: Replit Auth with OIDC discovery
- **Strategy**: Passport.js integration with session-based authentication
- **Security**: HTTP-only cookies with secure settings for production
- **User Management**: Automatic user upsert on authentication

### Device Management
- **Multi-platform Support**: Windows, macOS, Linux device management
- **Status Tracking**: Real-time device status (online, offline, syncing, updating)
- **Network Information**: IP/MAC address tracking and device identification
- **Voice Control Integration**: Advanced voice command processing and device orchestration

### Configuration System
- **Version Control**: Git-like versioning for device configurations
- **Deployment Pipeline**: Multi-device configuration deployment with rollback support
- **Package Management**: Cross-platform software package installation and management
- **Template System**: Reusable configuration templates

### AI-Powered Features
- **Voice Processing**: Real-time voice command recognition and processing
- **Threat Analysis**: AI-powered security threat detection and analysis
- **Multi-device Orchestration**: Intelligent command distribution across device networks
- **Biometric Authentication**: Voice and face recognition for security verification

### Advanced Voice Features
- **Ambient Network**: Multi-device voice relay and handoff capabilities
- **Subsonic Mapping**: Device positioning using subsonic audio triangulation
- **Discreet Activation**: Background listening with privacy controls
- **Google Integration**: Integration with Google Home and Cast devices

## Data Flow

1. **Authentication Flow**: User authenticates via Replit Auth → Session created → User data stored/updated
2. **Device Registration**: Devices connect → Registration process → Status tracking begins
3. **Configuration Management**: Configurations created → Version controlled → Deployed to target devices
4. **Voice Command Flow**: Voice input → AI processing → Threat analysis → Multi-device execution
5. **Real-time Updates**: WebSocket connections maintain live device status and command feedback

## External Dependencies

### Authentication & Security
- **Replit Auth**: Primary authentication provider with OIDC
- **Passport.js**: Authentication middleware and strategy management
- **connect-pg-simple**: Session storage in PostgreSQL

### Database & ORM
- **PostgreSQL**: Primary database (Neon serverless compatible)
- **Drizzle ORM**: Type-safe database operations and schema management
- **@neondatabase/serverless**: Serverless PostgreSQL client with connection pooling

### AI & Voice Processing
- **@anthropic-ai/sdk**: AI-powered threat analysis and natural language processing
- **Web Speech API**: Browser-based voice recognition (client-side)
- **Custom Voice Processing**: Server-side voice command analysis and routing

### UI & Frontend
- **shadcn/ui**: Pre-built accessible UI components
- **Radix UI**: Headless UI primitives for complex components
- **TanStack React Query**: Server state management and caching
- **Tailwind CSS**: Utility-first CSS framework with custom design system

### Development & Build
- **Vite**: Fast build tool with HMR and optimized production builds
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Fast JavaScript/TypeScript bundler for production

## Deployment Strategy

### Development Environment
- **Hot Reload**: Vite dev server with backend proxy
- **Database**: Local PostgreSQL or Neon development database
- **Environment Variables**: DATABASE_URL, SESSION_SECRET, REPL_ID, ISSUER_URL

### Production Build
- **Frontend**: Static build output to `dist/public`
- **Backend**: ESBuild bundle to `dist/index.js`
- **Database**: Production PostgreSQL with connection pooling
- **Session Storage**: PostgreSQL-backed sessions with TTL management

### Key Features
- **Cross-platform Compatibility**: Supports Windows, macOS, and Linux devices
- **Offline-first Design**: Local configuration caching with sync capabilities
- **Real-time Monitoring**: WebSocket-based device status and activity tracking
- **Enterprise Security**: Role-based access control and audit logging
- **Voice-first Interface**: Hands-free device management with AI-powered command processing
- **Multi-device Orchestration**: Coordinated actions across device fleets with rollback capabilities

## Recent Changes

### Security Updates (January 21, 2025)
- **Security Fix**: Updated Vite from 5.4.14 to 5.4.19 to patch CVE-2025-30208
  - **Impact**: Critical security vulnerability in build tool affecting file transformation and development server
  - **Risk Mitigated**: Potential code injection during build processes and malicious file processing
  - **Status**: ✓ Patched and verified working