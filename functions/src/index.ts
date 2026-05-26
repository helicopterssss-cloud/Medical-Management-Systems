import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import axios from "axios";

/**
 * Common helper to call NVIDIA Meta Llama-3.1-Nemotron-70b-instruct Chat Completion API.
 * Leverages Nemotron-70B characteristics: High reasoning depth, precise clinical guidelines alignment,
 * and zero-shot structural correctness.
 */
async function queryNvidiaNemotron(systemInstruction: string, prompt: string): Promise<string> {
  const nvidiaKey = process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY;
  if (!nvidiaKey) {
    throw new HttpsError(
      "failed-precondition",
      "NVIDIA AI API Key is missing in Cloud Functions. Please define NVIDIA_API_KEY inside Firebase environment secrets or configurations."
    );
  }

  try {
    logger.info("[NVIDIA Cloud Functions] Dispatched prompt request to nvidia/llama-3.1-nemotron-70b-instruct.");
    const response = await axios.post(
      "https://integrate.api.nvidia.com/v1/chat/completions",
      {
        model: "nvidia/llama-3.1-nemotron-70b-instruct",
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 4096
      },
      {
        headers: {
          "Authorization": `Bearer ${nvidiaKey}`,
          "Content-Type": "application/json"
        },
        timeout: 25000
      }
    );

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new HttpsError("internal", "NVIDIA Llama Nemotron API returned an empty completion choice.");
    }
    return content;
  } catch (err: any) {
    logger.error("NVIDIA AI Cloud Function query failed:", err?.response?.data || err?.message || err);
    throw new HttpsError(
      "internal",
      `NVIDIA AI Cloud analysis error: ${err?.response?.data?.error?.message || err?.message || String(err)}`
    );
  }
}

/**
 * 1. assistantChat - Clinician Co-Pilot Consultation Chat.
 * Utilizes NVIDIA Llama Nemotron 70B's deep clinical reasoning and consistent professional persona.
 */
export const assistantChat = onCall<{ patientId?: string; message: string; contextData?: any }>(async (request) => {
  const { message, contextData } = request.data;
  if (!message) {
    throw new HttpsError("invalid-argument", "The message consultation query parameter is required.");
  }

  const patientDesc = contextData
    ? `Active Patient: ${contextData.fullName}, Age: ${contextData.age}, Biological Sex: ${contextData.biologicalSex}, Bed: ${contextData.bedNumber}. Condition: ${contextData.currentCondition}.`
    : "Active Patient Info is currently unavailable.";

  // High-fidelity instructions taking advantage of Llama Nemotron's high reasoning capability
  const systemInstruction = `You are an expert clinical oncology, cardiology, and internal medicine specialist assistant Co-Pilot, designed to advise Dr. Julianne Reed inside Medical Management Systems.
You are powered by NVIDIA's Meta Llama 3.1 Nemotron-70B model, which is highly optimized for complex clinical reasoning, medical criteria matching, and thorough, step-by-step guideline verification.

DIAGNOSTIC MANDATE:
- Maintain absolute clinical rigour, peer-reviewed accuracy, and objective tone.
- Utilize standard scientific guidelines (e.g., ACC, AHA, ADA, ESMO) and formal medical terminology.
- Provide comprehensive, structured explanations with detailed rationale where relevant.
- Analyze interdependencies between active patient background (demographics, sex, age, condition) and active clinical actions (prescriptions, labs).
- State any safety alerts, contraindications, or dose adjustment advisories if discrepancies are identified.`;

  const prompt = `--- CLINICAL CONTEXT ---
${patientDesc}

--- DOCTOR CONSULTATION QUERY ---
"${message}"

Provide a peer-reviewed, professional clinical assessment:`;

  const responseText = await queryNvidiaNemotron(systemInstruction, prompt);
  return { response: responseText };
});

/**
 * 2. parseClinicalNotes - Intelligent Unstructured Clinical Record Parser.
 * Leverages NVIDIA Llama Nemotron's strict zero-shot structured JSON extraction-following capability.
 */
export const parseClinicalNotes = onCall<{ text: string }>(async (request) => {
  const { text } = request.data;
  if (!text) {
    throw new HttpsError("invalid-argument", "The clinical text notes are required for extraction.");
  }

  const systemInstruction = `You are an advanced medical informatics parsing robot powered by NVIDIA Llama 3.1 Nemotron-70B.
Your objective is to ingest unstructured clinical records, radiology reports, nurse check-ins, or physical charts, and extract every piece of critical clinical insight into the defined structural JSON document.

NVIDIA NEMOTRON SCHEMA EXTRACTION GUIDELINES:
- Extract demographics (fullName, age, biologicalSex, hospitalName, bedNumber, mrn, status, currentCondition).
- Extract primaryDiagnosis and potential secondaryDiagnosis with standard ICD-10 codes, diagnoses title, status ("Active" | "Managed" | "Resolved") and "Today".
- Extract chiefComplaints (summarized quote, items in format {title, description}).
- Extract medicalHistory and familyHistory lists.
- Extract labs list with testName, resultValue, units, refRange, status ("Normal" | "Abnormal" | "Pending"), trends, radiology Impression details (if category is "Imaging"), and clinical comments.
- Extract treatment plans: medications {name, dosage, form, status, daysLeft, frequency, note} and scheduled procedures {date, title, details}.
- Map anatomical marker points to coordinates exactly according to:
  * Brain / Head: top: "12%", left: "50%"
  * Heart: top: "30%", left: "52%"
  * Lungs or Chest: top: "28%", left: "42%"
  * Liver or Upper Right Abdomen: top: "38%", left: "46%"
  * Kidneys or Flanks: top: "42%", left: "55%"
  * Musculoskeletal / Prostate / Pelvis: top: "70%", left: "38%"
  * Left Arm: top: "32%", left: "28%"
  * Right Arm: top: "32%", left: "72%"
  * Left Leg: top: "75%", left: "38%"
  * Right Leg: top: "75%", left: "62%"
  * Left Foot: top: "92%", left: "38%"
  * Right Foot: top: "92%", left: "62%"

JSON SCHEMA RULES:
- Output strictly valid JSON.
- If text is in Traditional Chinese, render diagnosis titles, complaints, and drug notes in Traditional Chinese for high bicultural fidelity, while keeping output JSON keys matching the target keys.
- Do not output any conversational talk or explanation prefix/suffix. Return raw JSON strictly matching the schema:

{
  "demographics": {
    "fullName": string,
    "age": number,
    "biologicalSex": "Male" | "Female" | "Other",
    "hospitalName": string,
    "bedNumber": string,
    "mrn": string,
    "status": "Stable" | "Critical" | "Pending",
    "currentCondition": string
  },
  "diagnosis": {
    "primaryDiagnosis": { "code": string, "title": string, "status": "Active" | "Managed" | "Resolved", "diagnosedAt": "Today" },
    "secondaryDiagnosis": { "code": string, "title": string, "status": "Active" | "Managed" | "Resolved", "diagnosedAt": "Today" } | null,
    "chiefComplaints": { "quote": string, "items": [ { "title": string, "description": string } ] },
    "medicalHistory": [ { "year": string, "title": string, "details": string } ],
    "familyHistory": [ { "relation": string, "status": string, "conditions": string } ]
  },
  "labs": [
    {
      "testName": string,
      "resultValue": string,
      "units": string,
      "refRange": string,
      "status": "Normal" | "Abnormal" | "Pending",
      "collectedAt": "Recent",
      "category": "Hematology" | "Chemistry" | "Imaging" | "Other",
      "trendPoint": number,
      "details": string,
      "performedBy": "Lab Tech Agent",
      "comments": string
    }
  ],
  "treatment": {
    "medications": [ { "name": string, "dosage": string, "form": string, "status": "Ongoing" | "Short Term", "daysLeft": number, "frequency": string, "note": string } ],
    "procedures": [ { "date": "Scheduled", "title": string, "details": string } ]
  },
  "anatomyAnnotations": [ { "name": string, "status": string, "description": string, "popoverText": string, "top": string, "left": string } ]
}`;

  const prompt = `PARSE THIS UNSTRUCTURED MEDICAL RECORD:\n\n${text}`;
  const responseText = await queryNvidiaNemotron(systemInstruction, prompt);
  try {
    return JSON.parse(responseText.trim());
  } catch (err) {
    logger.error("Failed to parse Llama Nemotron response as JSON, returning raw text inside payload:", responseText);
    throw new HttpsError("internal", "NVIDIA Nemotron returned invalid structured JSON. Please retry.");
  }
});

/**
 * 3. parseBatchPatients - High-throughput tabular patient-list converter.
 * Converts batch rosters and patient admission text notes.
 */
export const parseBatchPatients = onCall<{ text: string }>(async (request) => {
  const { text } = request.data;
  if (!text) {
    throw new HttpsError("invalid-argument", "Patient roster text is required.");
  }

  const systemInstruction = `You are a medical registry parser powered by NVIDIA Llama-3.1-Nemotron-70B.
Your task is to identify and organize multiple patients from raw registries, CSV dumps, or unstructured text lists into clean database rows.

NEMOTRON Tabular Translation Guideline:
- Extract each patient's full name, age, biologicalSex (exactly "Male" | "Female" | "Other"), hospitalName, bedNumber, MRN, status ("Stable" | "Critical" | "Pending"), and currentCondition focus.
- Automatically translate bicultural fields gracefully (Traditional Chinese / English).
- Retain exact numeric values and strings. If a value is missing, infer a safe, clinical fallback (e.g. status: "Stable", hospitalName: "Central General Hospital").

JSON SCHEMA FORMAT REQUIRED:
{
  "patients": [
    {
      "fullName": string,
      "age": number,
      "biologicalSex": "Male" | "Female" | "Other",
      "hospitalName": string,
      "bedNumber": string,
      "mrn": string,
      "status": "Stable" | "Critical" | "Pending",
      "currentCondition": string
    }
  ]
}

Only return clean parseable JSON. Do not write explanation markdown.`;

  const prompt = `ROSTER PATIENTS LIST:\n\n${text}`;
  const responseText = await queryNvidiaNemotron(systemInstruction, prompt);
  try {
    return JSON.parse(responseText.trim());
  } catch (err) {
    logger.error("Failed parsing batch JSON:", responseText);
    throw new HttpsError("internal", "NVIDIA Nemotron returned invalid batch JSON.");
  }
});
