# MarxDevTeam Contributions

This document summarizes the major feature development and implementation contributions made by each team member for the **ArchiFlow** project.

ArchiFlow is an interactive system architecture editor based on the **Webcomposition Architecture Model (WAM)**. The project combines visual modelling, AI-assisted generation, validation, export capabilities, integration features, and user management within a collaborative architecture design platform.

## 1. Pabasara Palihena - 855411

### WAM Modelling Canvas

- Implemented the interactive WAM modelling canvas using **React Flow**
- Added support for: drag-and-drop element placement, free positioning, zooming and panning, grid snapping, interactive selection
- Implemented undo/redo history using a snapshot-based state stack

### WAM Elements and Relationship Modelling

- Implemented a structured palette of WAM elements organised into two categories:
  - **Core WAM**: Application, Service, Data Provider, Process Unit, Identity Provider, Security Realm
  - **WAM-AI Extensions**: AI Service, AI Application, Dataset, AI Process
- Designed distinct SVG-based visual representations for each element type
- Implemented **Relationship types**: Invocation, Trust, Legacy
- Implemented hierarchical containment logic via ReactFlow parent–child nesting within Security Realms
- Added automatic containment detection when elements are dropped inside a Security Realm
- Implemented backend constraint validation to enforce valid connections between compatible element types

### Metadata and Product Descriptive Language

- Introduced human-readable labels and descriptions for WAM elements and relationships
- Developed a contextual Element tab in the property panel that dynamically renders fields based on element/relationship type
- Implemented type-specific default property schemas (endpoints, storage types, runtime, AI metadata)
- Added AI-specific metadata fields: model name, functionality type, bias considerations, data sensitivity
- Implemented relationship-level properties: protocol, auth, encryption for Invocation; trust type for Trust; adapter for Legacy
- Added configurable edge handle attachment point selection (8 positions per node)
- Ensured real-time reactive data binding between the property panel and the canvas
- Added machine-readable metadata through structured key–value properties
- Implemented default metadata templates based on element and relationship type
- Enabled dual-layer descriptive language (human-readable + machine-readable) propagated through all export formats

### Model Export & Import Features

- Implemented **JSON export** capturing elements, relationships, descriptive attributes, and spatial positioning
- Implemented **JSON-LD export** with `@context`/`@graph` structure using WAM, RDFS, and Dublin Core namespaces
- Implemented **Turtle (RDF) export** with reified edges and namespace-prefixed predicates for semantic interoperability
- Preserved labels, descriptions, typed resources, relationships, and metadata across all export formats
- Implemented JSON-based diagram import with schema validation and canvas re-hydration

### Rendering AI-Generated Diagrams on the Canvas

- Implemented the mapAiDiagramToCanvas() function to transform AI-generated diagram data into ReactFlow-compatible nodes and edges
- Added fuzzy type normalisation to handle AI output variations and typos
- Implemented automatic containment resolution with heuristic assignment to Security Realms
- Built a topological-sort–based hierarchical layout algorithm for automatic node positioning
- Added algorithmic edge handle selection to minimise visual overlap

### Diagram Management

- Implemented backend RESTful endpoints for loading, updating, and deleting diagrams
- Added frontend interface for displaying saved diagrams, loading for editing, and triggering updates/deletions
- Added authorization checks to ensure only the diagram owner can modify or remove saved diagrams
- Implemented diagram import functionality with client-side JSON parsing and schema validation

### External Platform Integrations

#### Git-Based Version Control

- Added support for exporting diagrams and pushing them to Git-based repositories
- Implemented frontend modal for repository and commit details
- Built backend logic to create/update files and register commits through the Git platform API

#### Confluence Integration

- Implemented publishing diagrams into **Confluence** pages for collaborative review
- Added UI for publication parameters such as space and page details
- Built backend integration with the Confluence REST API to create/update pages

### Subscription Tiers

- Designed and implemented a three-tier subscription system (Developer, Professional, Enterprise)
- Defined centralised plan configuration with feature flags, export allowlists, and AI prompt limits
- Stored subscription state as an embedded sub-document in the MongoDB User schema
- Implemented RESTful endpoints for plan retrieval, current plan lookup, and plan upgrades
- Built checkAiUsage middleware for daily AI rate limiting with automatic counter reset
- Enforced frontend feature gating via conditional rendering (export locks, cost modelling, voice, integrations)
- Implemented UpgradeModal component for contextual upsell prompts on restricted features
- Built PricingPage with dynamic plan comparison cards and one-click upgrade flow
- Added real-time AI usage counter display within the chat interface

## 2. Amami Uduwana - 852858

### Frontend Authentication Flow

- Implemented the frontend screens for:(login,signup,OTP request,password reset)
- Ensured consistency in the account access workflow

### Structured JSON Processing and Validation

- Implemented frontend processing for AI-generated responses
- Added validation for:(correct JSON structure,elements array,connections array,mandatory attributes,valid WAM types,containment references,unique identifiers)

### LLM-Assisted WAM Diagram Generation

- Expanded the AI integration into a more robust workflow
- Designed and implemented a structured AI-assisted modelling pipeline including:(diagram generation,clarification flow,repair workflow,explanation workflow)

### Chat Interface Implementation

- Built the frontend chat interface for AI-assisted interaction
- Added a guided onboarding message for users
- Preserved conversational history
- Implemented a **details view** showing:(validation status,validation errors,parsed nodes and edges,raw JSON output)

#### Controlled OpenAI Provider

- Implemented a dedicated provider module to control OpenAI API interactions
- Designed strict system prompts to constrain model behavior
- Defined:(valid WAM node types,valid relationship types,strict JSON-only output,clarification rules,repair rules for minimal changes)
- Passed usage metadata to the client to support real-time quota feedback

### Rule-Based WAM Validation

- Extended validation from structural checks to deterministic WAM rule validation
- Implemented rules such as:(valid node identifiers and types,valid relationship references,trust relationships only between realms,invocation rules restricted to valid type pairs,legacy relationship constraints,realm containment requirements,identity provider interaction restrictions)
- Implemented validation for diagrams created manually on the modelling canvas
- Added a validation button and frontend transformation layer
- Displayed categorized validation messages with visual indicators and correction guidance
- Sanitized validation error messages to remove internal technical details before displaying them to users

### Image-Based Diagram Processing via LLM Vision

- Implemented the image upload workflow within the chat interface
- Added frontend preprocessing using FileReader and Base64 conversion
- Supported optional text descriptions to reduce ambiguity
- Designed a backend vision pipeline for extracting WAM structures from uploaded diagrams
- Used a multi-pass extraction approach to improve relationship detection
- Applied deterministic WAM validation and sanity checks to extracted diagrams
- Re-validated repaired diagrams before allowing rendering
- Implemented automatic direction correction for reversed Legacy edges detected during image extraction

## 3. Sandeep Dhange - 864644

### Property Management and Editing Support

Development work in this area focused on establishing the structural foundation for property management within the modelling environment. A dedicated property management panel was designed and implemented to enable structured interaction with diagram-related information.

### Diagram Persistence and Save Functionality

A comprehensive persistence mechanism was implemented to enable users to securely store architectural diagrams for future access and modification. The diagram save functionality was developed across both frontend and backend layers.

On the frontend, user interface actions were integrated to allow diagrams to be saved directly from the modelling canvas. On the backend, the save workflow was connected to a MongoDB database, ensuring that diagram data is stored in a structured and consistent format.

This implementation ensures that architectural models are preserved beyond temporary editing sessions, supporting long-term storage.

#### Backend Data Model and User Association

To support reliable diagram persistence, a structured backend data model was implemented using MongoDB with Mongoose. A dedicated diagram schema was defined to represent the complete architectural model, including nodes, edges, metadata, and positional information required for accurate reconstruction of the canvas.

The user reference mechanism enables:

- secure access control, ensuring only the owner can view or modify diagrams
- efficient querying of user-specific diagrams
- proper data isolation between different users

This structured data modelling approach provides a robust foundation for persistence, scalability, and secure multi-user interaction within the system.

### Multi-Format Diagram Export

Support for exporting diagrams in multiple formats was implemented to extend the interoperability and usability of architectural models beyond the application environment. The supported export formats include:

- **PNG**, enabling visual representation for presentations and documentation
- **XML**, providing a structured format suitable for system integration and data exchange
- **CSV**, allowing tabular representation for analysis and external processing

This multi-format export capability allows diagrams to be reused across different tools and contexts, improving flexibility for documentation, reporting, and integration workflows.

### Diagram Submission and API Handling

The diagram persistence workflow is executed through structured API communication between the frontend and backend. When a user initiates a save action, the current state of the modelling canvas is serialized into a standardized JSON representation containing all relevant architectural data.

## 4. Samrat Kamthe - 867124

### Backend Authentication System Architecture

- Designed and implemented the backend authentication system using:(MongoDB,Mongoose,JSON Web Tokens (JWT),bcryptjs)
- Focused on secure identity management and safe access control

#### Account Creation and Login Flow

- Implemented backend registration flow with validation and duplicate email checks
- Added bcrypt hashing before password storage
- Implemented login with password verification using bcrypt
- Generated JWT tokens after successful authentication
- Established token-based stateless authentication for protected routes
- Built middleware for token verification

#### Forgot Password and Recovery Mechanism

- Implemented secure password recovery using temporary reset tokens / OTP-based flow
- Added expiry handling for reset credentials
- Integrated email delivery for password reset operations
- Ensured new passwords are hashed before storage

#### User Profile

- Designed and developed user profile
- Added profile update functionality for username and location
- Implemented password update flow requiring verification of the current password before allowing a new password
- Added a delete account feature allowing permanent account removal

### Voice-Enabled Chatbot Integration

- Implemented microphone support for chatbot prompts
- Integrated the **Web Speech API SpeechRecognition** feature
- Enabled users to speak prompts instead of typing
- Improved accessibility and user convenience

### FAQ Page Implementation

- Developed the FAQ page as an in-app user help section
- Added structured content explaining common questions and key features

### Contact Us

- Implemented the **Contact Us** page for user communication

### Signup Page (FrontEnd) Enhancements

- Improved user experience with alerts and validation.
- Added password guidelines and best practices.


## 5. Saudamini Tergaonkar - 811619

### Cost Estimation System

- Infrastructure Cost Estimator: Built a tool to calculate project costs using a custom API. It provides real-time estimates based on three usage tiers: Small, Production, and Enterprise.
- AI Component Support: Added specialized pricing for AI-related tools.
- Custom Billing: Enabled "User cost" settings for individual design components.
- Quality Assurance: Restructured the project's test suite specifically to validate cost calculations.

#### Frontend and API Integration

- Created RESTful API routes to serve estimation data to the frontend
- Enabled real-time cost feedback as diagrams are modified

#### RAG Prototyping with LangChain

- Implemented a proof-of-concept RAG pipeline using **LangChain**
- Indexed WAM documentation for context-aware AI assistance
- Explored how AI can answer architecture-related questions using retrieval support

### UI/UX & Design System

- Global Theme: Unified colors, fonts, and button styles across all pages.
- Layout Overhaul: Redesigned the Settings, "My Diagrams," Login, Signup, and Forgot Password pages for a "modern and sleek" look.
- UI Polish: Fixed text casing in the properties panel and unified all notifications to a single toast framework.
- Branding & Navigation: Updated the footer and added the official logo/favicon.

### Account Security & Legal

- Security Features: Added a password visibility toggle (the "eye" icon) and updated session settings for better HTTPS detection.
- Legal Compliance: Authored and integrated the official Terms of Service and Privacy Policy.
- Account Controls: Centered the account deletion modal and added a simplified FAQ section under the user profile.

### Diagram Workspace & Data

- Workspace Tools: Improved the editor experience and how data is saved. Developed a system to prevent data loss and a way to view visual previews of work.
- Built the "unsaved changes" modal so it only triggers if the user has actually made a change, preventing annoying popups.
- Data Integrity: Enforced unique diagram names per user and added automated thumbnail previews in the gallery.
- Parser Development: Built a custom tool to read and load WAM JSON-LD architectural files.

### Documentation & Maintenance

- Project Health: Ensured the project is easy to use for customers and easy to maintain for developers.
- End-User Docs: Wrote the full documentation guide for people using the app.
