import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import DashboardSidebarDrawer from '../../components/dashboard/DashboardSidebarDrawer';
import ProfileCompletionCard from '../../components/dashboard/ProfileCompletionCard';
import { useMobileAuth } from '../../context/MobileAuthContext';
import { apiRequest, USE_MOCK_AUTH } from '../../services/mobileApiClient';
import { scanDocumentWithCamera } from '../../services/documentScannerService';

const DOCUMENTS_STORAGE_KEY = 'admizan_mobile_documents';
const USER_STORAGE_KEY = 'admizan_mobile_user';
const BRAND_LOGO = require('../../../assets/brand_icon.png');

const DEFAULT_DOCUMENT_SLOTS = [
  {
    key: 'tenthMarksheet',
    title: '10th Marksheet',
    sub: 'SSLC Original / Scanned Copy',
    matchSchoolClass: '10th',
  },
  {
    key: 'twelfthMarksheet',
    title: '12th Marksheet',
    sub: 'HSC Original / Scanned Copy',
    matchSchoolClass: '12th',
  },
  {
    key: 'aadhaarCard',
    title: 'Aadhaar Card',
    sub: 'Government ID Proof',
  },
  {
    key: 'communityCertificate',
    title: 'Community Certificate',
    sub: 'Category / Caste Proof',
  },
  {
    key: 'transferCertificate',
    title: 'Transfer Certificate (TC)',
    sub: 'Last Attended Institution',
  },
];

const EXTRA_CERT_SUGGESTIONS = [
  'Sports Certificate',
  'Extra-Curricular Certificate',
  'NCC / NSS Certificate',
  'Income Certificate',
  'Nativity Certificate',
];

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

function getExtensionFromName(fileName = '', mimeType = '') {
  const lowerName = String(fileName).toLowerCase();
  const match = lowerName.match(/\.([a-z0-9]+)$/);
  if (match && ALLOWED_EXTENSIONS.includes(match[1])) {
    return match[1];
  }
  const lowerMime = String(mimeType).toLowerCase();
  if (lowerMime === 'application/pdf') return 'pdf';
  if (lowerMime === 'image/png') return 'png';
  if (lowerMime === 'image/webp') return 'webp';
  if (lowerMime === 'image/jpeg' || lowerMime === 'image/jpg') return 'jpg';
  return '';
}

function isImageFile(fileName = '', mimeType = '') {
  const lowerName = String(fileName).toLowerCase();
  const lowerMime = String(mimeType).toLowerCase();
  return (
    lowerMime.startsWith('image/') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp')
  );
}

function detectMimeType(fileName = '', mimeType = '') {
  const ext = getExtensionFromName(fileName, mimeType);
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return mimeType || 'application/octet-stream';
}

function normalizeTitle(str = '') {
  return String(str).trim().toLowerCase();
}

export default function DocumentsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, setUser, logout, signOut } = useMobileAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [documents, setDocuments] = useState({});
  const [educationHistory, setEducationHistory] = useState(
    Array.isArray(user?.educationHistory) ? user.educationHistory : []
  );

  // Slot capture/upload/change modal state
  const [activeSlot, setActiveSlot] = useState(null);
  const [selectedEducationRecordId, setSelectedEducationRecordId] = useState('');
  const [processingMode, setProcessingMode] = useState(null); // 'camera' | 'device' | null

  // "+ Add" custom certificate modal state
  const [addCertModalVisible, setAddCertModalVisible] = useState(false);
  const [customCertTitle, setCustomCertTitle] = useState('');

  // Preview modal state
  const [previewDoc, setPreviewDoc] = useState(null);
  const [loadingPreviewUrl, setLoadingPreviewUrl] = useState(false);

  // Download state
  const [downloadingKey, setDownloadingKey] = useState(null);

  const mergeBackendDocumentsIntoState = (backendDocs = [], localDocs = {}) => {
    const nextState = { ...localDocs };
    const existingExtra = Array.isArray(localDocs?.additionalDocuments)
      ? [...localDocs.additionalDocuments]
      : [];
    const hiddenDeletedIds = new Set(
      Array.isArray(localDocs?.deletedBackendIds)
        ? localDocs.deletedBackendIds.map(String)
        : []
    );

    const defaultByTitle = new Map(
      DEFAULT_DOCUMENT_SLOTS.map((s) => [normalizeTitle(s.title), s])
    );

    // Backend returns newest first; iterate oldest -> newest so latest upload wins per slot
    const ordered = [...backendDocs].reverse();

    for (const doc of ordered) {
      if (hiddenDeletedIds.has(String(doc.id))) {
        continue;
      }

      const normalizedDocType = normalizeTitle(doc.documentType);
      const matchedDefault = defaultByTitle.get(normalizedDocType);

      if (matchedDefault) {
        const prevSlot = nextState[matchedDefault.key] || {};
        nextState[matchedDefault.key] = {
          ...prevSlot,
          backendId: doc.id,
          documentType: doc.documentType,
          title: matchedDefault.title,
          fileName: doc.originalFileName,
          originalFormat: doc.originalFormat,
          mimeType: doc.originalMimeType,
          originalBytes: doc.originalBytes,
          educationRecordId: doc.educationRecordId || null,
          uploadedAt: doc.createdAt || prevSlot.uploadedAt,
          status: 'Uploaded',
        };
      } else {
        const existingIdx = existingExtra.findIndex(
          (item) =>
            item.backendId === doc.id ||
            normalizeTitle(item.title) === normalizedDocType
        );

        const mappedExtra = {
          ...(existingIdx >= 0 ? existingExtra[existingIdx] : {}),
          key:
            existingIdx >= 0
              ? existingExtra[existingIdx].key
              : `backend_${doc.id}`,
          backendId: doc.id,
          documentType: doc.documentType,
          title: doc.documentType,
          sub: 'Additional / Extra-Curricular Certificate',
          fileName: doc.originalFileName,
          originalFormat: doc.originalFormat,
          mimeType: doc.originalMimeType,
          originalBytes: doc.originalBytes,
          educationRecordId: doc.educationRecordId || null,
          uploadedAt: doc.createdAt,
          isCustom: true,
          status: 'Uploaded',
        };

        if (existingIdx >= 0) {
          existingExtra[existingIdx] = mappedExtra;
        } else {
          existingExtra.push(mappedExtra);
        }
      }
    }

    if (existingExtra.length > 0) {
      nextState.additionalDocuments = existingExtra;
    }

    return nextState;
  };

  useEffect(() => {
    async function loadData() {
      let cachedDocs = {};
      try {
        const rawDocs = await AsyncStorage.getItem(DOCUMENTS_STORAGE_KEY);
        if (rawDocs) {
          const parsedDocs = JSON.parse(rawDocs);
          if (parsedDocs && typeof parsedDocs === 'object') {
            cachedDocs = parsedDocs;
          }
        } else if (user?.documents && typeof user.documents === 'object') {
          cachedDocs = user.documents;
        }
      } catch {
        // Ignore storage read failure
      }

      setDocuments(cachedDocs);

      if (!USE_MOCK_AUTH && (user?.id || user?._id)) {
        const studentId = user.id || user._id;
        try {
          const [docsRes, profileRes] = await Promise.all([
            apiRequest(`/students/${studentId}/documents`),
            apiRequest(`/students/${studentId}`).catch(() => null),
          ]);

          if (Array.isArray(profileRes?.student?.educationHistory)) {
            setEducationHistory(profileRes.student.educationHistory);
          }

          if (Array.isArray(docsRes?.documents)) {
            const merged = mergeBackendDocumentsIntoState(
              docsRes.documents,
              cachedDocs
            );
            setDocuments(merged);
            await AsyncStorage.setItem(
              DOCUMENTS_STORAGE_KEY,
              JSON.stringify(merged)
            );
          }
        } catch {
          // Keep cached local documents if offline
        }
      }
    }
    loadData();
  }, [user]);

  const persistLocalDocuments = async (updatedDocs) => {
    setDocuments(updatedDocs);
    await AsyncStorage.setItem(DOCUMENTS_STORAGE_KEY, JSON.stringify(updatedDocs));
    if (user) {
      const updatedUser = { ...user, documents: updatedDocs };
      setUser?.(updatedUser);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
    }
  };

  const openSlotModal = (slot) => {
    setActiveSlot(slot);

    const existingEduId =
      slot?.uploadedData?.educationRecordId ||
      (slot?.matchSchoolClass
        ? (
            educationHistory.find(
              (rec) =>
                rec.educationLevel === 'school' &&
                rec.schoolClass === slot.matchSchoolClass
            )?._id ||
            educationHistory.find(
              (rec) =>
                rec.educationLevel === 'school' &&
                rec.schoolClass === slot.matchSchoolClass
            )?.id ||
            ''
          )
        : '');

    setSelectedEducationRecordId(existingEduId ? String(existingEduId) : '');
  };

  const copyToPermanentStorage = (sourceUri, fallbackName) => {
    const uri = String(sourceUri || '');
    if (
      !uri ||
      uri.startsWith('file:///scanned/') ||
      uri.startsWith('http://') ||
      uri.startsWith('https://')
    ) {
      return uri;
    }
    try {
      const cleanName = String(fallbackName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const destFile = new File(Paths.document, `stored_${Date.now()}_${cleanName}`);
      const sourceFile = new File(uri);
      sourceFile.copy(destFile);
      return destFile.uri;
    } catch (copyErr) {
      console.warn('Permanent copy fallback:', copyErr?.message);
      return uri;
    }
  };

  const uploadDocumentToBackend = async ({
    fileUri,
    fileName,
    mimeType,
    documentType,
    educationRecordId,
  }) => {
    if (USE_MOCK_AUTH || !(user?.id || user?._id)) {
      return null;
    }

    const studentId = user.id || user._id;
    const formData = new FormData();

    // Backend multer & controller fields:
    // file: "document", text fields: "documentType" and optional "educationRecordId"
    formData.append('document', {
      uri: fileUri,
      name: fileName,
      type: mimeType,
    });
    formData.append('documentType', String(documentType).trim().slice(0, 100));

    if (educationRecordId && String(educationRecordId).trim()) {
      formData.append('educationRecordId', String(educationRecordId).trim());
    }

    const res = await apiRequest(`/students/${studentId}/documents`, {
      method: 'POST',
      body: formData,
    });

    return res?.document || null;
  };

  // Immediate save to persistent storage + POST /:studentId/documents + AsyncStorage
  const commitDocumentToStorageAndBackend = async (slot, fileMeta) => {
    const ext = getExtensionFromName(fileMeta.fileName, fileMeta.mimeType);
    if (!ext) {
      throw new Error(
        'Only PDF, JPG, JPEG, PNG, and WebP files are allowed.'
      );
    }

    const resolvedMime = detectMimeType(fileMeta.fileName, fileMeta.mimeType);
    const baseNameWithoutExt = String(
      fileMeta.fileName || `${slot.key}_${Date.now()}`
    ).replace(/\.[^.]+$/, '');
    const finalFileName = `${baseNameWithoutExt}.${ext}`;

    const persistentUri = copyToPermanentStorage(fileMeta.uri, finalFileName);

    const rawPreviewUri =
      fileMeta.previewUri ||
      (Array.isArray(fileMeta.pageUris) ? fileMeta.pageUris[0] : '') ||
      (isImageFile(finalFileName, resolvedMime) ? persistentUri : '');

    const persistentPreviewUri =
      rawPreviewUri && rawPreviewUri !== persistentUri
        ? copyToPermanentStorage(
            rawPreviewUri,
            `preview_${slot.key}_${Date.now()}.jpg`
          )
        : rawPreviewUri;

    const backendDoc = await uploadDocumentToBackend({
      fileUri: persistentUri,
      fileName: finalFileName,
      mimeType: resolvedMime,
      documentType: slot.title,
      educationRecordId: selectedEducationRecordId || undefined,
    });

    const existingExtraList = Array.isArray(documents?.additionalDocuments)
      ? documents.additionalDocuments
      : [];

    let updatedDocs;
    if (slot.isCustom) {
      const updatedCustomEntry = {
        key: slot.key,
        backendId: backendDoc?.id || slot.uploadedData?.backendId || null,
        documentType: backendDoc?.documentType || slot.title,
        title: slot.title,
        sub: 'Additional / Extra-Curricular Certificate',
        fileName: backendDoc?.originalFileName || finalFileName,
        fileUri: persistentUri,
        previewUri: persistentPreviewUri || '',
        originalFormat: backendDoc?.originalFormat || ext,
        mimeType: backendDoc?.originalMimeType || resolvedMime,
        originalBytes: backendDoc?.originalBytes || undefined,
        educationRecordId:
          backendDoc?.educationRecordId || selectedEducationRecordId || null,
        captureMethod: fileMeta.source || 'DEVICE_STORAGE',
        uploadedAt: backendDoc?.createdAt || new Date().toISOString(),
        isCustom: true,
        status: 'Uploaded',
      };

      const exists = existingExtraList.some((item) => item.key === slot.key);
      const nextExtraList = exists
        ? existingExtraList.map((item) =>
            item.key === slot.key ? updatedCustomEntry : item
          )
        : [...existingExtraList, updatedCustomEntry];

      updatedDocs = {
        ...documents,
        additionalDocuments: nextExtraList,
      };
    } else {
      updatedDocs = {
        ...documents,
        [slot.key]: {
          backendId: backendDoc?.id || slot.uploadedData?.backendId || null,
          documentType: backendDoc?.documentType || slot.title,
          title: slot.title,
          fileName: backendDoc?.originalFileName || finalFileName,
          fileUri: persistentUri,
          previewUri: persistentPreviewUri || '',
          originalFormat: backendDoc?.originalFormat || ext,
          mimeType: backendDoc?.originalMimeType || resolvedMime,
          originalBytes: backendDoc?.originalBytes || undefined,
          educationRecordId:
            backendDoc?.educationRecordId || selectedEducationRecordId || null,
          captureMethod: fileMeta.source || 'DEVICE_STORAGE',
          uploadedAt: backendDoc?.createdAt || new Date().toISOString(),
          status: 'Uploaded',
        },
      };
    }

    await persistLocalDocuments(updatedDocs);
  };

  // Option 1: Camera -> Document-Only Detection Scanner -> Immediate Upload
  const handleCameraScannerOption = async () => {
    if (!activeSlot) return;
    setProcessingMode('camera');
    try {
      const scannedFile = await scanDocumentWithCamera({
        slotKey: activeSlot.key,
        slotTitle: activeSlot.title,
      });

      if (!scannedFile || !scannedFile.isDocumentDetected) {
        Alert.alert(
          'Document Not Detected',
          'Please place only the certificate or marksheet clearly inside the frame and try again.'
        );
        return;
      }

      await commitDocumentToStorageAndBackend(activeSlot, scannedFile);
      setActiveSlot(null);
    } catch (err) {
      Alert.alert(
        'Scanner Error',
        err?.message || 'Unable to scan document with camera.'
      );
    } finally {
      setProcessingMode(null);
    }
  };

  // Option 2: Upload from Device -> PDF, JPG, JPEG, PNG, WebP
  const handleDeviceUploadOption = async () => {
    if (!activeSlot) return;
    setProcessingMode('device');
    try {
      const pickerResult = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (pickerResult.canceled) {
        return;
      }

      const asset = pickerResult.assets?.[0];
      if (!asset?.uri) {
        Alert.alert('Upload Failed', 'No document file was selected.');
        return;
      }

      const resolvedName =
        asset.name || `${activeSlot.title.replace(/\s+/g, '_')}_${Date.now()}`;
      const ext = getExtensionFromName(resolvedName, asset.mimeType);

      if (!ext) {
        Alert.alert(
          'Invalid File Format',
          'Only PDF, JPG, JPEG, PNG, and WebP files are allowed.'
        );
        return;
      }

      const resolvedMime = detectMimeType(resolvedName, asset.mimeType);

      await commitDocumentToStorageAndBackend(activeSlot, {
        uri: asset.uri,
        previewUri: isImageFile(resolvedName, resolvedMime) ? asset.uri : '',
        fileName: resolvedName,
        mimeType: resolvedMime,
        source: 'DEVICE_STORAGE',
      });
      setActiveSlot(null);
    } catch (err) {
      Alert.alert(
        'Upload Error',
        err?.message || 'Unable to upload selected document.'
      );
    } finally {
      setProcessingMode(null);
    }
  };

  // Fetch temporary S3 viewUrl from GET /:studentId/documents/:documentId/view
  const fetchBackendViewUrl = async (docItem) => {
    if (
      USE_MOCK_AUTH ||
      !(user?.id || user?._id) ||
      !docItem?.backendId
    ) {
      return '';
    }
    const studentId = user.id || user._id;
    const res = await apiRequest(
      `/students/${studentId}/documents/${docItem.backendId}/view`
    );
    return res?.viewUrl || '';
  };

  // Open preview modal (resolves remote viewUrl if local preview image isn't cached)
  const handleOpenPreview = async (slot, uploaded) => {
    const initialDoc = {
      key: slot.key,
      title: slot.title,
      uploadedData: uploaded,
      ...uploaded,
    };
    setPreviewDoc(initialDoc);

    const hasLocalImage =
      Boolean(uploaded.previewUri) ||
      (Boolean(uploaded.fileUri) &&
        !String(uploaded.fileUri).startsWith('file:///scanned/') &&
        isImageFile(uploaded.fileName, uploaded.mimeType));

    if (!hasLocalImage && uploaded.backendId && !USE_MOCK_AUTH) {
      setLoadingPreviewUrl(true);
      try {
        const remoteViewUrl = await fetchBackendViewUrl(uploaded);
        if (remoteViewUrl) {
          setPreviewDoc((prev) =>
            prev
              ? {
                  ...prev,
                  remoteViewUrl,
                  previewUri: isImageFile(uploaded.fileName, uploaded.mimeType)
                    ? remoteViewUrl
                    : prev.previewUri,
                }
              : prev
          );
        }
      } catch {
        // Fallback to Open PDF Viewer button
      } finally {
        setLoadingPreviewUrl(false);
      }
    }
  };

  // Open PDF / document externally so students can inspect PDF pages
  const handleOpenDocumentExternally = async (docItem) => {
    try {
      let targetUri = String(
        docItem?.remoteViewUrl || docItem?.fileUri || docItem?.previewUri || ''
      );

      if (
        (!targetUri || targetUri.startsWith('file:///scanned/')) &&
        docItem?.backendId &&
        !USE_MOCK_AUTH
      ) {
        targetUri = await fetchBackendViewUrl(docItem);
      }

      if (!targetUri || targetUri.startsWith('file:///scanned/')) {
        Alert.alert(
          'Document Unavailable',
          'Tap "Change" on this document to select or scan it again.'
        );
        return;
      }

      if (targetUri.startsWith('http://') || targetUri.startsWith('https://')) {
        await Linking.openURL(targetUri);
        return;
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(targetUri, {
          mimeType: docItem?.mimeType || 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: `View ${docItem?.title || 'Document'}`,
        });
        return;
      }
      await Linking.openURL(targetUri);
    } catch (err) {
      Alert.alert(
        'Cannot Open Document',
        err?.message || 'No viewer could open this file.'
      );
    }
  };

  // Direct Download via GET /:studentId/documents/:documentId/download signed URL (or local file)
  const handleDirectPdfDownload = async (slot) => {
    const uploaded = slot?.uploadedData;
    if (!uploaded) return;

    const slotIdentifier = slot.key || slot.title;
    setDownloadingKey(slotIdentifier);

    try {
      const rawFileName = String(
        uploaded.fileName || `${slot.title || 'Document'}`
      ).replace(/[^a-zA-Z0-9._-]/g, '_');

      const destFile = new File(Paths.document, `ADMIZAN_${rawFileName}`);
      let sourceUri = String(uploaded.fileUri || uploaded.previewUri || '');

      if (
        !USE_MOCK_AUTH &&
        (user?.id || user?._id) &&
        uploaded.backendId
      ) {
        const studentId = user.id || user._id;
        const dlRes = await apiRequest(
          `/students/${studentId}/documents/${uploaded.backendId}/download`
        );
        if (dlRes?.downloadUrl) {
          sourceUri = dlRes.downloadUrl;
        }
      }

      let shareUri = sourceUri;

      if (sourceUri.startsWith('http://') || sourceUri.startsWith('https://')) {
        if (destFile.exists) destFile.delete();
        const downloaded = await File.downloadFileAsync(sourceUri, destFile);
        shareUri = downloaded.uri;
      } else if (sourceUri && !sourceUri.startsWith('file:///scanned/')) {
        const srcFile = new File(sourceUri);
        if (srcFile.exists) {
          if (destFile.exists) destFile.delete();
          srcFile.copy(destFile);
          shareUri = destFile.uri;
        }
      }

      if (!shareUri || shareUri.startsWith('file:///scanned/')) {
        Alert.alert(
          'File Unavailable',
          'Please tap "Change" to select or scan this document again, then try downloading.'
        );
        return;
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(shareUri, {
          dialogTitle: `Save ${slot.title}`,
        });
      } else {
        Alert.alert('Saved', `${rawFileName} is ready in your app storage.`);
      }
    } catch (err) {
      Alert.alert(
        'Download Failed',
        err?.message || 'Unable to download document right now.'
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  // Add new custom certificate slot (Sports / Extra-Curricular / etc.)
  const handleCreateCustomSlot = async () => {
    const cleanTitle = customCertTitle.trim().slice(0, 100);
    if (!cleanTitle) {
      Alert.alert(
        'Certificate Name Required',
        'Please enter or choose a certificate name.'
      );
      return;
    }

    const newSlot = {
      key: `custom_${Date.now()}`,
      title: cleanTitle,
      sub: 'Additional / Extra-Curricular Certificate',
      isCustom: true,
      status: 'Pending',
    };

    const existingExtraList = Array.isArray(documents?.additionalDocuments)
      ? documents.additionalDocuments
      : [];

    const updatedDocs = {
      ...documents,
      additionalDocuments: [...existingExtraList, newSlot],
    };

    try {
      await persistLocalDocuments(updatedDocs);
      setCustomCertTitle('');
      setAddCertModalVisible(false);
      openSlotModal(newSlot);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Could not add certificate slot.');
    }
  };

  // Delete document (cleans up local file & state; backend DELETE endpoint will be wired here once added)
  const handleDeleteDocument = (slot) => {
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${slot.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const targetData = slot.uploadedData;

              // TODO: Once backend adds DELETE /:studentId/documents/:documentId, uncomment:
              // if (!USE_MOCK_AUTH && (user?.id || user?._id) && targetData?.backendId) {
              //   const studentId = user.id || user._id;
              //   await apiRequest(
              //     `/students/${studentId}/documents/${targetData.backendId}`,
              //     { method: 'DELETE' }
              //   );
              // }

              if (
                targetData?.fileUri &&
                targetData.fileUri.startsWith('file://')
              ) {
                try {
                  const localFile = new File(targetData.fileUri);
                  if (localFile.exists) localFile.delete();
                } catch {
                  // Ignore local cleanup errors
                }
              }

              if (
                targetData?.previewUri &&
                targetData.previewUri.startsWith('file://')
              ) {
                try {
                  const previewFile = new File(targetData.previewUri);
                  if (previewFile.exists) previewFile.delete();
                } catch {
                  // Ignore local cleanup errors
                }
              }

              const updatedDocs = { ...documents };

              if (targetData?.backendId) {
                const prevDeletedIds = Array.isArray(updatedDocs.deletedBackendIds)
                  ? updatedDocs.deletedBackendIds
                  : [];
                updatedDocs.deletedBackendIds = Array.from(
                  new Set([...prevDeletedIds, String(targetData.backendId)])
                );
              }

              if (slot.isCustom) {
                const existingExtraList = Array.isArray(
                  updatedDocs.additionalDocuments
                )
                  ? updatedDocs.additionalDocuments
                  : [];
                updatedDocs.additionalDocuments = existingExtraList.filter(
                  (item) => item.key !== slot.key
                );
              } else {
                delete updatedDocs[slot.key];
              }

              await persistLocalDocuments(updatedDocs);
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err?.message || 'Could not delete document.'
              );
            }
          },
        },
      ]
    );
  };

  const handleLogout = async () => {
    try {
      await (logout || signOut)?.();
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your student account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: handleLogout,
        },
      ]
    );
  };

  const extraSlots = Array.isArray(documents?.additionalDocuments)
    ? documents.additionalDocuments
    : [];

  const allSlots = [
    ...DEFAULT_DOCUMENT_SLOTS.map((slot) => ({
      ...slot,
      isCustom: false,
      uploadedData: documents?.[slot.key] || null,
    })),
    ...extraSlots.map((item) => ({
      ...item,
      isCustom: true,
      uploadedData: item.fileName ? item : null,
    })),
  ];

  const existingForActiveSlot = activeSlot
    ? activeSlot.isCustom
      ? extraSlots.find((item) => item.key === activeSlot.key && item.fileName)
      : documents?.[activeSlot.key]
    : null;

  const previewImageUri = previewDoc
    ? previewDoc.previewUri ||
      (previewDoc.fileUri &&
      !previewDoc.fileUri.startsWith('file:///scanned/') &&
      isImageFile(previewDoc.fileName, previewDoc.mimeType)
        ? previewDoc.fileUri
        : '')
    : '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setDrawerOpen(true)}
          accessibilityLabel="Open sidebar menu"
        >
          <Ionicons name="menu" size={24} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.brandHeaderWrap}>
          <Image
            source={BRAND_LOGO}
            style={styles.brandLogoImg}
            resizeMode="contain"
          />
        </View>

        <View style={styles.rightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ProfileCompletionCard navigation={navigation} />

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderText}>
              <Text style={styles.sectionTitle}>4. Documents</Text>
              <Text style={styles.sectionSub}>
                Upload original certificates, marksheets, sports & extra-curricular records.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => {
                setCustomCertTitle('');
                setAddCertModalVisible(true);
              }}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {allSlots.map((slot) => {
            const uploaded = slot.uploadedData;
            const isDownloadingThis = downloadingKey === (slot.key || slot.title);

            return (
              <View key={slot.key} style={styles.docCard}>
                <View style={styles.docTopRow}>
                  <View style={styles.docInfo}>
                    <View style={styles.docTitleRow}>
                      <Text style={styles.docTitle}>{slot.title}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          uploaded ? styles.statusDone : styles.statusPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            uploaded ? styles.statusDoneText : styles.statusPendingText,
                          ]}
                        >
                          {uploaded ? 'Uploaded' : 'Pending'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.docSub} numberOfLines={1}>
                      {uploaded ? uploaded.fileName : slot.sub}
                    </Text>

                    {uploaded?.captureMethod ? (
                      <Text style={styles.docMeta}>
                        Source:{' '}
                        {uploaded.captureMethod === 'CAMERA_DOC_SCANNER'
                          ? 'Document Scanner (Camera)'
                          : 'Uploaded from Device'}
                      </Text>
                    ) : null}
                  </View>

                  {!uploaded ? (
                    <View style={styles.pendingActionRow}>
                      <TouchableOpacity
                        style={styles.uploadBtn}
                        onPress={() => openSlotModal(slot)}
                      >
                        <Ionicons name="cloud-upload-outline" size={16} color="#2563EB" />
                        <Text style={styles.uploadBtnText}>Upload</Text>
                      </TouchableOpacity>

                      {slot.isCustom ? (
                        <TouchableOpacity
                          style={styles.removeBtn}
                          onPress={() => handleDeleteDocument(slot)}
                        >
                          <Ionicons name="trash-outline" size={16} color="#DC2626" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}
                </View>

                {/* Post-Upload Actions: Preview (Image), Download (PDF), Change, and Delete */}
                {uploaded ? (
                  <View style={styles.uploadedActionsBar}>
                    <TouchableOpacity
                      style={styles.actionPillBtn}
                      onPress={() => handleOpenPreview(slot, uploaded)}
                    >
                      <Ionicons name="eye-outline" size={14} color="#0F172A" />
                      <Text style={styles.actionPillText}>Preview</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionPillBtn, styles.downloadPillBtn]}
                      onPress={() => handleDirectPdfDownload(slot)}
                      disabled={isDownloadingThis}
                    >
                      {isDownloadingThis ? (
                        <ActivityIndicator size="small" color="#15803D" />
                      ) : (
                        <>
                          <Ionicons
                            name="download-outline"
                            size={14}
                            color="#15803D"
                          />
                          <Text style={styles.downloadPillText}>PDF</Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionPillBtn, styles.changePillBtn]}
                      onPress={() => openSlotModal(slot)}
                    >
                      <Ionicons name="swap-horizontal-outline" size={14} color="#2563EB" />
                      <Text style={styles.changePillText}>Change</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionPillBtn, styles.deletePillBtn]}
                      onPress={() => handleDeleteDocument(slot)}
                    >
                      <Ionicons name="trash-outline" size={14} color="#DC2626" />
                      <Text style={styles.deletePillText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Modal 1: Camera & Upload from Device */}
      <Modal
        visible={Boolean(activeSlot)}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveSlot(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{activeSlot?.title}</Text>
              <TouchableOpacity onPress={() => setActiveSlot(null)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalPromptText}>
                Choose how you want to submit {activeSlot?.title}:
              </Text>

              {educationHistory.length > 0 ? (
                <View style={styles.eduLinkWrap}>
                  <Text style={styles.inputLabel}>
                    Link to Education Record (Optional)
                  </Text>
                  <View style={styles.chipRow}>
                    <TouchableOpacity
                      style={[
                        styles.chip,
                        selectedEducationRecordId === '' && styles.chipActive,
                      ]}
                      onPress={() => setSelectedEducationRecordId('')}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selectedEducationRecordId === '' && styles.chipTextActive,
                        ]}
                      >
                        None
                      </Text>
                    </TouchableOpacity>

                    {educationHistory.map((rec, idx) => {
                      const recId = String(rec._id || rec.id || '');
                      if (!recId) return null;
                      const label =
                        rec.educationLevel === 'school' && rec.schoolClass
                          ? `${rec.educationLevel.toUpperCase()} (${rec.schoolClass})`
                          : `${String(rec.educationLevel || '').toUpperCase()}${
                              rec.courseName ? ` - ${rec.courseName}` : ''
                            }`;
                      const selected = selectedEducationRecordId === recId;
                      return (
                        <TouchableOpacity
                          key={`${recId}_${idx}`}
                          style={[styles.chip, selected && styles.chipActive]}
                          onPress={() => setSelectedEducationRecordId(recId)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              selected && styles.chipTextActive,
                            ]}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={styles.sourceGrid}>
                <TouchableOpacity
                  style={styles.sourceCard}
                  activeOpacity={0.85}
                  onPress={handleCameraScannerOption}
                  disabled={Boolean(processingMode)}
                >
                  <View style={[styles.sourceIconCircle, { backgroundColor: '#DBEAFE' }]}>
                    {processingMode === 'camera' ? (
                      <ActivityIndicator size="small" color="#2563EB" />
                    ) : (
                      <Ionicons name="scan-outline" size={24} color="#2563EB" />
                    )}
                  </View>
                  <Text style={styles.sourceCardTitle}>Camera</Text>
                  <Text style={styles.sourceCardSub}>
                    Document-only detection scanner
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sourceCard}
                  activeOpacity={0.85}
                  onPress={handleDeviceUploadOption}
                  disabled={Boolean(processingMode)}
                >
                  <View style={[styles.sourceIconCircle, { backgroundColor: '#DCFCE7' }]}>
                    {processingMode === 'device' ? (
                      <ActivityIndicator size="small" color="#16A34A" />
                    ) : (
                      <Ionicons name="folder-open-outline" size={24} color="#16A34A" />
                    )}
                  </View>
                  <Text style={styles.sourceCardTitle}>Upload from Device</Text>
                  <Text style={styles.sourceCardSub}>
                    PDF, JPG, JPEG, PNG & WebP (Max 25MB)
                  </Text>
                </TouchableOpacity>
              </View>

              {existingForActiveSlot?.fileName ? (
                <View style={styles.currentFileBanner}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                  <Text style={styles.currentFileText} numberOfLines={1}>
                    Uploaded: {existingForActiveSlot.fileName}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal 2: + Add Sports / Extra-Curricular Certificate */}
      <Modal
        visible={addCertModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAddCertModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Additional Certificate</Text>
              <TouchableOpacity onPress={() => setAddCertModalVisible(false)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Quick Select Certificate Type</Text>
              <View style={styles.chipRow}>
                {EXTRA_CERT_SUGGESTIONS.map((item) => {
                  const selected = customCertTitle === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[styles.chip, selected && styles.chipActive]}
                      onPress={() => setCustomCertTitle(item)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected && styles.chipTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Certificate Name *</Text>
              <TextInput
                style={styles.input}
                value={customCertTitle}
                onChangeText={setCustomCertTitle}
                maxLength={100}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleCreateCustomSlot}>
                <Text style={styles.saveBtnText}>Continue to Camera / Upload</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal 3: Image-First Document Preview Modal */}
      <Modal
        visible={Boolean(previewDoc)}
        animationType="fade"
        transparent
        onRequestClose={() => setPreviewDoc(null)}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.previewCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{previewDoc?.title}</Text>
              <TouchableOpacity onPress={() => setPreviewDoc(null)}>
                <Ionicons name="close" size={22} color="#0F172A" />
              </TouchableOpacity>
            </View>

            {loadingPreviewUrl ? (
              <View style={styles.previewPlaceholder}>
                <ActivityIndicator size="large" color="#2563EB" />
                <Text style={styles.previewMeta}>Loading secure preview...</Text>
              </View>
            ) : previewImageUri ? (
              <Image
                source={{ uri: previewImageUri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.previewPlaceholder}>
                <Ionicons name="document-text" size={48} color="#2563EB" />
                <Text style={styles.previewFileName}>{previewDoc?.fileName}</Text>
                <Text style={styles.previewMeta}>
                  {previewDoc?.captureMethod === 'CAMERA_DOC_SCANNER'
                    ? 'Scanned PDF document — tap below to view contents in a PDF viewer'
                    : 'PDF / document file — tap below to view contents'}
                </Text>

                <TouchableOpacity
                  style={styles.openExternalBtn}
                  onPress={() => handleOpenDocumentExternally(previewDoc)}
                >
                  <Ionicons name="open-outline" size={16} color="#2563EB" />
                  <Text style={styles.openExternalBtnText}>Open PDF Viewer</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.previewFooterRow}>
              <TouchableOpacity
                style={[styles.saveBtn, { flex: 1, marginTop: 0 }]}
                onPress={() => {
                  const target = previewDoc;
                  setPreviewDoc(null);
                  handleDirectPdfDownload({
                    key: target.key,
                    title: target.title,
                    uploadedData: target.uploadedData || target,
                  });
                }}
              >
                <Text style={styles.saveBtnText}>Download as PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <DashboardSidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeKey="DocumentsScreen"
        studentName={user?.fullName || 'Student Profile'}
        studentSubtitle={user?.studentIdDisplay || user?.studentId || ''}
        onSelectRoute={(routeKey) => {
          if (routeKey === 'DocumentsScreen') return;
          navigation.navigate(routeKey);
        }}
        onLogout={handleLogout}
        onDeleteAccount={handleDeleteAccount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  menuBtn: { padding: 4 },
  brandHeaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoImg: {
    width: 150,
    height: 36,
  },
  rightSpacer: { width: 32 },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  cardHeaderText: { flex: 1 },
  sectionTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16, color: '#0F172A' },
  sectionSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { fontFamily: 'Prompt_600SemiBold', fontSize: 13, color: '#FFFFFF' },
  docCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  docTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  docInfo: { flex: 1, gap: 3 },
  docTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  docTitle: { fontFamily: 'Prompt_700Bold', fontSize: 14, color: '#0F172A' },
  docSub: { fontFamily: 'Prompt_400Regular', fontSize: 12, color: '#64748B' },
  docMeta: { fontFamily: 'Prompt_500Medium', fontSize: 11.5, color: '#475569' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusDone: { backgroundColor: '#DCFCE7' },
  statusPending: { backgroundColor: '#FEE2E2' },
  statusBadgeText: { fontFamily: 'Prompt_600SemiBold', fontSize: 11 },
  statusDoneText: { color: '#15803D' },
  statusPendingText: { color: '#B91C1C' },
  pendingActionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  uploadBtnText: { fontFamily: 'Prompt_600SemiBold', fontSize: 12.5, color: '#2563EB' },
  removeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  uploadedActionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
  },
  actionPillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  actionPillText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#0F172A',
  },
  downloadPillBtn: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  downloadPillText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#15803D',
  },
  changePillBtn: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  changePillText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#2563EB',
  },
  deletePillBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  deletePillText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 11.5,
    color: '#DC2626',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  centerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: { fontFamily: 'Prompt_700Bold', fontSize: 16.5, color: '#0F172A' },
  modalBody: {
    paddingBottom: 8,
    gap: 10,
  },
  modalPromptText: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20,
  },
  eduLinkWrap: {
    gap: 6,
  },
  sourceGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginVertical: 2,
  },
  sourceCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    gap: 5,
  },
  sourceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceCardTitle: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 13.5,
    color: '#0F172A',
    textAlign: 'center',
  },
  sourceCardSub: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: '#64748B',
    textAlign: 'center',
  },
  currentFileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  currentFileText: {
    flex: 1,
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#15803D',
  },
  previewImage: {
    width: '100%',
    height: 320,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  previewPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  previewFileName: {
    fontFamily: 'Prompt_700Bold',
    fontSize: 14.5,
    color: '#0F172A',
    textAlign: 'center',
  },
  previewMeta: {
    fontFamily: 'Prompt_400Regular',
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  openExternalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  openExternalBtnText: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 13,
    color: '#2563EB',
  },
  previewFooterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontFamily: 'Prompt_600SemiBold',
    fontSize: 12.5,
    color: '#334155',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  chipText: { fontFamily: 'Prompt_500Medium', fontSize: 12, color: '#475569' },
  chipTextActive: { fontFamily: 'Prompt_700Bold', color: '#2563EB' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { fontFamily: 'Prompt_700Bold', fontSize: 14.5, color: '#FFFFFF' },
});