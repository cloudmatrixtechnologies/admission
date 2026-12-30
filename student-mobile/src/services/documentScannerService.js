// src/services/documentScannerService.js
import { PermissionsAndroid, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';

async function ensureAndroidCameraPermission() {
  if (Platform.OS !== 'android') return true;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Camera Permission Required',
        message: 'Allow camera access to scan your documents.',
        buttonPositive: 'Allow',
        buttonNegative: 'Cancel',
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

async function runImagePickerCameraFallback({ safeBase, timestamp }) {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm?.granted) {
    throw new Error('Camera permission is required to capture documents.');
  }

  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.5, // Keeps file size well under the 5MB backend limit
    allowsEditing: true,
  });

  if (!res || res.canceled || !Array.isArray(res.assets) || !res.assets[0]?.uri) {
    return null;
  }

  const asset = res.assets[0];
  return {
    uri: asset.uri,
    previewUri: asset.uri,
    pageUris: [asset.uri],
    fileName: asset.fileName || `${safeBase}_Scanned_${timestamp}.jpg`,
    mimeType: asset.mimeType || 'image/jpeg',
    source: 'CAMERA_FALLBACK',
    platformEngine:
      Platform.OS === 'ios' ? 'VISIONKIT_IOS' : 'EXPO_CAMERA_FALLBACK',
    isDocumentDetected: true,
  };
}

export async function scanDocumentWithCamera({ slotKey, slotTitle } = {}) {
  if (Constants.appOwnership === 'expo') {
    throw new Error(
      'Document Scanner requires the Admizan Development Build or Play Store build. Use "Upload from Device" while inside Expo Go.'
    );
  }

  const hasPermission = await ensureAndroidCameraPermission();
  if (!hasPermission) {
    throw new Error('Camera permission is required to scan documents.');
  }

  const timestamp = Date.now();
  const safeBase = String(slotTitle || slotKey || 'Document')
    .trim()
    .replace(/\s+/g, '_');

  let DocumentScanner = null;
  try {
    const mod = require('react-native-document-scanner-plugin');
    DocumentScanner = mod?.default || mod;
  } catch {
    DocumentScanner = null;
  }

  if (typeof DocumentScanner?.scanDocument === 'function') {
    try {
      const result = await DocumentScanner.scanDocument({
        maxNumDocuments: 5,
        croppedImageQuality: 50, // Keeps scanned file size well under 5MB
        responseType: 'imageFilePath',
      });

      if (
        !result ||
        result.status === 'cancel' ||
        result.canceled === true ||
        result.cancelled === true ||
        result.didCancel === true
      ) {
        return null;
      }

      const scannedImages =
        result?.scannedImages ||
        result?.images ||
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

      if (firstImageUri) {
        return {
          uri: firstImageUri,
          previewUri: firstImageUri,
          pageUris,
          fileName: `${safeBase}_Scanned_${timestamp}.jpg`,
          mimeType: 'image/jpeg',
          source: 'CAMERA_DOC_SCANNER',
          platformEngine:
            Platform.OS === 'ios' ? 'VISIONKIT_IOS' : 'ML_KIT_ANDROID',
          isDocumentDetected: true,
        };
      }
    } catch (err) {
      if (__DEV__) {
        console.log(
          '[DocumentScanner] Native scanner failed, falling back to camera:',
          err?.message
        );
      }
    }
  }

  return runImagePickerCameraFallback({ safeBase, timestamp });
}