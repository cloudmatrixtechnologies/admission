// src/services/documentScannerService.js
import { Platform } from 'react-native';
import Constants from 'expo-constants';

function runScannerNative(DocumentScanner, scannerOptions) {
  if (typeof DocumentScanner?.launchScanner === 'function') {
    return new Promise((resolve, reject) => {
      try {
        DocumentScanner.launchScanner(scannerOptions, (response) => {
          if (!response) {
            resolve(null);
            return;
          }
          if (response.error || response.errorMessage) {
            reject(
              new Error(
                response.errorMessage ||
                  String(response.error) ||
                  'Document scanner encountered an error.'
              )
            );
            return;
          }
          resolve(response);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  if (typeof DocumentScanner?.scanDocument === 'function') {
    return DocumentScanner.scanDocument(scannerOptions);
  }

  if (typeof DocumentScanner === 'function') {
    return new Promise((resolve, reject) => {
      try {
        DocumentScanner(scannerOptions, (response) => resolve(response ?? null));
      } catch (err) {
        reject(err);
      }
    });
  }

  throw new Error('Document scanner native method is unavailable on this build.');
}

export async function scanDocumentWithCamera({ slotKey, slotTitle } = {}) {
  if (Constants.appOwnership === 'expo') {
    throw new Error(
      'Document Scanner requires the Admizan Development Build (run `npx expo run:android` or `npx expo run:ios`). Use "Upload from Device" while inside Expo Go.'
    );
  }

  let DocumentScanner;
  try {
    const mod = require('@dariyd/react-native-document-scanner');
    DocumentScanner = mod?.default || mod;
  } catch (err) {
    throw new Error(
      'Native document scanner module not linked. Run `npx expo prebuild` and rebuild the app.'
    );
  }

  const scannerOptions = {
    pageLimit: 5,
    ...(Platform.OS === 'android' ? { includePdf: true } : {}),
  };

  const result = await runScannerNative(DocumentScanner, scannerOptions);

  if (
    !result ||
    result.status === 'cancel' ||
    result.canceled === true ||
    result.cancelled === true ||
    result.didCancel === true
  ) {
    return null;
  }

  const timestamp = Date.now();
  const safeBase = String(slotTitle || slotKey || 'Document')
    .trim()
    .replace(/\s+/g, '_');

  const scannedImages =
    result?.images ||
    result?.scannedImages ||
    result?.pages ||
    [];

  const pageUris = Array.isArray(scannedImages)
    ? scannedImages
        .map((p) => (typeof p === 'string' ? p : p?.uri || p?.croppedImage))
        .filter(Boolean)
    : [];

  const firstImageUri = pageUris[0] || '';

  const pdfUri =
    result?.pdf?.uri ||
    result?.pdfUri ||
    (typeof result?.pdf === 'string' ? result.pdf : '');

  if (pdfUri) {
    return {
      uri: pdfUri,
      previewUri: firstImageUri,
      pageUris,
      fileName: `${safeBase}_Scanned_${timestamp}.pdf`,
      mimeType: 'application/pdf',
      source: 'CAMERA_DOC_SCANNER',
      platformEngine: 'ML_KIT_ANDROID',
      isDocumentDetected: true,
    };
  }

  if (!firstImageUri) {
    return { isDocumentDetected: false };
  }

  return {
    uri: firstImageUri,
    previewUri: firstImageUri,
    pageUris,
    fileName: `${safeBase}_Scanned_${timestamp}.jpg`,
    mimeType: 'image/jpeg',
    source: 'CAMERA_DOC_SCANNER',
    platformEngine: Platform.OS === 'ios' ? 'VISIONKIT_IOS' : 'ML_KIT_ANDROID',
    isDocumentDetected: true,
  };
}