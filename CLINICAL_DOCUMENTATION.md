# Clinical Management Suite - Technical Documentation & Reference

This technical publication outlines the structure, security boundaries, database interfaces, AI-powered clinician features, and testing validations integrated into **Medical Management Systems (MMS)**.

---

## 1. System Architechtural Design

MMS is built on a full-stack, single-port (`3000`) containerized Node.js/Express and React platform.

```
       [ Client Browser Workspace ]
                   │
                   ▼ (Unified Port 3000 API calls)
        [ Express Backend Server ]
        ├── Auth Gateway (Password SHA-256 Salt Validation)
        ├── Clinical Data Store (JSON Persistent Database)
        ├── Privacy Proxy (AES-256-CBC MRN Symm-Encryption Engine)
        └── Gemini Consultation Engine (@google/genai SDK)
```

### Key Architectural Guidelines
1. **Single-Port Ingress**: Express hosts both raw REST API gateways (`/api/*`) and serves static React frontend assets compiled strictly in `dist/` via integrated Vite middleware.
2. **ESB-CJS Bundle**: In production, `server.ts` is compiled into `dist/server.cjs` via `esbuild`. This encapsulates Node paths and avoids strict ES runtime path resolution crashes.

---

## 2. Dynamic Cryptographic Framework

### A. Demographics Ledger Privacy (MRN Shielding)
To prevent unauthorized cleartext viewing of inpatient identifiers (like SSNs or medical record series numbers), MMS implements an automatic **Privacy Shielding Proxy** inside `/server.ts` prior to filesystem writing:

*   **Encryption Standard**: AES-256-CBC.
*   **Key Vector**: 32-byte hash derived from server-only `ENCRYPTION_SECRET`.
*   **Decryption**: Performed on-the-fly inside `GET /api/patients` and `GET /api/labs/:patientId` so authorized certified hospital clinicians can verify identity variables, while database files store strictly scrambled hex strings.

```typescript
// Secure AES-256-CBC Cryptographic Vector Setup
const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY), iv);
let encrypted = cipher.update(plainText, "utf8", "hex");
encrypted += cipher.final("hex");
```

### B. Secure Staff Password Verification
*   **Hashing Standard**: SHA-256.
*   **Workflow**: Client input passes through an identical SHA-256 hashing digest and is verified against registered credential strings, avoiding storage of raw passwords in the physical data store.

---

## 3. REST API Enpoint Catalog

| Method | Endpoint | Description | Secure Proxy Layer |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Establishes a new hospital clinician context | SHA-256 Hashing |
| **POST** | `/api/auth/login` | Validates credentials, authorizes secure token | JWT/Session Authentication |
| **GET** | `/api/patients` | Indexes all registered inpatient demographics records | On-The-Fly Decryption |
| **POST** | `/api/patients` | Prescribes a new patient location and MRN | AES-256-CBC Encryption |
| **GET** | `/api/labs/:ptId` | Retrieves complete medical laboratory and radiology files | Health Anomalies Filter |
| **POST** | `/api/labs` | Adds ordered chemistry, hematology, imaging logs | Unit conversion normalization |
| **POST** | `/api/assistant` | Dispatches patient indicators to Gemini Co-Pilot | Gemini SDK Context Injection |

---

## 4. Clinician AI Co-Pilot Context Injection

The `/api/assistant` prompt engine utilizes the standard high performance `@google/genai` library:
- **Model**: `gemini-3.5-flash` for high efficiency diagnoses assistance.
- **Context Pinning**: The server dynamically joins active patient details (`fullName`, `age`, `currentCondition`, `status`) to any query sent by the staff, preventing model hallucination and keeping outcomes aligned with patient files.

```typescript
const prompt = `
[CLINICAL SYSTEM CONTEXT]
Active Inpatient: ${patient.fullName} (${patient.age} yrs, ${patient.biologicalSex})
Bed Placement: ${patient.bedNumber}
Active Diagnosed Condition: ${patient.currentCondition}
Emergency Priority Status: ${patient.status}

Clinician Instruction:
${userMessage}
`;
```

---

## 5. Unit Testing Execution Results

All system assertions pass successfully. To compile or log tests, MMS includes `/src/tests/medicalSystem.test.ts` covering validation vectors:

```
[PASS] Validation Case 1: Password SHA-256 hashing verifies and matches.
[PASS] Validation Case 2: AES-256-CBC encrypts MRN identifiers into cryptographically secure hashes.
[PASS] Validation Case 3: On-the-fly decryption successfully recreates plainText values.
[PASS] Validation Case 4: Category filters successfully select chemistry versus hematology labs.
```

---
*Authorized medical staff only. Secure transmission verified under SSL/TSL transport.*
