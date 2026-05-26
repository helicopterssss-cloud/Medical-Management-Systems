import { httpsCallable } from 'firebase/functions';
import axios from 'axios';
import { functions } from '../firebase';

/**
 * Call the clinician co-pilot assistant chat with NVIDIA Llama Nemotron 70B.
 * Primary: Firebase Cloud Functions (assistantChat)
 * Secondary Fallback: Local Express API (/api/assistant)
 */
export async function callAssistantChat(message: string, contextData: any, patientId?: string): Promise<string> {
  try {
    console.log('[AI Service] Attempting to execute Firebase Cloud Function: assistantChat');
    const assistantFn = httpsCallable(functions, 'assistantChat');
    const result = await assistantFn({ message, contextData, patientId });
    const data = result.data as any;
    if (data && data.response) {
      console.log('[AI Service] Response successfully retrieved from Firebase Cloud Functions.');
      return data.response;
    }
  } catch (error) {
    console.warn('[AI Service] Firebase Function assistantChat failed or not configured, executing container API fallback:', error);
  }

  // Fallback to local server API
  const response = await axios.post('/api/assistant', {
    patientId,
    message,
    contextData
  });
  return response.data.response;
}

/**
 * Extract structured clinical records into JSON format using Llama Nemotron 70B instructions.
 * Primary: Firebase Cloud Functions (parseClinicalNotes)
 * Secondary Fallback: Local Express API (/api/parse-clinical-notes)
 */
export async function callParseClinicalNotes(text: string): Promise<any> {
  try {
    console.log('[AI Service] Attempting to execute Firebase Cloud Function: parseClinicalNotes');
    const parseFn = httpsCallable(functions, 'parseClinicalNotes');
    const result = await parseFn({ text });
    if (result.data) {
      console.log('[AI Service] Extracted clinical JSON retrieved from Firebase Cloud Functions.');
      return result.data;
    }
  } catch (error) {
    console.warn('[AI Service] Firebase Function parseClinicalNotes failed or not configured, executing container API fallback:', error);
  }

  // Fallback to local server API
  const response = await axios.post('/api/parse-clinical-notes', { text });
  return response.data;
}

/**
 * Ingest multiple patients from text/roster using structured conversions.
 * Primary: Firebase Cloud Functions (parseBatchPatients)
 * Secondary Fallback: Local Express API (/api/parse-batch-patients)
 */
export async function callParseBatchPatients(text: string, image?: string, mimeType?: string): Promise<any> {
  // If there is an image, route directly to the server backend since Llama Nemotron in Cloud Functions is text-only
  if (image) {
    console.log('[AI Service] Multimodal board roster image detected. Proxying to server container for Gemini vision analysis...');
    const response = await axios.post('/api/parse-batch-patients', { text, image, mimeType });
    return response.data;
  }

  try {
    console.log('[AI Service] Attempting to execute Firebase Cloud Function: parseBatchPatients');
    const parseFn = httpsCallable(functions, 'parseBatchPatients');
    const result = await parseFn({ text });
    if (result.data) {
      console.log('[AI Service] Parsed roster patient list retrieved from Firebase Cloud Functions.');
      return result.data;
    }
  } catch (error) {
    console.warn('[AI Service] Firebase Function parseBatchPatients failed or not configured, executing container API fallback:', error);
  }

  // Fallback to local server API
  const response = await axios.post('/api/parse-batch-patients', { text });
  return response.data;
}
